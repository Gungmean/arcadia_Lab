import {
  SCENARIO_CONFIGS,
  DOPPLER_PRESETS,
  evaluateDopplerInstant,
  createSimulationState,
  seedInitialWavefronts,
  recordHistoryPoint,
  stepSimulation,
  speedOfSoundFromTemp
} from './physics.mjs';
import { SCENARIO_EXPLANATIONS, QUIZ_ITEMS } from './lessons.mjs';
import { DopplerRenderer, renderFrequencyPlot } from './renderer.mjs';

const $ = (id) => document.getElementById(id);

const canvas = $('doppler-canvas');
const plotCanvas = $('doppler-plot');
const renderer = new DopplerRenderer(canvas);

const NOTE_STORAGE_KEY = 'arcadia_doppler_notes_v1';
let state = createSimulationState('movingSource');
let theme = 'dark';
let rafId = null;
let lastFrameTime = null;
let audioEngine = null;
let dragWhich = null;

function createAudioEngine() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2200;

  let panner = null;
  if (ctx.createStereoPanner) {
    panner = ctx.createStereoPanner();
    panner.pan.value = 0;
    filter.connect(panner);
    panner.connect(master);
  } else {
    filter.connect(master);
  }
  master.connect(ctx.destination);

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const osc1Gain = ctx.createGain();
  const osc2Gain = ctx.createGain();
  osc1.type = 'sine';
  osc2.type = 'triangle';
  osc1Gain.gain.value = 0.85;
  osc2Gain.gain.value = 0.15;
  osc1.connect(osc1Gain).connect(filter);
  osc2.connect(osc2Gain).connect(filter);
  osc1.start();
  osc2.start();

  // Pre-build white noise buffer for sonic boom transient
  const boomBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.28), ctx.sampleRate);
  const chan = boomBuf.getChannelData(0);
  for (let i = 0; i < chan.length; i++) {
    chan[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.07));
  }

  return {
    ctx,
    master,
    filter,
    panner,
    osc1,
    osc2,
    osc1Gain,
    osc2Gain,
    boomBuf,
    lastBoomAt: -10
  };
}

function triggerSonicBoomAudio() {
  if (!audioEngine || !state.soundEnabled) return;
  const now = audioEngine.ctx.currentTime;
  if (now - audioEngine.lastBoomAt < 0.35) return;
  audioEngine.lastBoomAt = now;

  const src = audioEngine.ctx.createBufferSource();
  src.buffer = audioEngine.boomBuf;
  const lp = audioEngine.ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 260;
  const g = audioEngine.ctx.createGain();
  g.gain.setValueAtTime(0.32, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  src.connect(lp).connect(g).connect(audioEngine.ctx.destination);
  src.start(now);
}

function updateAudio(metrics) {
  if (!audioEngine) return;
  const { ctx, master, filter, panner, osc1, osc2, osc1Gain, osc2Gain } = audioEngine;
  const now = ctx.currentTime;

  if (!state.soundEnabled || !state.running || !metrics.inMachCone || metrics.observedFreq <= 0) {
    master.gain.setTargetAtTime(0, now, 0.03);
    return;
  }

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  let baseFreq = Math.max(55, Math.min(2400, metrics.observedFreq));
  let modFreq = baseFreq;

  if (state.soundMode === 'siren') {
    osc1.type = 'triangle';
    osc2.type = 'sine';
    const warble = 0.5 + 0.5 * Math.sin(state.t * 14);
    modFreq = baseFreq * (0.94 + 0.2 * warble);
    osc1Gain.gain.setTargetAtTime(0.7, now, 0.03);
    osc2Gain.gain.setTargetAtTime(0.25, now, 0.03);
    filter.frequency.setTargetAtTime(Math.min(4200, modFreq * 3.4), now, 0.04);
  } else if (state.soundMode === 'horn') {
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1Gain.gain.setTargetAtTime(0.62, now, 0.03);
    osc2Gain.gain.setTargetAtTime(0.24, now, 0.03);
    filter.frequency.setTargetAtTime(Math.min(3600, baseFreq * 2.8), now, 0.04);
  } else {
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1Gain.gain.setTargetAtTime(0.95, now, 0.03);
    osc2Gain.gain.setTargetAtTime(0.0, now, 0.03);
    filter.frequency.setTargetAtTime(4800, now, 0.04);
  }

  osc1.frequency.setTargetAtTime(modFreq, now, 0.02);
  osc2.frequency.setTargetAtTime(Math.min(3600, modFreq * 2), now, 0.02);

  // Distance attenuation (inverse distance feel)
  const atten = 1 / (1 + metrics.acousticPath / 58);
  const vol = Math.min(0.22, Math.max(0.015, 0.18 * atten));
  master.gain.setTargetAtTime(vol, now, 0.03);

  if (panner) {
    panner.pan.setTargetAtTime(metrics.pan, now, 0.04);
  }

  if (state.boomFlash > 0.85) {
    triggerSonicBoomAudio();
  }
}

function toggleSound() {
  if (!audioEngine) {
    audioEngine = createAudioEngine();
  }
  if (!audioEngine) return;
  if (audioEngine.ctx.state === 'suspended') {
    audioEngine.ctx.resume().catch(() => {});
  }
  state.soundEnabled = !state.soundEnabled;
  const btn = $('sound-btn');
  btn.setAttribute('aria-pressed', state.soundEnabled ? 'true' : 'false');
  btn.textContent = state.soundEnabled ? '🔊 도플러 소리 켜짐' : '🔇 소리 꺼짐';
  updateUI();
}

function syncPrincipleText() {
  const info = SCENARIO_EXPLANATIONS[state.scenario];
  $('principle-kicker').textContent = info.kicker;
  $('principle-title').textContent = info.title;
  $('principle-caption').textContent = info.caption;
  $('main-formula').textContent = info.formula;
  $('story').textContent = info.story;
  $('stage-title-bar').textContent = info.kicker;
}

function syncControlsFromState() {
  $('ctrl-f0').value = String(state.sourceFreq);
  $('out-f0').textContent = `${state.sourceFreq} Hz`;

  $('ctrl-vs').value = String(state.sourceSpeed);
  $('out-vs').textContent = `${state.sourceSpeed} m/s`;

  $('ctrl-vo').value = String(state.listenerSpeed);
  $('out-vo').textContent = `${state.listenerSpeed} m/s`;

  $('ctrl-vw').value = String(state.windSpeed);
  $('out-vw').textContent = `${state.windSpeed} m/s`;

  $('ctrl-c').value = String(Math.round(state.speedOfSound));
  $('out-c').textContent = `${Math.round(state.speedOfSound)} m/s`;

  $('ctrl-y').value = String(state.offsetY);
  $('out-y').textContent = `${state.offsetY} m`;

  $('ctrl-rate').value = String(state.playbackRate);
  $('out-rate').textContent = `${state.playbackRate.toFixed(2)}×`;

  $('ctrl-timbre').value = state.soundMode;
  $('chk-vectors').checked = state.showVectors;
  $('chk-rays').checked = state.showWaveNormals;
  $('chk-mach').checked = state.showMachCone;
}

function renderComparisonTable(metrics) {
  const tbody = $('compare-tbody');
  if (!tbody) return;
  const f0 = state.sourceFreq;
  const c = state.speedOfSound;
  const speed = Math.max(20, Math.abs(state.sourceSpeed) || Math.abs(state.listenerSpeed) || 85);

  const fSrcApproach = speed < c ? (f0 * c) / (c - speed) : Infinity;
  const fSrcRecede = (f0 * c) / (c + speed);
  const fObsApproach = f0 * ((c + speed) / c);
  const fObsRecede = Math.max(0, f0 * ((c - speed) / c));

  const rows = [
    [
      '현재 실시간 상태',
      `${state.sourceSpeed} m/s`,
      `${state.listenerSpeed} m/s`,
      `${metrics.lambdaFront > 0 ? metrics.lambdaFront.toFixed(3) + ' m' : '충격파'}`,
      metrics.inMachCone ? `${metrics.observedFreq.toFixed(1)} Hz` : '0 Hz (콘 밖)',
      `${(metrics.freqRatio * 100).toFixed(1)}%`
    ],
    [
      `음원만 접근 (v=${speed})`,
      `+${speed} m/s`,
      '0 m/s',
      `${((c - speed) / f0).toFixed(3)} m`,
      Number.isFinite(fSrcApproach) ? `${fSrcApproach.toFixed(1)} Hz` : '발산 (M≥1)',
      Number.isFinite(fSrcApproach) ? `${((fSrcApproach / f0) * 100).toFixed(1)}%` : '∞'
    ],
    [
      `청취자만 접근 (v=${speed})`,
      '0 m/s',
      `-${speed} m/s`,
      `${(c / f0).toFixed(3)} m (불변)`,
      `${fObsApproach.toFixed(1)} Hz`,
      `${((fObsApproach / f0) * 100).toFixed(1)}%`
    ],
    [
      `음원만 후퇴 (v=${speed})`,
      `${speed} m/s`,
      '0 m/s',
      `${((c + speed) / f0).toFixed(3)} m`,
      `${fSrcRecede.toFixed(1)} Hz`,
      `${((fSrcRecede / f0) * 100).toFixed(1)}%`
    ],
    [
      `청취자만 후퇴 (v=${speed})`,
      '0 m/s',
      `+${speed} m/s`,
      `${(c / f0).toFixed(3)} m (불변)`,
      `${fObsRecede.toFixed(1)} Hz`,
      `${((fObsRecede / f0) * 100).toFixed(1)}%`
    ]
  ];

  tbody.innerHTML = rows
    .map(
      (r) =>
        `<tr><td>${r[0]}</td><td class="num">${r[1]}</td><td class="num">${r[2]}</td><td class="num">${r[3]}</td><td class="num">${r[4]}</td><td class="num">${r[5]}</td></tr>`
    )
    .join('');
}

function updateUI() {
  const metrics = evaluateDopplerInstant({
    sourceX: state.sourceX,
    listenerX: state.listenerX,
    offsetY: state.offsetY,
    sourceSpeed: state.sourceSpeed,
    listenerSpeed: state.listenerSpeed,
    windSpeed: state.windSpeed,
    speedOfSound: state.speedOfSound,
    sourceFreq: state.sourceFreq
  });

  $('clock-out').textContent = `t = ${state.t.toFixed(2)} s`;
  $('m-fobs').textContent = metrics.inMachCone ? `${metrics.observedFreq.toFixed(1)} Hz` : '0.0 Hz (콘 밖)';
  $('m-shift').textContent = metrics.inMachCone
    ? `${metrics.observedFreq >= state.sourceFreq ? '+' : ''}${(metrics.observedFreq - state.sourceFreq).toFixed(1)} Hz (${((metrics.freqRatio - 1) * 100).toFixed(1)}%)`
    : '음속 돌파 전방';
  $('m-lambda').textContent =
    metrics.lambdaFront > 0
      ? `${metrics.lambdaFront.toFixed(2)} / ${metrics.lambdaRear.toFixed(2)} m`
      : `충격파 / ${metrics.lambdaRear.toFixed(2)} m`;
  $('m-mach').textContent =
    metrics.mach >= 1
      ? `M ${metrics.mach.toFixed(2)} (μ=${metrics.machAngleDeg.toFixed(1)}°)`
      : `M ${metrics.mach.toFixed(2)} (아음속)`;

  const badge = $('shift-badge');
  badge.classList.remove('blue-shift', 'red-shift');
  if (!metrics.inMachCone) {
    badge.textContent = '마하 콘 전방 (소리 미도달)';
  } else if (metrics.freqRatio > 1.015) {
    badge.textContent = '청색 편이 (고음 · 접근 중)';
    badge.classList.add('blue-shift');
  } else if (metrics.freqRatio < 0.985) {
    badge.textContent = '적색 편이 (저음 · 멀어짐)';
    badge.classList.add('red-shift');
  } else {
    badge.textContent = '기준 진동수 (도플러 편이 ≈ 0)';
  }

  renderer.render(state, metrics, theme);
  renderFrequencyPlot(plotCanvas, state, metrics, theme);
  renderComparisonTable(metrics);
  updateAudio(metrics);
}

function selectScenario(id, overrides = {}) {
  const keepSound = state.soundEnabled;
  const keepMode = state.soundMode;
  state = createSimulationState(id, overrides);
  state.soundEnabled = keepSound;
  state.soundMode = keepMode;

  document.querySelectorAll('.tabs button').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.scenario === id ? 'true' : 'false');
  });

  syncPrincipleText();
  syncControlsFromState();
  updateUI();
}

function bindEvents() {
  document.querySelectorAll('.tabs button').forEach((btn) => {
    btn.addEventListener('click', () => selectScenario(btn.dataset.scenario));
  });

  $('sound-btn').addEventListener('click', toggleSound);

  $('play-btn').addEventListener('click', () => {
    state.running = !state.running;
    $('play-btn').setAttribute('aria-pressed', state.running ? 'true' : 'false');
    $('play-btn').textContent = state.running ? 'Ⅱ 일시정지' : '▶ 재생';
    updateUI();
  });

  $('step-btn').addEventListener('click', () => {
    state.running = false;
    $('play-btn').setAttribute('aria-pressed', 'false');
    $('play-btn').textContent = '▶ 재생';
    stepSimulation(state, 0.04);
    updateUI();
  });

  $('reset-btn').addEventListener('click', () => {
    selectScenario(state.scenario);
  });

  $('ctrl-f0').addEventListener('input', (e) => {
    state.sourceFreq = Number(e.target.value);
    $('out-f0').textContent = `${state.sourceFreq} Hz`;
    updateUI();
  });

  $('ctrl-vs').addEventListener('input', (e) => {
    state.sourceSpeed = Number(e.target.value);
    $('out-vs').textContent = `${state.sourceSpeed} m/s`;
    seedInitialWavefronts(state);
    updateUI();
  });

  $('ctrl-vo').addEventListener('input', (e) => {
    state.listenerSpeed = Number(e.target.value);
    $('out-vo').textContent = `${state.listenerSpeed} m/s`;
    updateUI();
  });

  $('ctrl-vw').addEventListener('input', (e) => {
    state.windSpeed = Number(e.target.value);
    $('out-vw').textContent = `${state.windSpeed} m/s`;
    seedInitialWavefronts(state);
    updateUI();
  });

  $('ctrl-c').addEventListener('input', (e) => {
    state.speedOfSound = Number(e.target.value);
    $('out-c').textContent = `${Math.round(state.speedOfSound)} m/s`;
    seedInitialWavefronts(state);
    updateUI();
  });

  $('ctrl-y').addEventListener('input', (e) => {
    state.offsetY = Number(e.target.value);
    $('out-y').textContent = `${state.offsetY} m`;
    updateUI();
  });

  $('ctrl-rate').addEventListener('input', (e) => {
    state.playbackRate = Number(e.target.value);
    $('out-rate').textContent = `${state.playbackRate.toFixed(2)}×`;
  });

  $('ctrl-timbre').addEventListener('change', (e) => {
    state.soundMode = e.target.value;
    updateUI();
  });

  $('chk-vectors').addEventListener('change', (e) => {
    state.showVectors = e.target.checked;
    updateUI();
  });

  $('chk-rays').addEventListener('change', (e) => {
    state.showWaveNormals = e.target.checked;
    updateUI();
  });

  $('chk-mach').addEventListener('change', (e) => {
    state.showMachCone = e.target.checked;
    updateUI();
  });

  $('temp-btn').addEventListener('click', () => {
    const c20 = Math.round(speedOfSoundFromTemp(20));
    state.speedOfSound = c20;
    syncControlsFromState();
    seedInitialWavefronts(state);
    updateUI();
  });

  // Preset buttons
  const presetGrid = $('preset-grid');
  presetGrid.innerHTML = DOPPLER_PRESETS.map(
    (p) => `<button type="button" data-preset="${p.id}">${p.label}</button>`
  ).join('');
  presetGrid.querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => {
      const p = DOPPLER_PRESETS.find((item) => item.id === b.dataset.preset);
      if (!p) return;
      selectScenario(p.scenario, {
        sourceFreq: p.sourceFreq,
        sourceSpeed: p.sourceSpeed,
        listenerSpeed: p.listenerSpeed,
        windSpeed: p.windSpeed,
        offsetY: p.offsetY
      });
    });
  });

  // Canvas direct drag for listener or source
  const toWorld = (evt) => {
    const rect = canvas.getBoundingClientRect();
    const cssX = evt.clientX - rect.left;
    const cssY = evt.clientY - rect.top;
    const scale = Math.min(rect.width / state.worldWidth, rect.height / state.worldHeight);
    const wx = (cssX - rect.width * 0.5) / scale;
    const wy = (cssY - rect.height * 0.52) / scale;
    return { wx, wy };
  };

  canvas.addEventListener('pointerdown', (evt) => {
    const { wx, wy } = toWorld(evt);
    const dObs = Math.hypot(wx - state.listenerX, wy - state.offsetY);
    const dSrc = Math.hypot(wx - state.sourceX, wy);
    if (dObs < 24) dragWhich = 'listener';
    else if (dSrc < 24) dragWhich = 'source';
    else return;
    canvas.setPointerCapture?.(evt.pointerId);
  });

  canvas.addEventListener('pointermove', (evt) => {
    if (!dragWhich) return;
    const { wx, wy } = toWorld(evt);
    const limitX = state.worldWidth * 0.48;
    if (dragWhich === 'listener') {
      state.listenerX = Math.max(-limitX, Math.min(limitX, Math.round(wx)));
      state.offsetY = Math.max(-70, Math.min(70, Math.round(wy)));
      syncControlsFromState();
    } else if (dragWhich === 'source') {
      state.sourceX = Math.max(-limitX, Math.min(limitX, Math.round(wx)));
      seedInitialWavefronts(state);
    }
    recordHistoryPoint(state);
    updateUI();
  });

  window.addEventListener('pointerup', () => {
    dragWhich = null;
  });

  // Theme toggle
  $('theme').addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.body.dataset.theme = theme;
    $('theme').textContent = theme === 'dark' ? '밝은 테마' : '어두운 테마';
    updateUI();
  });
}

function loadNotes() {
  try {
    return JSON.parse(localStorage.getItem(NOTE_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveNotes(list) {
  try {
    localStorage.setItem(NOTE_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function renderNotes() {
  const list = loadNotes();
  const tbody = $('note-tbody');
  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6">아직 기록된 관찰이 없습니다. 위 버튼으로 현재 측정값을 기록하세요.</td></tr>';
    return;
  }
  tbody.innerHTML = list
    .map(
      (n) =>
        `<tr><td>${n.scenario}</td><td class="num">${n.f0} Hz</td><td class="num">${n.vs} / ${n.vo} m/s</td><td class="num">${n.fObs} Hz</td><td>${n.memo}</td><td><button type="button" data-del="${n.id}">삭제</button></td></tr>`
    )
    .join('');

  tbody.querySelectorAll('button[data-del]').forEach((b) => {
    b.addEventListener('click', () => {
      const next = loadNotes().filter((item) => item.id !== b.dataset.del);
      saveNotes(next);
      renderNotes();
    });
  });
}

function initNotebook() {
  $('note-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const metrics = evaluateDopplerInstant({
      sourceX: state.sourceX,
      listenerX: state.listenerX,
      offsetY: state.offsetY,
      sourceSpeed: state.sourceSpeed,
      listenerSpeed: state.listenerSpeed,
      windSpeed: state.windSpeed,
      speedOfSound: state.speedOfSound,
      sourceFreq: state.sourceFreq
    });
    const memo = $('note-input').value.trim() || '측정 기록';
    const next = [
      {
        id: String(Date.now()),
        scenario: SCENARIO_EXPLANATIONS[state.scenario].kicker,
        f0: state.sourceFreq,
        vs: state.sourceSpeed,
        vo: state.listenerSpeed,
        fObs: metrics.inMachCone ? metrics.observedFreq.toFixed(1) : '0.0',
        memo
      },
      ...loadNotes()
    ];
    saveNotes(next);
    $('note-input').value = '';
    renderNotes();
  });

  $('csv-btn').addEventListener('click', () => {
    const list = loadNotes();
    if (!list.length) return;
    const lines = [['시나리오', 'f0(Hz)', '음원/청취자(m/s)', '관측진동수(Hz)', '메모'].join(',')];
    list.forEach((n) => {
      lines.push([n.scenario, n.f0, `${n.vs} / ${n.vo}`, n.fObs, `"${n.memo.replaceAll('"', '""')}"`].join(','));
    });
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'doppler-observations.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  renderNotes();
}

function initQuiz() {
  let qIdx = 0;
  let score = 0;
  let answered = false;

  function renderQ() {
    answered = false;
    const item = QUIZ_ITEMS[qIdx];
    $('quiz-progress').textContent = `문제 ${qIdx + 1} / ${QUIZ_ITEMS.length} · 점수 ${score}`;
    $('quiz-q').textContent = item.q;
    $('quiz-feedback').textContent = '';
    $('quiz-next').hidden = true;

    const wrap = $('quiz-options');
    wrap.innerHTML = item.options
      .map((opt, idx) => `<button type="button" data-idx="${idx}">${idx + 1}. ${opt}</button>`)
      .join('');

    wrap.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const picked = Number(btn.dataset.idx);
        if (picked === item.answer) {
          score += 1;
          btn.classList.add('correct');
          $('quiz-feedback').textContent = `정답입니다! ${item.explain}`;
        } else {
          btn.classList.add('wrong');
          wrap.querySelector(`button[data-idx="${item.answer}"]`)?.classList.add('correct');
          $('quiz-feedback').textContent = `오답입니다. ${item.explain}`;
        }
        $('quiz-progress').textContent = `문제 ${qIdx + 1} / ${QUIZ_ITEMS.length} · 점수 ${score}`;
        $('quiz-next').hidden = false;
        $('quiz-next').textContent = qIdx + 1 < QUIZ_ITEMS.length ? '다음 문제 →' : '처음부터 다시 풀기';
      });
    });
  }

  $('quiz-next').addEventListener('click', () => {
    if (qIdx + 1 < QUIZ_ITEMS.length) {
      qIdx += 1;
    } else {
      qIdx = 0;
      score = 0;
    }
    renderQ();
  });

  renderQ();
}

function loop(ts) {
  if (lastFrameTime === null) lastFrameTime = ts;
  const dt = Math.min(0.05, Math.max(0, (ts - lastFrameTime) / 1000));
  lastFrameTime = ts;

  if (state.running) {
    stepSimulation(state, dt);
    updateUI();
  }
  rafId = requestAnimationFrame(loop);
}

bindEvents();
initNotebook();
initQuiz();
syncPrincipleText();
syncControlsFromState();
updateUI();
rafId = requestAnimationFrame(loop);

window.addEventListener('beforeunload', () => {
  if (rafId) cancelAnimationFrame(rafId);
  audioEngine?.ctx?.close?.();
});
