import {
  SCENARIOS,
  HARMONIC_PRESETS,
  createSimulation,
  stepSimulation,
  getAllowedHarmonics,
  computeResonanceGain,
  getSuperpositionNodesAntinodes,
  pluckString,
  scatterChladniSand,
  chladniFrequencyEstimate,
  evaluateChladni,
  evaluateFourierString
} from './physics.mjs';
import { SCENARIO_EXPLANATIONS, QUIZ_ITEMS, MODEL_SOURCES } from './lessons.mjs';
import { StandingWaveRenderer } from './renderer.mjs';

const $ = id => document.getElementById(id);
const STORAGE_KEY = 'arcadia-standing-wave-records-v1';

const canvas = $('wave-canvas');
const plotCanvas = $('wave-plot');
const plotCtx = plotCanvas.getContext('2d');
const renderer = new StandingWaveRenderer(canvas);

let sim = createSimulation('superposition');
let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let speedMultiplier = 1.0;

// Optional Web Audio synthesizer (strictly off until clicked)
let soundEnabled = false;
let audioCtx = null;
let masterGain = null;
let oscNodes = [];

function ensureAudio() {
  if (audioCtx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  audioCtx = new AC();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(audioCtx.destination);
  for (let i = 0; i < 6; i++) {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 220 * (i + 1);
    g.gain.value = 0;
    osc.connect(g);
    g.connect(masterGain);
    osc.start();
    oscNodes.push({ osc, g });
  }
  return true;
}

function syncAudio() {
  if (!soundEnabled || !audioCtx || !masterGain) return;
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  const now = audioCtx.currentTime;
  if (!playing) {
    masterGain.gain.setTargetAtTime(0, now, 0.04);
    return;
  }

  if (sim.scenarioId === 'fourier') {
    if (sim.subMode === 'beats') {
      masterGain.gain.setTargetAtTime(0.14, now, 0.04);
      oscNodes[0].osc.frequency.setTargetAtTime(sim.beatF1, now, 0.02);
      oscNodes[0].g.gain.setTargetAtTime(0.5, now, 0.02);
      oscNodes[1].osc.frequency.setTargetAtTime(sim.beatF2, now, 0.02);
      oscNodes[1].g.gain.setTargetAtTime(0.5, now, 0.02);
      for (let i = 2; i < 6; i++) oscNodes[i].g.gain.setTargetAtTime(0, now, 0.02);
    } else {
      masterGain.gain.setTargetAtTime(0.16, now, 0.04);
      for (let i = 0; i < 6; i++) {
        oscNodes[i].osc.frequency.setTargetAtTime(sim.fundamentalFreq * (i + 1), now, 0.02);
        oscNodes[i].g.gain.setTargetAtTime(Math.abs(sim.harmonics[i]) * 0.32, now, 0.02);
      }
    }
    return;
  }

  if (sim.scenarioId === 'chladni') {
    const f = chladniFrequencyEstimate(sim.modeM, sim.modeN, sim.baseFreq);
    masterGain.gain.setTargetAtTime(0.10, now, 0.04);
    oscNodes[0].osc.frequency.setTargetAtTime(Math.max(80, Math.min(1400, f)), now, 0.02);
    oscNodes[0].g.gain.setTargetAtTime(0.6, now, 0.02);
    for (let i = 1; i < 6; i++) oscNodes[i].g.gain.setTargetAtTime(0, now, 0.02);
    return;
  }

  if (sim.scenarioId === 'string' || sim.scenarioId === 'openPipe' || sim.scenarioId === 'closedPipe') {
    const res = computeResonanceGain(sim.scenarioId, sim);
    masterGain.gain.setTargetAtTime(0.15 * res.gain, now, 0.04);
    oscNodes[0].osc.frequency.setTargetAtTime(Math.max(60, Math.min(1800, sim.driveFreq)), now, 0.02);
    oscNodes[0].g.gain.setTargetAtTime(0.8, now, 0.02);
    oscNodes[1].osc.frequency.setTargetAtTime(Math.max(120, Math.min(3600, sim.driveFreq * 2)), now, 0.02);
    oscNodes[1].g.gain.setTargetAtTime(res.isResonant ? 0.14 : 0.03, now, 0.02);
    for (let i = 2; i < 6; i++) oscNodes[i].g.gain.setTargetAtTime(0, now, 0.02);
    return;
  }

  // Superposition visual slow wave -> audible carrier proportional to frequency
  masterGain.gain.setTargetAtTime(0.08, now, 0.04);
  oscNodes[0].osc.frequency.setTargetAtTime(140 + sim.frequency * 45, now, 0.02);
  oscNodes[0].g.gain.setTargetAtTime(0.55, now, 0.02);
  for (let i = 1; i < 6; i++) oscNodes[i].g.gain.setTargetAtTime(0, now, 0.02);
}

function toggleSound() {
  if (!soundEnabled) {
    if (!ensureAudio()) return;
    soundEnabled = true;
    $('sound-btn').setAttribute('aria-pressed', 'true');
    $('sound-btn').textContent = '🔊 소리 켜짐';
    syncAudio();
  } else {
    soundEnabled = false;
    $('sound-btn').setAttribute('aria-pressed', 'false');
    $('sound-btn').textContent = '🔇 소리 꺼짐';
    if (audioCtx && masterGain) {
      masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.03);
    }
  }
}

function loadScenario(id) {
  sim = createSimulation(id);
  document.querySelectorAll('.tabs button[data-scenario]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.scenario === id));
  });

  const info = SCENARIO_EXPLANATIONS[id];
  $('principle-kicker').textContent = info.badge;
  $('principle-title').textContent = sim.scenario.title;
  $('principle-caption').textContent = info.guide;
  $('main-formula').textContent = sim.scenario.formula;
  $('story').textContent = info.tryThis;

  syncControlsVisibility();
  syncControlValues();
  syncHarmonicChips();
  updateTelemetry();
  drawAnalysisPlot();
  renderer.render(sim);
  syncAudio();
}

function syncControlsVisibility() {
  const id = sim.scenarioId;
  const groups = {
    'grp-superposition': id === 'superposition',
    'grp-string': id === 'string',
    'grp-pipe': id === 'openPipe' || id === 'closedPipe',
    'grp-resonance-freq': id === 'string' || id === 'openPipe' || id === 'closedPipe',
    'grp-chladni': id === 'chladni',
    'grp-fourier': id === 'fourier',
    'grp-fourier-harmonics': id === 'fourier' && sim.subMode === 'harmonics',
    'grp-fourier-beats': id === 'fourier' && sim.subMode === 'beats'
  };
  for (const [elId, show] of Object.entries(groups)) {
    const el = $(elId);
    if (el) el.hidden = !show;
  }

  $('harmonic-table-section').hidden = !(id === 'string' || id === 'openPipe' || id === 'closedPipe');
  $('foot-hint').textContent =
    id === 'string'
      ? '현의 원하는 지점을 클릭해 직접 튕겨 보세요(중앙 L/2 튕김 시 짝수 배음 소거)'
      : id === 'chladni'
      ? '모드 (m, n)를 바꾼 뒤 "모래 새로 뿌리기"로 정렬 과정을 관찰하세요'
      : '상단 버튼 또는 슬라이더로 공명 조건과 파형 변화를 탐구하세요';
}

function syncControlValues() {
  // Superposition
  $('bound-fixed').setAttribute('aria-pressed', String(sim.boundary === 'fixed'));
  $('bound-free').setAttribute('aria-pressed', String(sim.boundary === 'free'));
  $('sup-lambda-slider').value = String(sim.wavelength);
  $('sup-lambda-out').textContent = `${sim.wavelength.toFixed(2)} m`;
  $('sup-freq-slider').value = String(sim.frequency);
  $('sup-freq-out').textContent = `${sim.frequency.toFixed(1)} Hz`;
  $('opt-comp').checked = sim.showComponents;
  $('opt-env').checked = sim.showEnvelope;
  $('opt-part').checked = sim.showParticles;

  // String
  $('str-len-slider').value = String(sim.length);
  $('str-len-out').textContent = `${sim.length.toFixed(2)} m`;
  $('str-ten-slider').value = String(sim.tension);
  $('str-ten-out').textContent = `${sim.tension.toFixed(0)} N`;
  $('str-mu-slider').value = String(Math.round(sim.linearDensity * 1000));
  $('str-mu-out').textContent = `${(sim.linearDensity * 1000).toFixed(1)} g/m`;

  // Pipe
  $('pipe-len-slider').value = String(sim.pipeLength);
  $('pipe-len-out').textContent = `${sim.pipeLength.toFixed(2)} m`;
  $('pipe-temp-slider').value = String(sim.temperatureC);
  $('pipe-temp-out').textContent = `${sim.temperatureC.toFixed(0)} °C`;
  $('opt-pressure').checked = sim.showPressure;
  $('opt-pipe-part').checked = sim.showParticles;

  // Shared driving freq
  $('drive-freq-slider').value = String(Math.round(sim.driveFreq));
  $('drive-freq-out').textContent = `${sim.driveFreq.toFixed(1)} Hz`;

  // Chladni
  $('chl-m-slider').value = String(sim.modeM);
  $('chl-m-out').textContent = `m = ${sim.modeM}`;
  $('chl-n-slider').value = String(sim.modeN);
  $('chl-n-out').textContent = `n = ${sim.modeN}`;
  $('chl-sign-minus').setAttribute('aria-pressed', String(sim.modeSign === -1));
  $('chl-sign-plus').setAttribute('aria-pressed', String(sim.modeSign === 1));
  $('opt-chl-contour').checked = sim.showContours;

  // Fourier
  $('sub-harmonics').setAttribute('aria-pressed', String(sim.subMode === 'harmonics'));
  $('sub-beats').setAttribute('aria-pressed', String(sim.subMode === 'beats'));
  $('fourier-f0-slider').value = String(sim.fundamentalFreq);
  $('fourier-f0-out').textContent = `${sim.fundamentalFreq} Hz`;
  for (let i = 0; i < 6; i++) {
    const sl = $(`harm-${i + 1}`);
    const out = $(`harm-${i + 1}-out`);
    if (sl && out) {
      sl.value = String(sim.harmonics[i]);
      out.textContent = sim.harmonics[i].toFixed(2);
    }
  }
  $('beat-f1-slider').value = String(sim.beatF1);
  $('beat-f1-out').textContent = `${sim.beatF1} Hz`;
  $('beat-f2-slider').value = String(sim.beatF2);
  $('beat-f2-out').textContent = `${sim.beatF2} Hz`;

  $('speed-slider').value = String(speedMultiplier);
  $('speed-out').textContent = `${speedMultiplier.toFixed(2)}×`;
}

function syncHarmonicChips() {
  const wrap = $('harmonic-snap-chips');
  if (!(sim.scenarioId === 'string' || sim.scenarioId === 'openPipe' || sim.scenarioId === 'closedPipe')) {
    wrap.replaceChildren();
    return;
  }
  const { modes } = getAllowedHarmonics(sim.scenarioId, sim);
  const items = modes.slice(0, 6);
  wrap.replaceChildren(
    ...items.map(m => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = `n=${m.n} (${m.freq.toFixed(0)}Hz)`;
      btn.setAttribute('aria-pressed', String(Math.abs(sim.driveFreq - m.freq) < 2));
      btn.addEventListener('click', () => {
        sim.driveFreq = Number(m.freq.toFixed(2));
        sim.driveActive = true;
        sim.pluck = null;
        $('drive-freq-slider').value = String(Math.round(sim.driveFreq));
        $('drive-freq-out').textContent = `${sim.driveFreq.toFixed(1)} Hz`;
        syncHarmonicChips();
        updateTelemetry();
        drawAnalysisPlot();
        syncAudio();
      });
      return btn;
    })
  );
}

function updateTelemetry() {
  $('stage-title-bar').textContent = sim.scenario.shortTitle;
  $('clock-out').textContent = `t = ${sim.t.toFixed(2)} s`;

  const id = sim.scenarioId;
  if (id === 'superposition') {
    const { nodes, antinodes } = getSuperpositionNodesAntinodes(sim);
    const v = sim.wavelength * sim.frequency;
    $('r1-label').textContent = '파장 λ';
    $('r1-val').textContent = sim.wavelength.toFixed(2);
    $('r1-unit').textContent = 'm';
    $('r2-label').textContent = '마디 간격 (λ/2)';
    $('r2-val').textContent = (sim.wavelength * 0.5).toFixed(2);
    $('r2-unit').textContent = 'm';
    $('r3-label').textContent = '마디 / 배 수';
    $('r3-val').textContent = `${nodes.length} / ${antinodes.length}`;
    $('r3-unit').textContent = '개';
    $('r4-label').textContent = '파동 속력 v';
    $('r4-val').textContent = v.toFixed(2);
    $('r4-unit').textContent = 'm/s';
    $('res-badge').textContent = sim.boundary === 'fixed' ? '고정단 (x=L 마디)' : '자유단 (x=L 배)';
    return;
  }

  if (id === 'string' || id === 'openPipe' || id === 'closedPipe') {
    const res = computeResonanceGain(id, sim);
    const curLambda = res.waveSpeed / Math.max(1, sim.driveFreq);
    $('r1-label').textContent = '전파 속력 v';
    $('r1-val').textContent = res.waveSpeed.toFixed(1);
    $('r1-unit').textContent = 'm/s';
    $('r2-label').textContent = '현재 파장 λ';
    $('r2-val').textContent = curLambda.toFixed(3);
    $('r2-unit').textContent = 'm';
    $('r3-label').textContent = '기본 진동수 f₁';
    $('r3-val').textContent = res.modes[0].freq.toFixed(1);
    $('r3-unit').textContent = 'Hz';
    $('r4-label').textContent = '진폭 응답도';
    $('r4-val').textContent = `${Math.round(res.qualityScore * 100)}`;
    $('r4-unit').textContent = '%';
    $('res-badge').textContent = sim.pluck?.active
      ? '자유 진동(손 튕김)'
      : res.isResonant
      ? `공명 상태 (${res.nearest.label})`
      : `비공명 (근접: ${res.nearest.label})`;
    updateHarmonicTable(res);
    return;
  }

  if (id === 'chladni') {
    const fEst = chladniFrequencyEstimate(sim.modeM, sim.modeN, sim.baseFreq);
    $('r1-label').textContent = '모드 지수';
    $('r1-val').textContent = `(${sim.modeM}, ${sim.modeN})`;
    $('r1-unit').textContent = '';
    $('r2-label').textContent = '추정 공진수';
    $('r2-val').textContent = String(fEst);
    $('r2-unit').textContent = 'Hz';
    $('r3-label').textContent = '모래 입자';
    $('r3-val').textContent = String(sim.sand.length);
    $('r3-unit').textContent = '개';
    $('r4-label').textContent = '대칭 조건';
    $('r4-val').textContent = sim.modeSign > 0 ? '대칭(+)' : '반대칭(−)';
    $('r4-unit').textContent = '';
    $('res-badge').textContent = '2D 정상파 마디선 정렬';
    return;
  }

  if (id === 'fourier') {
    if (sim.subMode === 'beats') {
      const df = Math.abs(sim.beatF1 - sim.beatF2);
      const favg = 0.5 * (sim.beatF1 + sim.beatF2);
      $('r1-label').textContent = '진동수 f₁ / f₂';
      $('r1-val').textContent = `${sim.beatF1} / ${sim.beatF2}`;
      $('r1-unit').textContent = 'Hz';
      $('r2-label').textContent = '맥놀이 진동수';
      $('r2-val').textContent = String(df);
      $('r2-unit').textContent = 'Hz';
      $('r3-label').textContent = '맥놀이 주기';
      $('r3-val').textContent = df > 0 ? (1 / df).toFixed(2) : '∞';
      $('r3-unit').textContent = 's';
      $('r4-label').textContent = '합성 음높이';
      $('r4-val').textContent = favg.toFixed(1);
      $('r4-unit').textContent = 'Hz';
      $('res-badge').textContent = `초당 ${df}회 맥놀이`;
    } else {
      const activeCount = sim.harmonics.filter(v => Math.abs(v) > 0.02).length;
      $('r1-label').textContent = '기본 진동수 f₁';
      $('r1-val').textContent = String(sim.fundamentalFreq);
      $('r1-unit').textContent = 'Hz';
      $('r2-label').textContent = '활성 배음 수';
      $('r2-val').textContent = String(activeCount);
      $('r2-unit').textContent = '개';
      $('r3-label').textContent = '최대 고조파';
      $('r3-val').textContent = String(sim.fundamentalFreq * 6);
      $('r3-unit').textContent = 'Hz';
      $('r4-label').textContent = '파형 대칭';
      $('r4-val').textContent = Math.abs(sim.harmonics[1]) < 0.03 && Math.abs(sim.harmonics[3]) < 0.03 ? '홀수 배음' : '복합 배음';
      $('r4-unit').textContent = '';
      $('res-badge').textContent = '푸리에 정상파 중첩';
    }
  }
}

function updateHarmonicTable(res) {
  const tbody = $('harmonic-table-body');
  const rows = res.modes.slice(0, 6).map(m => {
    const tr = document.createElement('tr');
    const active = res.isResonant && res.nearest && res.nearest.n === m.n;
    if (active) tr.className = 'active-harmonic';
    const cells = [
      m.label,
      `${m.wavelength.toFixed(3)} m`,
      `${m.freq.toFixed(1)} Hz`,
      `${m.nodes}개`,
      `${m.antinodes}개`,
      active ? '공명 중' : '대기'
    ];
    cells.forEach((txt, idx) => {
      const td = document.createElement('td');
      if (idx >= 1 && idx <= 4) td.className = 'num';
      td.textContent = txt;
      tr.appendChild(td);
    });
    return tr;
  });
  tbody.replaceChildren(...rows);
}

function drawAnalysisPlot() {
  const isLight = document.body.dataset.theme === 'light';
  const bg = isLight ? '#f7f9fd' : '#10182b';
  const gridCol = isLight ? '#dce4f0' : '#223875';
  const textCol = isLight ? '#526581' : '#b6c9e7';
  const accent = isLight ? '#1f1b8d' : '#60a5df';
  const hi = isLight ? '#059669' : '#34d399';
  const warn = isLight ? '#d97706' : '#fbbf24';

  const w = plotCanvas.width;
  const h = plotCanvas.height;
  plotCtx.clearRect(0, 0, w, h);
  plotCtx.fillStyle = bg;
  plotCtx.fillRect(0, 0, w, h);

  const pad = { l: 54, r: 22, t: 22, b: 36 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  plotCtx.strokeStyle = gridCol;
  plotCtx.lineWidth = 1;
  plotCtx.strokeRect(pad.l, pad.t, pw, ph);

  const id = sim.scenarioId;

  if (id === 'string' || id === 'openPipe' || id === 'closedPipe') {
    $('plot-title').textContent = '진동수별 공명 응답 스펙트럼 (로렌츠 공명 곡선)';
    $('plot-sub').textContent = '허용 배음(점선)에서 진폭 피크 발생';

    const { modes } = getAllowedHarmonics(id, sim);
    const fMin = Math.max(20, Math.floor(modes[0].freq * 0.4));
    const fMax = Math.ceil(modes[Math.min(4, modes.length - 1)].freq * 1.15);

    plotCtx.font = '12px ui-monospace, Consolas, monospace';
    plotCtx.fillStyle = textCol;
    plotCtx.textAlign = 'center';

    // Harmonic marker lines
    for (const m of modes) {
      if (m.freq > fMax) break;
      const x = pad.l + ((m.freq - fMin) / (fMax - fMin)) * pw;
      plotCtx.strokeStyle = gridCol;
      plotCtx.setLineDash([4, 4]);
      plotCtx.beginPath();
      plotCtx.moveTo(x, pad.t);
      plotCtx.lineTo(x, pad.t + ph);
      plotCtx.stroke();
      plotCtx.setLineDash([]);
      plotCtx.fillText(`f${m.n}`, x, pad.t + ph + 16);
    }

    // Response curve
    plotCtx.strokeStyle = accent;
    plotCtx.lineWidth = 2.5;
    plotCtx.beginPath();
    const N = 220;
    for (let i = 0; i <= N; i++) {
      const f = fMin + (i / N) * (fMax - fMin);
      const res = computeResonanceGain(id, sim, f);
      const x = pad.l + (i / N) * pw;
      const y = pad.t + ph - res.gain * ph * 0.92;
      if (i === 0) plotCtx.moveTo(x, y);
      else plotCtx.lineTo(x, y);
    }
    plotCtx.stroke();

    // Current drive freq marker
    const curX = pad.l + (Math.max(0, Math.min(1, (sim.driveFreq - fMin) / (fMax - fMin)))) * pw;
    const curRes = computeResonanceGain(id, sim);
    const curY = pad.t + ph - curRes.gain * ph * 0.92;
    plotCtx.strokeStyle = curRes.isResonant ? hi : warn;
    plotCtx.lineWidth = 2;
    plotCtx.beginPath();
    plotCtx.moveTo(curX, pad.t);
    plotCtx.lineTo(curX, pad.t + ph);
    plotCtx.stroke();
    plotCtx.fillStyle = curRes.isResonant ? hi : warn;
    plotCtx.beginPath();
    plotCtx.arc(curX, curY, 6, 0, Math.PI * 2);
    plotCtx.fill();
    return;
  }

  if (id === 'fourier') {
    if (sim.subMode === 'beats') {
      $('plot-title').textContent = '시간에 따른 맥놀이 파형 (진폭 포락선 변화)';
      $('plot-sub').textContent = '느린 포락선 주기 T_beat = 1 / |f₁ − f₂|';
      const midY = pad.t + ph * 0.5;
      plotCtx.strokeStyle = accent;
      plotCtx.lineWidth = 1.8;
      plotCtx.beginPath();
      const samples = 300;
      const tSpan = 2.0; // seconds
      for (let i = 0; i <= samples; i++) {
        const tau = (i / samples) * tSpan;
        const val =
          0.5 * Math.sin(2 * Math.PI * sim.beatF1 * tau * 0.15) +
          0.5 * Math.sin(2 * Math.PI * sim.beatF2 * tau * 0.15);
        const x = pad.l + (i / samples) * pw;
        const y = midY - val * (ph * 0.42);
        if (i === 0) plotCtx.moveTo(x, y);
        else plotCtx.lineTo(x, y);
      }
      plotCtx.stroke();
      return;
    }

    $('plot-title').textContent = '푸리에 고조파 스펙트럼 (배음별 상대 진폭)';
    $('plot-sub').textContent = 'cₙ 계수가 클수록 해당 배음 정상파의 기여가 큼';
    const barW = pw / 9;
    plotCtx.font = '12px ui-monospace, Consolas, monospace';
    plotCtx.textAlign = 'center';
    for (let i = 0; i < 6; i++) {
      const c = Math.abs(sim.harmonics[i]);
      const bx = pad.l + (i + 1.15) * (pw / 7.2);
      const bh = c * ph * 0.85;
      plotCtx.fillStyle = i === 0 ? hi : accent;
      plotCtx.fillRect(bx, pad.t + ph - bh, barW * 0.75, bh);
      plotCtx.fillStyle = textCol;
      plotCtx.fillText(`n=${i + 1}`, bx + barW * 0.375, pad.t + ph + 16);
      plotCtx.fillText(sim.harmonics[i].toFixed(2), bx + barW * 0.375, pad.t + ph - bh - 6);
    }
    return;
  }

  if (id === 'chladni') {
    $('plot-title').textContent = '중앙 단면(y = L/2)에서의 판 수직 진폭 |z(x, L/2)|';
    $('plot-sub').textContent = '값이 0이 되는 가로 위치에 모래가 모입니다';
    plotCtx.strokeStyle = accent;
    plotCtx.lineWidth = 2.2;
    plotCtx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const u = i / 180;
      const amp = Math.abs(evaluateChladni(u, 0.5, sim.modeM, sim.modeN, sim.modeSign));
      const x = pad.l + u * pw;
      const y = pad.t + ph - amp * ph * 0.88;
      if (i === 0) plotCtx.moveTo(x, y);
      else plotCtx.lineTo(x, y);
    }
    plotCtx.stroke();
    return;
  }

  // Superposition plot
  $('plot-title').textContent = '위치 x/L에 따른 정상파 진폭 포락선 |2A sin(kx)|';
  $('plot-sub').textContent = '포락선이 0에 닿는 지점이 마디(Node)';
  const { nodes } = getSuperpositionNodesAntinodes(sim);
  plotCtx.strokeStyle = accent;
  plotCtx.lineWidth = 2.4;
  plotCtx.beginPath();
  for (let i = 0; i <= 180; i++) {
    const u = i / 180;
    const val = Math.abs(
      sim.boundary === 'fixed'
        ? Math.sin(((2 * Math.PI) / sim.wavelength) * 2.0 * (1 - u))
        : Math.cos(((2 * Math.PI) / sim.wavelength) * 2.0 * (1 - u))
    );
    const x = pad.l + u * pw;
    const y = pad.t + ph - val * ph * 0.85;
    if (i === 0) plotCtx.moveTo(x, y);
    else plotCtx.lineTo(x, y);
  }
  plotCtx.stroke();

  plotCtx.fillStyle = isLight ? '#dc2626' : '#fb7185';
  for (const nu of nodes) {
    const x = pad.l + nu * pw;
    plotCtx.beginPath();
    plotCtx.arc(x, pad.t + ph, 5, 0, Math.PI * 2);
    plotCtx.fill();
  }
}

// Pluck interaction directly on string canvas
canvas.addEventListener('pointerdown', e => {
  if (sim.scenarioId !== 'string') return;
  const rect = canvas.getBoundingClientRect();
  const padX = Math.max(40, rect.width * 0.08);
  const w = rect.width - padX * 2;
  const u = (e.clientX - rect.left - padX) / w;
  if (u > 0.04 && u < 0.96) {
    pluckString(sim, u, 0.95);
    updateTelemetry();
    renderer.render(sim);
    if (soundEnabled && audioCtx && masterGain) {
      // Brief chime burst using fundamental & non-vanishing harmonics
      const { modes } = getAllowedHarmonics('string', sim);
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(0.24, now);
      masterGain.gain.exponentialRampToValueAtTime(0.01, now + 0.9);
      for (let i = 0; i < 6; i++) {
        const amp = Math.abs(sim.pluck.coeffs[i]);
        oscNodes[i].osc.frequency.setValueAtTime(Math.min(2000, modes[i].freq), now);
        oscNodes[i].g.gain.setValueAtTime(amp * 0.35, now);
      }
    }
  }
});

// Wire controls
document.querySelectorAll('.tabs button[data-scenario]').forEach(btn => {
  btn.addEventListener('click', () => loadScenario(btn.dataset.scenario));
});

$('play-btn').addEventListener('click', () => {
  playing = !playing;
  $('play-btn').setAttribute('aria-pressed', String(playing));
  $('play-btn').textContent = playing ? 'Ⅱ 일시정지' : '▶ 재생';
  syncAudio();
});

$('step-btn').addEventListener('click', () => {
  playing = false;
  $('play-btn').setAttribute('aria-pressed', 'false');
  $('play-btn').textContent = '▶ 재생';
  stepSimulation(sim, 0.03);
  updateTelemetry();
  drawAnalysisPlot();
  renderer.render(sim);
  syncAudio();
});

$('reset-btn').addEventListener('click', () => loadScenario(sim.scenarioId));
$('sound-btn').addEventListener('click', toggleSound);

// Superposition controls
$('bound-fixed').addEventListener('click', () => {
  sim.boundary = 'fixed';
  syncControlValues();
  updateTelemetry();
  drawAnalysisPlot();
});
$('bound-free').addEventListener('click', () => {
  sim.boundary = 'free';
  syncControlValues();
  updateTelemetry();
  drawAnalysisPlot();
});
$('sup-lambda-slider').addEventListener('input', e => {
  sim.wavelength = Number(e.target.value);
  $('sup-lambda-out').textContent = `${sim.wavelength.toFixed(2)} m`;
  updateTelemetry();
  drawAnalysisPlot();
});
$('sup-freq-slider').addEventListener('input', e => {
  sim.frequency = Number(e.target.value);
  $('sup-freq-out').textContent = `${sim.frequency.toFixed(1)} Hz`;
  updateTelemetry();
  syncAudio();
});
$('opt-comp').addEventListener('change', e => { sim.showComponents = e.target.checked; });
$('opt-env').addEventListener('change', e => { sim.showEnvelope = e.target.checked; });
$('opt-part').addEventListener('change', e => { sim.showParticles = e.target.checked; });

// String controls
$('str-len-slider').addEventListener('input', e => {
  sim.length = Number(e.target.value);
  $('str-len-out').textContent = `${sim.length.toFixed(2)} m`;
  syncHarmonicChips();
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});
$('str-ten-slider').addEventListener('input', e => {
  sim.tension = Number(e.target.value);
  $('str-ten-out').textContent = `${sim.tension.toFixed(0)} N`;
  syncHarmonicChips();
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});
$('str-mu-slider').addEventListener('input', e => {
  const gpm = Number(e.target.value);
  sim.linearDensity = gpm / 1000;
  $('str-mu-out').textContent = `${gpm.toFixed(1)} g/m`;
  syncHarmonicChips();
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});
$('pluck-center-btn').addEventListener('click', () => {
  pluckString(sim, 0.5, 0.95);
  updateTelemetry();
});
$('pluck-third-btn').addEventListener('click', () => {
  pluckString(sim, 0.25, 0.95);
  updateTelemetry();
});

// Pipe controls
$('pipe-len-slider').addEventListener('input', e => {
  sim.pipeLength = Number(e.target.value);
  $('pipe-len-out').textContent = `${sim.pipeLength.toFixed(2)} m`;
  syncHarmonicChips();
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});
$('pipe-temp-slider').addEventListener('input', e => {
  sim.temperatureC = Number(e.target.value);
  $('pipe-temp-out').textContent = `${sim.temperatureC.toFixed(0)} °C`;
  syncHarmonicChips();
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});
$('opt-pressure').addEventListener('change', e => { sim.showPressure = e.target.checked; });
$('opt-pipe-part').addEventListener('change', e => { sim.showParticles = e.target.checked; });

// Shared driving freq
$('drive-freq-slider').addEventListener('input', e => {
  sim.driveFreq = Number(e.target.value);
  sim.driveActive = true;
  sim.pluck = null;
  $('drive-freq-out').textContent = `${sim.driveFreq.toFixed(1)} Hz`;
  syncHarmonicChips();
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});

// Chladni controls
function guardChladniMode() {
  if (sim.modeM === sim.modeN && sim.modeSign === -1) {
    sim.modeSign = 1;
    $('chl-sign-minus').setAttribute('aria-pressed', 'false');
    $('chl-sign-plus').setAttribute('aria-pressed', 'true');
  }
}
$('chl-m-slider').addEventListener('input', e => {
  sim.modeM = Number(e.target.value);
  $('chl-m-out').textContent = `m = ${sim.modeM}`;
  guardChladniMode();
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});
$('chl-n-slider').addEventListener('input', e => {
  sim.modeN = Number(e.target.value);
  $('chl-n-out').textContent = `n = ${sim.modeN}`;
  guardChladniMode();
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});
$('chl-sign-minus').addEventListener('click', () => {
  sim.modeSign = -1;
  guardChladniMode();
  syncControlValues();
  updateTelemetry();
  drawAnalysisPlot();
});
$('chl-sign-plus').addEventListener('click', () => {
  sim.modeSign = 1;
  syncControlValues();
  updateTelemetry();
  drawAnalysisPlot();
});
$('opt-chl-contour').addEventListener('change', e => { sim.showContours = e.target.checked; });
$('scatter-sand-btn').addEventListener('click', () => {
  scatterChladniSand(sim);
  renderer.render(sim);
});

// Fourier & Beats controls
$('sub-harmonics').addEventListener('click', () => {
  sim.subMode = 'harmonics';
  syncControlsVisibility();
  syncControlValues();
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});
$('sub-beats').addEventListener('click', () => {
  sim.subMode = 'beats';
  syncControlsVisibility();
  syncControlValues();
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});
$('fourier-f0-slider').addEventListener('input', e => {
  sim.fundamentalFreq = Number(e.target.value);
  $('fourier-f0-out').textContent = `${sim.fundamentalFreq} Hz`;
  updateTelemetry();
  syncAudio();
});
for (let i = 0; i < 6; i++) {
  $(`harm-${i + 1}`).addEventListener('input', e => {
    sim.harmonics[i] = Number(e.target.value);
    $(`harm-${i + 1}-out`).textContent = sim.harmonics[i].toFixed(2);
    updateTelemetry();
    drawAnalysisPlot();
    syncAudio();
  });
}
document.querySelectorAll('#fourier-presets button').forEach(btn => {
  btn.addEventListener('click', () => {
    const p = HARMONIC_PRESETS[btn.dataset.preset];
    if (!p) return;
    sim.harmonics = [...p.coeffs];
    syncControlValues();
    updateTelemetry();
    drawAnalysisPlot();
    syncAudio();
  });
});
$('beat-f1-slider').addEventListener('input', e => {
  sim.beatF1 = Number(e.target.value);
  $('beat-f1-out').textContent = `${sim.beatF1} Hz`;
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});
$('beat-f2-slider').addEventListener('input', e => {
  sim.beatF2 = Number(e.target.value);
  $('beat-f2-out').textContent = `${sim.beatF2} Hz`;
  updateTelemetry();
  drawAnalysisPlot();
  syncAudio();
});

$('speed-slider').addEventListener('input', e => {
  speedMultiplier = Number(e.target.value);
  $('speed-out').textContent = `${speedMultiplier.toFixed(2)}×`;
});

// Observation notebook & CSV export
let records = [];
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) records = JSON.parse(saved);
} catch {
  records = [];
}

function renderRecords() {
  const list = $('records-list');
  if (!records.length) {
    const p = document.createElement('p');
    p.className = 'caption';
    p.textContent = '아직 저장한 기록이 없습니다. 원하는 순간에 "현재 상태 기록"을 눌러 보세요.';
    list.replaceChildren(p);
    return;
  }
  list.replaceChildren(
    ...records.slice().reverse().map((r, revIdx) => {
      const realIdx = records.length - 1 - revIdx;
      const div = document.createElement('div');
      div.className = 'record-item';
      const txt = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = r.title;
      const span = document.createElement('span');
      span.textContent = r.summary;
      txt.append(strong, span);
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = '삭제';
      del.setAttribute('aria-label', `${r.title} 기록 삭제`);
      del.addEventListener('click', () => {
        records.splice(realIdx, 1);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); } catch {}
        renderRecords();
      });
      div.append(txt, del);
      return div;
    })
  );
}

$('record-btn').addEventListener('click', () => {
  const entry = {
    scenario: sim.scenario.shortTitle,
    title: `${sim.scenario.shortTitle} · ${$('res-badge').textContent}`,
    summary: `${$('r1-label').textContent}: ${$('r1-val').textContent}${$('r1-unit').textContent}, ${$('r2-label').textContent}: ${$('r2-val').textContent}${$('r2-unit').textContent}`,
    t: sim.t.toFixed(2)
  };
  records.push(entry);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); } catch {}
  renderRecords();
});

$('csv-btn').addEventListener('click', () => {
  const header = 'scenario,time_s,status,summary\n';
  const body = records
    .map(r => `"${r.scenario}",${r.t},"${r.title.replaceAll('"', '""')}","${r.summary.replaceAll('"', '""')}"`)
    .join('\n');
  const blob = new Blob([`\uFEFF${header}${body}`], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'standing-wave-records.csv';
  a.click();
  URL.revokeObjectURL(a.href);
});

// Quiz
let quizIndex = 0;
function renderQuiz() {
  const q = QUIZ_ITEMS[quizIndex];
  $('quiz-counter').textContent = `${quizIndex + 1} / ${QUIZ_ITEMS.length}`;
  $('quiz-question').textContent = q.question;
  $('quiz-feedback').textContent = '';
  $('quiz-next').hidden = true;
  const optWrap = $('quiz-options');
  optWrap.replaceChildren(
    ...q.options.map((txt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = `${idx + 1}. ${txt}`;
      btn.addEventListener('click', () => {
        const all = optWrap.querySelectorAll('button');
        all.forEach((b, i) => {
          b.disabled = true;
          if (i === q.answer) b.classList.add('is-correct');
          else if (i === idx) b.classList.add('is-wrong');
        });
        $('quiz-feedback').textContent =
          idx === q.answer ? `정답입니다! ${q.explanation}` : `오답입니다. ${q.explanation}`;
        $('quiz-next').hidden = false;
      });
      return btn;
    })
  );
}

$('quiz-next').addEventListener('click', () => {
  quizIndex = (quizIndex + 1) % QUIZ_ITEMS.length;
  renderQuiz();
});

// Theme toggle & sources
$('theme').addEventListener('click', () => {
  const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  document.body.dataset.theme = next;
  $('theme').textContent = next === 'dark' ? '밝은 테마' : '어두운 테마';
  $('theme').setAttribute('aria-label', next === 'dark' ? '밝은 테마로 전환' : '어두운 테마로 전환');
  drawAnalysisPlot();
  renderer.render(sim);
});

$('sources-links').replaceChildren(
  ...MODEL_SOURCES.flatMap((s, i) => {
    const a = document.createElement('a');
    a.href = s.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = s.label;
    return i === 0 ? [a] : [document.createTextNode(' · '), a];
  })
);

// Main animation loop
let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  if (playing) {
    stepSimulation(sim, dt * speedMultiplier);
    $('clock-out').textContent = `t = ${sim.t.toFixed(2)} s`;
    if (sim.pluck?.active) {
      updateTelemetry();
    }
  }
  renderer.render(sim);
  requestAnimationFrame(loop);
}

window.addEventListener('resize', () => {
  renderer.render(sim);
  drawAnalysisPlot();
});

renderRecords();
renderQuiz();
loadScenario('superposition');
requestAnimationFrame(loop);
