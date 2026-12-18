import {
  L_LETTERS,
  SUBORBITALS,
  ORBITAL_PRESETS,
  HYBRID_CONFIGS,
  ELEMENTS_DATA,
  evaluateWavefunction,
  getOrbitalProperties,
  computeTransition,
  sampleOrbitalCloud,
  sampleHybridCloud,
  sampleTransitionCloud
} from './physics.mjs';
import { MODE_EXPLANATIONS, QUIZ_ITEMS } from './lessons.mjs';
import { AtomicOrbitalRenderer, renderRadialPlot } from './renderer.mjs';

const $ = (id) => document.getElementById(id);

const canvas = $('orbital-canvas');
const plotCanvas = $('radial-plot');
const renderer = new AtomicOrbitalRenderer(canvas);

const NOTE_STORAGE_KEY = 'arcadia_atomic_orbital_notes_v1';

const SUPERSCRIPTS = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const toSuperscript = (num) =>
  String(num)
    .split('')
    .map((ch) => SUPERSCRIPTS[ch] || ch)
    .join('');

const escapeHtml = (str) =>
  String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const isThumbMode =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('thumb') === '1';

const state = {
  mode: 'orbital3d',
  n: 3,
  l: 2,
  sub: 'dz2',
  Z: 1,
  pointCount: 4200,
  zoom: 1.0,
  yaw: 0.62,
  pitch: 0.36,
  autoRotate: true,
  cutaway: false,
  showNodes: true,
  showAxes: true,
  hideHud: isThumbMode,
  slicePlane: 'xz',
  sliceProbe: null,
  nInit: 3,
  nFinal: 2,
  hybridId: 'sp3',
  hybridShowAll: true,
  elementZ: 6,
  animTime: 0
};

let theme = 'dark';
let currentCloud = null;
let currentTransitionCloud = null;
let currentProps = null;
let rafId = null;
let lastTs = null;
let isDragging = false;
let lastPointer = { x: 0, y: 0 };

function rebuildClouds() {
  currentProps = getOrbitalProperties(state.n, state.l, state.Z);
  if (state.mode === 'hybrid') {
    currentCloud = sampleHybridCloud(state.hybridId, state.hybridShowAll, state.Z, state.pointCount);
  } else {
    currentCloud = sampleOrbitalCloud(state.n, state.l, state.sub, state.Z, state.pointCount);
  }

  // Exact unclamped hydrogenic dipole pair (nLo s <-> nHi pz) for n = 1..6
  const nLo = Math.min(state.nInit, state.nFinal);
  const nHi = Math.max(state.nInit, state.nFinal);
  if (nLo === nHi) {
    currentTransitionCloud = sampleTransitionCloud(nLo, 0, 's', nLo, 0, 's', state.Z, 2800);
  } else {
    currentTransitionCloud = sampleTransitionCloud(nLo, 0, 's', nHi, 1, 'pz', state.Z, 3200);
  }
}

function getOrbitalDisplayName() {
  if (state.mode === 'spectrum') {
    return `전이 n=${state.nInit} → n=${state.nFinal}`;
  }
  if (state.mode === 'hybrid') {
    return (HYBRID_CONFIGS[state.hybridId] || HYBRID_CONFIGS.sp3).name;
  }
  const subInfo = (SUBORBITALS[state.l] || SUBORBITALS[0]).find((o) => o.key === state.sub);
  return `${state.n}${subInfo ? subInfo.label : L_LETTERS[state.l]}`;
}

function syncPrincipleText() {
  const info = MODE_EXPLANATIONS[state.mode];
  $('principle-kicker').textContent = info.kicker;
  $('principle-title').textContent = info.title;
  $('principle-caption').textContent = info.caption;
  $('main-formula').textContent = info.formula;
  $('story').textContent = info.story;
  $('stage-title-bar').textContent = `${info.kicker} · ${getOrbitalDisplayName()}`;
}

function syncQuantumSelectors() {
  document.querySelectorAll('#n-seg button').forEach((b) => {
    b.setAttribute('aria-pressed', Number(b.dataset.n) === state.n ? 'true' : 'false');
  });

  document.querySelectorAll('#l-seg button').forEach((b) => {
    const lv = Number(b.dataset.l);
    b.disabled = lv >= state.n;
    b.setAttribute('aria-pressed', lv === state.l ? 'true' : 'false');
  });

  const subSelect = $('ctrl-sub');
  const list = SUBORBITALS[state.l] || SUBORBITALS[0];
  subSelect.innerHTML = list
    .map(
      (item) =>
        `<option value="${item.key}">${state.n}${item.label} (${item.mDesc}) — ${item.angularNodes}</option>`
    )
    .join('');
  if (!list.some((item) => item.key === state.sub)) {
    state.sub = list[0].key;
  }
  subSelect.value = state.sub;

  $('ctrl-z').value = String(state.Z);
  $('ctrl-points').value = String(state.pointCount);
  $('out-points').textContent = `${state.pointCount.toLocaleString()}개`;
  $('ctrl-zoom').value = String(state.zoom);
  $('out-zoom').textContent = `${state.zoom.toFixed(2)}×`;

  $('chk-cutaway').checked = state.cutaway;
  $('chk-nodes').checked = state.showNodes;
  $('chk-axes').checked = state.showAxes;
  $('chk-rotate').checked = state.autoRotate;

  // Enable/disable controls according to active mode
  const is3DOrbital = state.mode === 'orbital3d' || state.mode === 'aufbau';
  const isSlice = state.mode === 'slice2d';
  const isSpec = state.mode === 'spectrum';

  $('chk-cutaway').disabled = !is3DOrbital;
  $('chk-nodes').disabled = isSpec || state.mode === 'hybrid';
  $('chk-axes').disabled = isSlice || isSpec;
  $('chk-rotate').disabled = isSlice;

  $('rotate-btn').hidden = isSlice;
  $('cutaway-btn').hidden = !is3DOrbital;
  $('cutaway-btn').setAttribute('aria-pressed', state.cutaway ? 'true' : 'false');
  $('stage').classList.toggle('is-spectrum', isSpec);

  document.querySelectorAll('#slice-seg button').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.plane === state.slicePlane ? 'true' : 'false');
  });

  document.querySelectorAll('#hybrid-seg button').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.hybrid === state.hybridId ? 'true' : 'false');
  });
  $('btn-hybrid-mode').setAttribute('aria-pressed', state.hybridShowAll ? 'true' : 'false');
  $('btn-hybrid-mode').textContent = state.hybridShowAll
    ? '전체 기하 구조 (모든 로브)'
    : '단일 로브 (위상 +/− 비교)';

  $('ctrl-n-init').value = String(state.nInit);
  $('out-n-init').textContent = `n = ${state.nInit}`;
  $('ctrl-n-final').value = String(state.nFinal);
  $('out-n-final').textContent = `n = ${state.nFinal}`;
  $('ctrl-element').value = String(state.elementZ);

  $('grp-orbital').hidden = state.mode === 'hybrid' || state.mode === 'spectrum';
  $('grp-slice').hidden = state.mode !== 'slice2d';
  $('grp-spectrum').hidden = state.mode !== 'spectrum';
  $('grp-hybrid').hidden = state.mode !== 'hybrid';
  $('grp-aufbau').hidden = state.mode !== 'aufbau';
}

function syncElementValenceOrbital() {
  const el = ELEMENTS_DATA.find((item) => item.Z === state.elementZ);
  if (!el) return;
  const subshells = el.config.map(([s]) => ({ n: Number(s[0]), l: L_LETTERS.indexOf(s[1]) }));
  const matchesCurrent = subshells.some((s) => s.n === state.n && s.l === state.l);
  if (!matchesCurrent) {
    const last = subshells[subshells.length - 1];
    state.n = Math.min(4, last.n);
    state.l = Math.max(0, last.l);
    state.sub = (SUBORBITALS[state.l] || SUBORBITALS[0])[0].key;
  }
}

function renderAufbauBoxes() {
  const el = ELEMENTS_DATA.find((item) => item.Z === state.elementZ) || ELEMENTS_DATA[5];
  const wrap = $('aufbau-boxes');
  const note = $('aufbau-note');
  const capMap = { s: 1, p: 3, d: 5, f: 7 };

  wrap.innerHTML = el.config
    .map(([subName, electrons]) => {
      const nVal = Number(subName[0]);
      const lChar = subName[1];
      const lVal = L_LETTERS.indexOf(lChar);
      const boxCount = capMap[lChar] || 1;
      const slots = Array.from({ length: boxCount }, (_, i) => {
        const hasUp = electrons > i;
        const hasDown = electrons > i + boxCount;
        const txt = hasUp && hasDown ? '↑↓' : hasUp ? '↑' : '';
        return `<span class="spin-slot">${txt}</span>`;
      }).join('');
      const isCurrent = state.n === nVal && state.l === lVal;
      return `<button type="button" class="subshell-btn" data-sub-n="${nVal}" data-sub-l="${lVal}" aria-pressed="${isCurrent ? 'true' : 'false'}"><strong>${subName}<sup>${electrons}</sup></strong><span class="spin-slots">${slots}</span></button>`;
    })
    .join('');

  wrap.querySelectorAll('button.subshell-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.n = Number(btn.dataset.subN);
      state.l = Number(btn.dataset.subL);
      state.sub = (SUBORBITALS[state.l] || SUBORBITALS[0])[0].key;
      rebuildClouds();
      syncQuantumSelectors();
      renderAufbauBoxes();
      updateUI();
    });
  });

  const unpaired = el.config.reduce((acc, [subName, electrons]) => {
    const boxes = capMap[subName[1]] || 1;
    const up = Math.min(electrons, boxes);
    const down = Math.max(0, electrons - boxes);
    return acc + (up - down);
  }, 0);
  const configStr = el.config.map(([s, e]) => `${s}${toSuperscript(e)}`).join(' ');
  note.textContent = `${el.name} (${el.sym}, Z=${el.Z}): ${configStr} · 홀전자 ${unpaired}개${el.note ? ' — ' + el.note : ''}`;
}

function renderQuantumTable() {
  const tbody = $('quantum-tbody');
  const head = $('table-subtitle');

  if (state.mode === 'spectrum') {
    head.textContent = `원자번호 Z = ${state.Z} 기준 주요 전자 전이(라이만·발머·파셴 계열)`;
    const pairs = [
      [2, 1],
      [3, 1],
      [3, 2],
      [4, 2],
      [5, 2],
      [6, 2],
      [4, 3]
    ];
    tbody.innerHTML = pairs
      .map(([ni, nf]) => {
        const t = computeTransition(ni, nf, state.Z);
        return `<tr><td>n=${ni} → n=${nf}</td><td class="num">${t.absDeltaE.toFixed(3)} eV</td><td class="num">${t.wavelengthNm.toFixed(1)} nm</td><td class="num">${t.freqTHz.toFixed(1)} THz</td><td>${t.series}</td><td><span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${t.rgbHex};vertical-align:middle;margin-right:6px;"></span>${t.region}</td></tr>`;
      })
      .join('');
    return;
  }

  if (state.mode === 'hybrid') {
    const e2 = getOrbitalProperties(2, 0, state.Z).energyEv;
    head.textContent = `원자가 껍질 n = 2 (Z = ${state.Z}) 기준 sp · sp² · sp³ 혼성 오비탈 비교`;
    tbody.innerHTML = Object.values(HYBRID_CONFIGS)
      .map(
        (h) =>
          `<tr><td><strong>${h.id}</strong></td><td class="num">${e2.toFixed(2)} eV (n=2)</td><td class="num">${h.angleDeg.toFixed(1)}°</td><td class="num">s ${h.sChar} / p ${h.pChar}</td><td class="num">${h.lobes.length}개</td><td>${h.geometry}</td></tr>`
      )
      .join('');
    return;
  }

  head.textContent = `주양자수 n = ${state.n}, 핵전하 Z = ${state.Z} 부껍질별 양자수·마디·반지름 요약`;
  const rows = [];
  for (let lv = 0; lv < state.n; lv++) {
    const pr = getOrbitalProperties(state.n, lv, state.Z);
    const deg = 2 * lv + 1;
    rows.push(
      `<tr><td><strong>${state.n}${L_LETTERS[lv]}</strong> (l=${lv})</td><td class="num">${pr.energyEv.toFixed(2)} eV</td><td class="num">${pr.meanRadiusA0.toFixed(2)} a₀ (${pr.meanRadiusAngstrom.toFixed(2)} Å)</td><td class="num">${pr.radialNodesCount} / ${pr.angularNodesCount} (총 ${pr.totalNodesCount})</td><td class="num">${deg}개 (최대 ${deg * 2}e⁻)</td><td>${pr.radialNodes.length ? pr.radialNodes.map((r) => r.toFixed(2) + 'a₀').join(', ') : '없음'}</td></tr>`
    );
  }
  tbody.innerHTML = rows.join('');
}

function updateUI() {
  const props = currentProps || getOrbitalProperties(state.n, state.l, state.Z);

  if (state.mode === 'spectrum') {
    const tr = computeTransition(state.nInit, state.nFinal, state.Z);
    $('m1-label').textContent = '전이 에너지 ΔE';
    $('m1-val').textContent = `${tr.absDeltaE.toFixed(3)} eV`;
    $('m2-label').textContent = '광자 파장 λ';
    $('m2-val').textContent = tr.isZero ? '전이 없음' : `${tr.wavelengthNm.toFixed(1)} nm`;
    $('m3-label').textContent = '스펙트럼 계열';
    $('m3-val').textContent = tr.isZero ? '변화 없음' : `${tr.series.split(' ')[0]} · ${tr.region}`;
    $('m4-label').textContent = '전이 방향';
    $('m4-val').textContent = tr.isZero ? '동일 준위' : tr.isEmission ? '방출 (Emission)' : '흡수 (Absorption)';
    $('plot-title').textContent = `전이 전·후 방사 확률 비교 (n=${state.nInit} vs n=${state.nFinal})`;
    $('plot-sub').textContent = '주양자수 변화에 따른 전자 껍질 반지름의 팽창·수축';
  } else if (state.mode === 'hybrid') {
    const h = HYBRID_CONFIGS[state.hybridId] || HYBRID_CONFIGS.sp3;
    $('m1-label').textContent = '혼성화 유형';
    $('m1-val').textContent = `${h.id} (${h.lobes.length}로브)`;
    $('m2-label').textContent = '이상적 결합각';
    $('m2-val').textContent = `${h.angleDeg.toFixed(1)}°`;
    $('m3-label').textContent = 's / p 기여 비율';
    $('m3-val').textContent = `s ${h.sChar} : p ${h.pChar}`;
    $('m4-label').textContent = '분자 기하';
    $('m4-val').textContent = h.geometry.split('·')[0].trim();
    $('plot-title').textContent = '혼성화 기저 2s · 2p 방사 확률 분포 비교';
    $('plot-sub').textContent = 'n = 2 원자가 껍질에서 2s와 2p가 겹쳐 방향성 로브 형성';
  } else {
    $('m1-label').textContent = '에너지 준위 Eₙ';
    $('m1-val').textContent = `${props.energyEv.toFixed(2)} eV`;
    $('m2-label').textContent = '평균 반지름 ⟨r⟩';
    $('m2-val').textContent = `${props.meanRadiusA0.toFixed(2)} a₀ (${props.meanRadiusAngstrom.toFixed(2)} Å)`;
    $('m3-label').textContent = '마디 수 (방사 / 각)';
    $('m3-val').textContent = `${props.radialNodesCount} / ${props.angularNodesCount} (총 ${props.totalNodesCount})`;
    $('m4-label').textContent = '최빈 반지름 rₘₐₓ';
    $('m4-val').textContent = `${props.mostProbableRadiusA0.toFixed(2)} a₀`;
    $('plot-title').textContent = '방사 확률 분포 P(r) = r²|Rₙₗ(r)|² 및 파동함수 Rₙₗ(r)';
    $('plot-sub').textContent = '노란 점: 방사 마디 위치 · 녹색 점선: 기대값 ⟨r⟩';
  }

  $('camera-out').textContent =
    state.mode === 'slice2d'
      ? `단면: ${state.slicePlane.toUpperCase()} 평면 · 범위 ±${(props.extentA0 / state.zoom).toFixed(1)} a₀`
      : `시야각 yaw=${Math.round((state.yaw * 180) / Math.PI)}° · pitch=${Math.round((state.pitch * 180) / Math.PI)}°`;

  syncPrincipleText();
  renderQuantumTable();
  renderer.render(state, props, currentCloud, currentTransitionCloud, theme);
  renderRadialPlot(plotCanvas, state, props, theme);
}

function setMode(modeId) {
  state.mode = modeId;
  document.querySelectorAll('.tabs button').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.mode === modeId ? 'true' : 'false');
  });
  if (modeId === 'aufbau') {
    syncElementValenceOrbital();
  }
  rebuildClouds();
  syncQuantumSelectors();
  if (modeId === 'aufbau') renderAufbauBoxes();
  updateUI();
}

function bindEvents() {
  document.querySelectorAll('.tabs button').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  document.querySelectorAll('#n-seg button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.n = Number(btn.dataset.n);
      if (state.l >= state.n) state.l = state.n - 1;
      state.sub = (SUBORBITALS[state.l] || SUBORBITALS[0])[0].key;
      rebuildClouds();
      syncQuantumSelectors();
      if (state.mode === 'aufbau') renderAufbauBoxes();
      updateUI();
    });
  });

  document.querySelectorAll('#l-seg button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lv = Number(btn.dataset.l);
      if (lv >= state.n) return;
      state.l = lv;
      state.sub = (SUBORBITALS[state.l] || SUBORBITALS[0])[0].key;
      rebuildClouds();
      syncQuantumSelectors();
      if (state.mode === 'aufbau') renderAufbauBoxes();
      updateUI();
    });
  });

  $('ctrl-sub').addEventListener('change', (e) => {
    state.sub = e.target.value;
    rebuildClouds();
    updateUI();
  });

  $('ctrl-z').addEventListener('change', (e) => {
    state.Z = Number(e.target.value);
    rebuildClouds();
    updateUI();
  });

  $('ctrl-points').addEventListener('input', (e) => {
    state.pointCount = Number(e.target.value);
    $('out-points').textContent = `${state.pointCount.toLocaleString()}개`;
    rebuildClouds();
    updateUI();
  });

  $('ctrl-zoom').addEventListener('input', (e) => {
    state.zoom = Number(e.target.value);
    $('out-zoom').textContent = `${state.zoom.toFixed(2)}×`;
    updateUI();
  });

  $('chk-cutaway').addEventListener('change', (e) => {
    state.cutaway = e.target.checked;
    syncQuantumSelectors();
    updateUI();
  });

  $('cutaway-btn').addEventListener('click', () => {
    state.cutaway = !state.cutaway;
    syncQuantumSelectors();
    updateUI();
  });

  $('chk-nodes').addEventListener('change', (e) => {
    state.showNodes = e.target.checked;
    updateUI();
  });

  $('chk-axes').addEventListener('change', (e) => {
    state.showAxes = e.target.checked;
    updateUI();
  });

  $('chk-rotate').addEventListener('change', (e) => {
    state.autoRotate = e.target.checked;
    $('rotate-btn').setAttribute('aria-pressed', state.autoRotate ? 'true' : 'false');
    $('rotate-btn').textContent = state.autoRotate ? 'Ⅱ 자동 회전' : '▶ 자동 회전';
  });

  $('rotate-btn').addEventListener('click', () => {
    state.autoRotate = !state.autoRotate;
    $('chk-rotate').checked = state.autoRotate;
    $('rotate-btn').setAttribute('aria-pressed', state.autoRotate ? 'true' : 'false');
    $('rotate-btn').textContent = state.autoRotate ? 'Ⅱ 자동 회전' : '▶ 자동 회전';
  });

  $('reset-view-btn').addEventListener('click', () => {
    state.yaw = 0.62;
    state.pitch = 0.36;
    state.zoom = 1.0;
    syncQuantumSelectors();
    updateUI();
  });

  document.querySelectorAll('#slice-seg button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.slicePlane = btn.dataset.plane;
      syncQuantumSelectors();
      updateUI();
    });
  });

  document.querySelectorAll('#hybrid-seg button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.hybridId = btn.dataset.hybrid;
      rebuildClouds();
      syncQuantumSelectors();
      updateUI();
    });
  });

  $('btn-hybrid-mode').addEventListener('click', () => {
    state.hybridShowAll = !state.hybridShowAll;
    rebuildClouds();
    syncQuantumSelectors();
    updateUI();
  });

  $('ctrl-n-init').addEventListener('input', (e) => {
    state.nInit = Number(e.target.value);
    rebuildClouds();
    syncQuantumSelectors();
    updateUI();
  });

  $('ctrl-n-final').addEventListener('input', (e) => {
    state.nFinal = Number(e.target.value);
    rebuildClouds();
    syncQuantumSelectors();
    updateUI();
  });

  document.querySelectorAll('[data-trans]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [ni, nf] = btn.dataset.trans.split(',').map(Number);
      state.nInit = ni;
      state.nFinal = nf;
      rebuildClouds();
      syncQuantumSelectors();
      updateUI();
    });
  });

  const elSel = $('ctrl-element');
  elSel.innerHTML = ELEMENTS_DATA.map((item) => `<option value="${item.Z}">${item.Z}. ${item.name} (${item.sym})</option>`).join('');
  elSel.addEventListener('change', (e) => {
    state.elementZ = Number(e.target.value);
    const el = ELEMENTS_DATA.find((item) => item.Z === state.elementZ);
    if (el) {
      const lastSub = el.config[el.config.length - 1][0];
      state.n = Math.min(4, Number(lastSub[0]));
      state.l = Math.max(0, L_LETTERS.indexOf(lastSub[1]));
      state.sub = (SUBORBITALS[state.l] || SUBORBITALS[0])[0].key;
    }
    rebuildClouds();
    syncQuantumSelectors();
    renderAufbauBoxes();
    updateUI();
  });

  const presetGrid = $('preset-grid');
  presetGrid.innerHTML = ORBITAL_PRESETS.map(
    (p) => `<button type="button" data-preset="${p.id}">${p.label}</button>`
  ).join('');
  presetGrid.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = ORBITAL_PRESETS.find((item) => item.id === btn.dataset.preset);
      if (!p) return;
      state.n = p.n;
      state.l = p.l;
      state.sub = p.sub;
      state.Z = p.Z;
      state.cutaway = p.cutaway;
      if (state.mode === 'hybrid' || state.mode === 'spectrum') {
        state.mode = 'orbital3d';
        document.querySelectorAll('.tabs button').forEach((b) => {
          b.setAttribute('aria-pressed', b.dataset.mode === 'orbital3d' ? 'true' : 'false');
        });
      }
      rebuildClouds();
      syncQuantumSelectors();
      updateUI();
    });
  });

  canvas.addEventListener('pointerdown', (evt) => {
    if (state.mode === 'slice2d') return;
    isDragging = true;
    lastPointer = { x: evt.clientX, y: evt.clientY };
    canvas.setPointerCapture?.(evt.pointerId);
  });

  canvas.addEventListener('pointermove', (evt) => {
    if (state.mode === 'slice2d') {
      const rect = canvas.getBoundingClientRect();
      const size = Math.min(rect.width - 36, rect.height - 36);
      const ox = (rect.width - size) / 2;
      const oy = (rect.height - size) / 2;
      const px = evt.clientX - rect.left;
      const py = evt.clientY - rect.top;
      if (px >= ox && px <= ox + size && py >= oy && py <= oy + size) {
        const extent = (currentProps?.extentA0 || 12) / state.zoom;
        const u = ((px - ox) / size * 2 - 1) * extent;
        const v = (1 - (py - oy) / size * 2) * extent;
        let x = 0;
        let y = 0;
        let z = 0;
        if (state.slicePlane === 'xz') {
          x = u;
          z = v;
        } else if (state.slicePlane === 'xy') {
          x = u;
          y = v;
        } else {
          y = u;
          z = v;
        }
        const psi = evaluateWavefunction(state.n, state.l, state.sub, x, y, z, state.Z);
        state.sliceProbe = { inside: true, u, v, r: Math.hypot(x, y, z), psi };
        updateUI();
      } else if (state.sliceProbe?.inside) {
        state.sliceProbe = { inside: false };
        updateUI();
      }
      return;
    }

    if (!isDragging) return;
    const dx = evt.clientX - lastPointer.x;
    const dy = evt.clientY - lastPointer.y;
    lastPointer = { x: evt.clientX, y: evt.clientY };
    state.yaw += dx * 0.01;
    state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch + dy * 0.01));
    updateUI();
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  canvas.addEventListener(
    'wheel',
    (evt) => {
      evt.preventDefault();
      state.zoom = Math.max(0.55, Math.min(2.0, state.zoom - evt.deltaY * 0.001));
      syncQuantumSelectors();
      updateUI();
    },
    { passive: false }
  );

  $('theme').addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.body.dataset.theme = theme;
    const nextLabel = theme === 'dark' ? '밝은 테마' : '어두운 테마';
    $('theme').textContent = nextLabel;
    $('theme').setAttribute('aria-label', `${nextLabel}로 전환`);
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
    // ignore storage quota
  }
}

function renderNotes() {
  const list = loadNotes();
  const tbody = $('note-tbody');
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="6">아직 기록된 관찰이 없습니다. 현재 오비탈·스펙트럼 데이터를 저장해 보세요.</td></tr>';
    return;
  }
  tbody.innerHTML = list
    .map(
      (n) =>
        `<tr><td>${escapeHtml(n.orbital)}</td><td class="num">Z=${escapeHtml(n.Z)}</td><td class="num">${escapeHtml(n.energy)}</td><td class="num">${escapeHtml(n.nodes)}</td><td>${escapeHtml(n.memo)}</td><td><button type="button" data-del="${escapeHtml(n.id)}">삭제</button></td></tr>`
    )
    .join('');
  tbody.querySelectorAll('button[data-del]').forEach((b) => {
    b.addEventListener('click', () => {
      saveNotes(loadNotes().filter((item) => item.id !== b.dataset.del));
      renderNotes();
    });
  });
}

function initNotebook() {
  $('note-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const props = currentProps || getOrbitalProperties(state.n, state.l, state.Z);
    const memo = $('note-input').value.trim() || '관찰 기록';

    let orbitalLabel = getOrbitalDisplayName();
    let energyText = `${props.energyEv.toFixed(2)} eV`;
    let detailText = `${props.radialNodesCount} / ${props.angularNodesCount}`;

    if (state.mode === 'spectrum') {
      const tr = computeTransition(state.nInit, state.nFinal, state.Z);
      orbitalLabel = `전이 n=${state.nInit}→n=${state.nFinal}`;
      energyText = `ΔE ${tr.absDeltaE.toFixed(2)} eV`;
      detailText = tr.isZero ? '전이 없음' : `λ=${tr.wavelengthNm.toFixed(1)} nm (${tr.region})`;
    } else if (state.mode === 'hybrid') {
      const h = HYBRID_CONFIGS[state.hybridId] || HYBRID_CONFIGS.sp3;
      const e2 = getOrbitalProperties(2, 0, state.Z).energyEv;
      orbitalLabel = `${h.id} 혼성 (n=2)`;
      energyText = `${e2.toFixed(2)} eV`;
      detailText = `결합각 ${h.angleDeg.toFixed(1)}°`;
    }

    const next = [
      {
        id: String(Date.now()),
        orbital: orbitalLabel,
        Z: state.Z,
        energy: energyText,
        nodes: detailText,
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
    const lines = [['항목', '핵전하Z', '에너지', '마디/파장/각도', '관찰 메모'].join(',')];
    list.forEach((n) => {
      lines.push(
        [
          `"${String(n.orbital).replaceAll('"', '""')}"`,
          n.Z,
          `"${String(n.energy).replaceAll('"', '""')}"`,
          `"${String(n.nodes).replaceAll('"', '""')}"`,
          `"${String(n.memo).replaceAll('"', '""')}"`
        ].join(',')
      );
    });
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'atomic-orbital-observations.csv';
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
    if (qIdx + 1 < QUIZ_ITEMS.length) qIdx += 1;
    else {
      qIdx = 0;
      score = 0;
    }
    renderQ();
  });

  renderQ();
}

function loop(ts) {
  if (lastTs === null) lastTs = ts;
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;

  let dirty = false;
  if (state.mode === 'spectrum') {
    state.animTime += dt;
    if (state.autoRotate && !isDragging) state.yaw += dt * 0.25;
    dirty = true;
  } else if (state.mode !== 'slice2d' && state.autoRotate && !isDragging) {
    state.yaw += dt * 0.34;
    dirty = true;
  }

  if (dirty) {
    const props = currentProps || getOrbitalProperties(state.n, state.l, state.Z);
    renderer.render(state, props, currentCloud, currentTransitionCloud, theme);
  }
  rafId = requestAnimationFrame(loop);
}

rebuildClouds();
bindEvents();
initNotebook();
initQuiz();
syncQuantumSelectors();
renderAufbauBoxes();
updateUI();
rafId = requestAnimationFrame(loop);

window.addEventListener('beforeunload', () => {
  if (rafId) cancelAnimationFrame(rafId);
});
