export const SCENARIOS = {
  superposition: {
    id: 'superposition',
    shortTitle: '간섭·정상파 원리',
    title: '마주 오는 두 진행파의 간섭과 정상파 형성',
    subtitle: '진폭·파장·진동수가 같은 두 진행파가 반대 방향으로 만나 중첩하면 파동이 나아가지 않는 정상파(Standing wave)가 됩니다.',
    formula: 'y₁ + y₂ = A sin(kx − ωt) + A sin(kx + ωt) = 2A sin(kx) cos(ωt)',
    defaults: {
      boundary: 'fixed', // 'fixed' | 'free'
      wavelength: 1.0, // in fraction of domain L=2.0 m
      frequency: 1.8, // visual oscillation Hz
      amplitude: 1.0,
      showComponents: true,
      showEnvelope: true,
      showParticles: true
    }
  },
  string: {
    id: 'string',
    shortTitle: '현의 공명·배음',
    title: '양끝이 고정된 현의 정상파와 고유 진동수',
    subtitle: '장력(T)과 선밀도(μ)에 의해 전파 속력 v = √(T/μ)가 정해지며, 길이 L 안에 반파장(λ/2)의 정수배가 들어갈 때만 공명이 일어납니다.',
    formula: 'λₙ = 2L / n   ·   fₙ = (n / 2L) √(T / μ)   (n = 1, 2, 3, …)',
    defaults: {
      length: 0.80, // m
      tension: 80, // N
      linearDensity: 0.001, // kg/m (1.0 g/m -> v = 282.8 m/s, f1 = 176.8 Hz)
      driveFreq: 176.78, // Hz
      qFactor: 18,
      showEnvelope: true,
      showParticles: false
    }
  },
  openPipe: {
    id: 'openPipe',
    shortTitle: '열린 관 기주 공명',
    title: '양쪽이 열린 관의 종파 공명과 변위·압력 분포',
    subtitle: '열린 끝은 공기가 자유롭게 드나드는 변위 배(압력 마디)가 되며, 기본 진동수의 모든 정수배(1, 2, 3, …) 배음이 공명합니다.',
    formula: 'λₙ = 2L / n   ·   fₙ = n vₛ / (2L)   ·   vₛ ≈ 331.5 + 0.606 T_C',
    defaults: {
      pipeLength: 0.80, // m
      temperatureC: 20, // °C (v_s = 343.62 m/s, f1 = 214.76 Hz)
      driveFreq: 214.76,
      qFactor: 16,
      showPressure: true,
      showParticles: true
    }
  },
  closedPipe: {
    id: 'closedPipe',
    shortTitle: '닫힌 관(피스톤)',
    title: '한쪽이 막힌 관의 기주 공명과 홀수 차 배음',
    subtitle: '막힌 피스톤 면은 항상 변위 마디(압력 배), 열린 끝은 변위 배가 되므로 관 길이가 λ/4, 3λ/4, 5λ/4…일 때만 공명합니다.',
    formula: 'λₙ = 4L / n   ·   fₙ = n vₛ / (4L)   (n = 1, 3, 5, 7, … 홀수만)',
    defaults: {
      pipeLength: 0.60, // m (tuned to ~429.5 Hz at n=3: 3*343.62/(4*0.6) = 429.53 Hz)
      temperatureC: 20,
      driveFreq: 429.53,
      qFactor: 16,
      showPressure: true,
      showParticles: true
    }
  },
  chladni: {
    id: 'chladni',
    shortTitle: '2D 클라드니 도형',
    title: '2차원 평면 정상파: 클라드니 음향 공명 무늬',
    subtitle: '진동하는 정사각 금속판 위에서 모래 입자들은 격렬히 떨리는 배를 피해 진폭이 0인 2차원 마디선(Nodal line) 위로 모여듭니다.',
    formula: 'z(x,y) ∝ cos(mπx/L)cos(nπy/L) ± cos(nπx/L)cos(mπy/L) = 0',
    defaults: {
      modeM: 2,
      modeN: 3,
      modeSign: -1, // +1 (symmetric) | -1 (antisymmetric)
      showContours: true,
      baseFreq: 196
    }
  },
  fourier: {
    id: 'fourier',
    shortTitle: '푸리에 합성·맥놀이',
    title: '배음의 푸리에 정상파 중첩과 두 음의 맥놀이',
    subtitle: '실제 악기의 음색은 기본파와 여러 배음 정상파의 합으로 결정되며, 비슷한 진동수 f₁, f₂가 만나면 맥놀이(|f₁ − f₂|)가 생깁니다.',
    formula: 'y(x,t) = Σ cₙ sin(nπx/L) cos(nω₁t)   ·   f_맥놀이 = |f₁ − f₂|',
    defaults: {
      subMode: 'harmonics', // 'harmonics' | 'beats'
      fundamentalFreq: 220, // Hz
      harmonics: [1.0, 0.45, 0.25, 0.12, 0.06, 0.0],
      beatF1: 220,
      beatF2: 224
    }
  }
};

export const HARMONIC_PRESETS = {
  fundamental: { label: '기본 진동', coeffs: [1.0, 0.0, 0.0, 0.0, 0.0, 0.0] },
  violin: { label: '톱니파(현악기)', coeffs: [1.0, 0.5, 0.33, 0.25, 0.2, 0.16] },
  clarinet: { label: '홀수배음(사각파)', coeffs: [1.0, 0.0, 0.33, 0.0, 0.2, 0.0] },
  triangle: { label: '삼각파(부드러운음)', coeffs: [1.0, 0.0, -0.11, 0.0, 0.04, 0.0] }
};

export function speedOfSound(tempC = 20) {
  return 331.5 + 0.606 * tempC;
}

export function stringWaveSpeed(tension = 80, linearDensity = 0.001) {
  return Math.sqrt(Math.max(0.1, tension) / Math.max(1e-5, linearDensity));
}

export function getAllowedHarmonics(scenarioId, sim) {
  if (scenarioId === 'string') {
    const L = sim.length;
    const v = stringWaveSpeed(sim.tension, sim.linearDensity);
    const list = [];
    for (let n = 1; n <= 8; n++) {
      const wavelength = (2 * L) / n;
      const freq = (n * v) / (2 * L);
      list.push({
        n,
        label: `제${n}배음 (n=${n})`,
        wavelength,
        freq,
        nodes: n + 1,
        antinodes: n
      });
    }
    return { waveSpeed: v, modes: list };
  }

  if (scenarioId === 'openPipe') {
    const L = sim.pipeLength;
    const v = speedOfSound(sim.temperatureC);
    const list = [];
    for (let n = 1; n <= 8; n++) {
      const wavelength = (2 * L) / n;
      const freq = (n * v) / (2 * L);
      list.push({
        n,
        label: `제${n}배음 (n=${n})`,
        wavelength,
        freq,
        nodes: n,
        antinodes: n + 1
      });
    }
    return { waveSpeed: v, modes: list };
  }

  if (scenarioId === 'closedPipe') {
    const L = sim.pipeLength;
    const v = speedOfSound(sim.temperatureC);
    const list = [];
    for (let k = 1; k <= 7; k++) {
      const n = 2 * k - 1;
      const wavelength = (4 * L) / n;
      const freq = (n * v) / (4 * L);
      list.push({
        n,
        label: `제${n}배음 (n=${n})`,
        wavelength,
        freq,
        nodes: k,
        antinodes: k
      });
    }
    return { waveSpeed: v, modes: list };
  }

  return { waveSpeed: 0, modes: [] };
}

export function computeResonanceGain(scenarioId, sim, freqOverride = null) {
  const { waveSpeed, modes } = getAllowedHarmonics(scenarioId, sim);
  if (!modes.length) {
    return { gain: 1, qualityScore: 1, nearest: null, waveSpeed, modes };
  }
  const f = freqOverride ?? sim.driveFreq;
  const Q = sim.qFactor || 16;

  let lorentzSum = 0;
  let nearest = modes[0];
  let bestRel = Infinity;

  for (const mode of modes) {
    const gamma = Math.max(2.0, mode.freq / (2 * Q));
    const df = f - mode.freq;
    const contrib = (gamma * gamma) / (df * df + gamma * gamma);
    lorentzSum += contrib;
    const rel = Math.abs(df) / mode.freq;
    if (rel < bestRel) {
      bestRel = rel;
      nearest = mode;
    }
  }
  const qualityScore = Math.min(1, lorentzSum);
  const gain = 0.14 + 0.86 * Math.sqrt(qualityScore);
  return {
    gain,
    qualityScore,
    isResonant: qualityScore >= 0.72,
    nearest,
    relError: bestRel,
    waveSpeed,
    modes
  };
}

export function evaluateSuperposition(sim, xNorm, t = sim.t) {
  // Domain spans L_vis = 2.0 m; boundary xNorm=1 is fixed or free
  const L = 2.0;
  const x = xNorm * L;
  const lambda = Math.max(0.25, sim.wavelength);
  const k = (2 * Math.PI) / lambda;
  const omega = 2 * Math.PI * sim.frequency;
  const A = sim.amplitude * 0.48;

  if (sim.boundary === 'free') {
    // Free boundary at x = L: reflected wave suffers 0 phase shift so x = L is an antinode
    // y1 = A cos(k(x-L) - wt), y2 = A cos(k(x-L) + wt) -> sum = 2A cos(k(L-x)) cos(wt)
    const argR = k * (x - L) - omega * t;
    const argL = k * (x - L) + omega * t;
    const y1 = A * Math.cos(argR);
    const y2 = A * Math.cos(argL);
    return {
      y1,
      y2,
      y: y1 + y2,
      envelope: 2 * A * Math.abs(Math.cos(k * (L - x)))
    };
  }

  // Fixed boundary at x = L: phase shift pi upon reflection so y1 + y2 = 0 at x = L
  const argR = k * (L - x) + omega * t;
  const argL = k * (L - x) - omega * t;
  // Incoming wave travels rightward: sin(k*(x-L) - wt) = -sin(k*(L-x) + wt)
  const y1 = -A * Math.sin(argR);
  const y2 = -A * Math.sin(argL);
  // y1 + y2 = -2 A sin(k(L - x)) cos(wt)
  return {
    y1,
    y2,
    y: y1 + y2,
    envelope: 2 * A * Math.abs(Math.sin(k * (L - x)))
  };
}

export function getSuperpositionNodesAntinodes(sim) {
  const L = 2.0;
  const lambda = Math.max(0.25, sim.wavelength);
  const k = (2 * Math.PI) / lambda;
  const nodes = [];
  const antinodes = [];

  if (sim.boundary === 'fixed') {
    // sin(k(L - x)) = 0 => L - x = m * lambda / 2
    for (let m = 0; m * (lambda * 0.5) <= L + 1e-6; m++) {
      const x = L - m * (lambda * 0.5);
      if (x >= -1e-6 && x <= L + 1e-6) nodes.push(x / L);
    }
    for (let m = 0; (m + 0.5) * (lambda * 0.5) <= L + 1e-6; m++) {
      const x = L - (m + 0.5) * (lambda * 0.5);
      if (x >= -1e-6 && x <= L + 1e-6) antinodes.push(x / L);
    }
  } else {
    // cos(k(L - x)) = 0 => antinodes at L - m*lambda/2, nodes at L - (m+0.5)*lambda/2
    for (let m = 0; m * (lambda * 0.5) <= L + 1e-6; m++) {
      const x = L - m * (lambda * 0.5);
      if (x >= -1e-6 && x <= L + 1e-6) antinodes.push(x / L);
    }
    for (let m = 0; (m + 0.5) * (lambda * 0.5) <= L + 1e-6; m++) {
      const x = L - (m + 0.5) * (lambda * 0.5);
      if (x >= -1e-6 && x <= L + 1e-6) nodes.push(x / L);
    }
  }
  nodes.sort((a, b) => a - b);
  antinodes.sort((a, b) => a - b);
  return { nodes, antinodes };
}

export function evaluateStringDisplacement(sim, xNorm, t = sim.t) {
  const L = sim.length;
  const x = xNorm * L;
  const res = sim._cachedResonance || computeResonanceGain('string', sim);
  const v = res.waveSpeed;
  const k = (2 * Math.PI * sim.driveFreq) / v;
  // Normalize visual oscillation speed so waves remain clearly visible at 60 fps regardless of kHz audio freq
  const visPhase = sim.visPhase ?? 0;

  let y = res.gain * Math.sin(k * (L - x)) * Math.cos(visPhase);
  let env = res.gain * Math.abs(Math.sin(k * (L - x)));

  // Add transient plucked modes if active
  if (sim.pluck && sim.pluck.active) {
    const dtPluck = Math.max(0, t - sim.pluck.startTime);
    const dampBase = Math.exp(-dtPluck * 1.15);
    if (dampBase < 0.008) {
      sim.pluck.active = false;
    } else {
      let yPluck = 0;
      let envPluck = 0;
      const coeffs = sim.pluck.coeffs;
      for (let m = 0; m < coeffs.length; m++) {
        const n = m + 1;
        const c = coeffs[m];
        if (Math.abs(c) < 1e-5) continue;
        const modeDamp = Math.exp(-dtPluck * (0.9 + 0.25 * n));
        const spatial = Math.sin(n * Math.PI * xNorm);
        yPluck += c * modeDamp * spatial * Math.cos(n * sim.pluck.visOmega * dtPluck);
        envPluck += Math.abs(c) * modeDamp * Math.abs(spatial);
      }
      y = sim.driveActive ? y * 0.35 + yPluck : yPluck;
      env = sim.driveActive ? Math.max(env * 0.35, envPluck) : envPluck;
    }
  }
  return { y, envelope: env };
}

export function pluckString(sim, xNorm, strength = 0.95) {
  const a = Math.max(0.06, Math.min(0.94, xNorm));
  const coeffs = [];
  for (let n = 1; n <= 12; n++) {
    // Exact Fourier sine series coefficients for a triangular pluck at x/L = a
    const c =
      ((2 * strength) / (n * n * Math.PI * Math.PI * a * (1 - a))) *
      Math.sin(n * Math.PI * a);
    coeffs.push(c);
  }
  sim.pluck = {
    active: true,
    startTime: sim.t,
    pluckXNorm: a,
    coeffs,
    visOmega: 8.5 // visible fundamental angular speed rad/s
  };
  sim.driveActive = false;
  return coeffs;
}

export function evaluatePipeField(sim, xNorm) {
  const L = sim.pipeLength;
  const x = xNorm * L;
  const scenarioId = sim.scenarioId === 'closedPipe' ? 'closedPipe' : 'openPipe';
  const res = sim._cachedResonance || computeResonanceGain(scenarioId, sim);
  const k = (2 * Math.PI * sim.driveFreq) / res.waveSpeed;
  const phase = Math.cos(sim.visPhase ?? 0);

  if (scenarioId === 'closedPipe') {
    // Closed end at x = L: displacement xi = 0, pressure excess dp = max (90 deg out of spatial phase)
    const spatialDisp = Math.sin(k * (L - x));
    const spatialPress = Math.cos(k * (L - x));
    return {
      displacement: res.gain * spatialDisp * phase,
      pressure: res.gain * spatialPress * (-phase),
      dispEnv: res.gain * Math.abs(spatialDisp),
      pressEnv: res.gain * Math.abs(spatialPress)
    };
  }

  // Open end at x = L: displacement xi = max, pressure excess dp = 0
  const spatialDisp = Math.cos(k * (L - x));
  const spatialPress = -Math.sin(k * (L - x));
  return {
    displacement: res.gain * spatialDisp * phase,
    pressure: res.gain * spatialPress * phase,
    dispEnv: res.gain * Math.abs(spatialDisp),
    pressEnv: res.gain * Math.abs(spatialPress)
  };
}

export function evaluateChladni(u, v, m, n, sign = -1) {
  const term1 = Math.cos(m * Math.PI * u) * Math.cos(n * Math.PI * v);
  const term2 = Math.cos(n * Math.PI * u) * Math.cos(m * Math.PI * v);
  return 0.5 * (term1 + sign * term2);
}

export function chladniFrequencyEstimate(m, n, baseFreq = 140) {
  // Chladni's law heuristic scaling for square plate: f ~ C * (m + 2n)^p or (m^2 + n^2)
  return Math.round(baseFreq * ((m * m + n * n) / 5));
}

export function evaluateFourierString(sim, xNorm) {
  if (sim.subMode === 'beats') {
    const f1 = sim.beatF1;
    const f2 = sim.beatF2;
    const t = sim.t * 0.45; // time-slowed so beats between ~4 Hz difference oscillate cleanly visually
    const y1 = 0.5 * Math.sin(2 * Math.PI * f1 * t - xNorm * 6 * Math.PI);
    const y2 = 0.5 * Math.sin(2 * Math.PI * f2 * t - xNorm * 6 * Math.PI);
    return { y: y1 + y2, y1, y2, envelope: Math.abs(Math.cos(Math.PI * (f1 - f2) * t)) };
  }

  let y = 0;
  let normSum = 0;
  const visOmega = 7.2;
  for (let i = 0; i < sim.harmonics.length; i++) {
    const n = i + 1;
    const c = sim.harmonics[i];
    normSum += Math.abs(c);
    if (Math.abs(c) < 1e-5) continue;
    y += c * Math.sin(n * Math.PI * xNorm) * Math.cos(n * visOmega * sim.t);
  }
  const scale = normSum > 1.2 ? 1.15 / normSum : 1.0;
  return { y: y * scale, envelope: normSum * scale * 0.85 };
}

function createChladniSand(count = 1350) {
  const sand = [];
  for (let i = 0; i < count; i++) {
    // Deterministic quasi-uniform initial distribution
    const u = ((Math.sin(i * 12.9898 + 1.23) * 43758.5453) % 1 + 1) % 1;
    const v = ((Math.sin(i * 78.233 + 4.56) * 43758.5453) % 1 + 1) % 1;
    sand.push({ u: 0.02 + u * 0.96, v: 0.02 + v * 0.96, vx: 0, vy: 0 });
  }
  return sand;
}

function createPipeAirParticles(count = 420) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const baseX = ((i + 0.5) / count) * 0.96 + 0.02;
    const yFrac = (((Math.sin(i * 91.7 + 0.7) * 43758.5453) % 1) + 1) % 1;
    pts.push({
      x0: baseX,
      yFrac: 0.1 + yFrac * 0.8
    });
  }
  return pts;
}

export function createSimulation(scenarioId = 'superposition', overrides = {}) {
  const scenario = SCENARIOS[scenarioId] || SCENARIOS.superposition;
  const d = scenario.defaults;

  const sim = {
    scenarioId: scenario.id,
    scenario,
    t: 0,
    visPhase: 0,
    driveActive: true,
    pluck: null,
    // Scenario-specific parameters
    boundary: d.boundary ?? 'fixed',
    wavelength: d.wavelength ?? 1.0,
    frequency: d.frequency ?? 1.8,
    amplitude: d.amplitude ?? 1.0,
    showComponents: d.showComponents ?? true,
    showEnvelope: d.showEnvelope ?? true,
    showParticles: d.showParticles ?? true,
    showPressure: d.showPressure ?? true,
    showContours: d.showContours ?? true,

    length: d.length ?? 0.8,
    tension: d.tension ?? 80,
    linearDensity: d.linearDensity ?? 0.001,
    pipeLength: d.pipeLength ?? 0.8,
    temperatureC: d.temperatureC ?? 20,
    driveFreq: d.driveFreq ?? 220,
    qFactor: d.qFactor ?? 16,

    modeM: d.modeM ?? 2,
    modeN: d.modeN ?? 3,
    modeSign: d.modeSign ?? -1,
    baseFreq: d.baseFreq ?? 196,

    subMode: d.subMode ?? 'harmonics',
    fundamentalFreq: d.fundamentalFreq ?? 220,
    harmonics: d.harmonics ? [...d.harmonics] : [1, 0.45, 0.25, 0.12, 0.06, 0],
    beatF1: d.beatF1 ?? 220,
    beatF2: d.beatF2 ?? 224,

    sand: scenario.id === 'chladni' ? createChladniSand(1350) : [],
    airParticles:
      scenario.id === 'openPipe' || scenario.id === 'closedPipe'
        ? createPipeAirParticles(420)
        : [],
    _seed: 1337,
    ...overrides
  };

  if (sim.scenarioId === 'string' || sim.scenarioId === 'openPipe' || sim.scenarioId === 'closedPipe') {
    sim._cachedResonance = computeResonanceGain(sim.scenarioId, sim);
  }
  return sim;
}

export function scatterChladniSand(sim) {
  sim.sand = createChladniSand(sim.sand?.length || 1350);
}

function nextRand(sim) {
  sim._seed = (sim._seed * 1664525 + 1013904223) >>> 0;
  return sim._seed / 4294967296;
}

export function stepSimulation(sim, dt = 1 / 60) {
  sim.t += dt;
  // Keep visual oscillation smoothly scaled so every harmonic stays clear visually
  let visRate = 7.5;
  if (sim.scenarioId === 'string' || sim.scenarioId === 'openPipe' || sim.scenarioId === 'closedPipe') {
    const res = computeResonanceGain(sim.scenarioId, sim);
    sim._cachedResonance = res;
    const baseF = Math.max(40, res.modes[0]?.freq || 200);
    visRate = 6.8 * Math.min(3.5, Math.max(0.6, sim.driveFreq / baseF));
  } else if (sim.scenarioId === 'superposition') {
    visRate = 2 * Math.PI * sim.frequency;
  }
  sim.visPhase += dt * visRate;

  if (sim.scenarioId === 'chladni' && sim.sand.length > 0) {
    const m = sim.modeM;
    const n = sim.modeN;
    const s = sim.modeSign;
    const eps = 0.004;
    const steps = Math.max(1, Math.min(4, Math.round(dt * 90)));
    for (let k = 0; k < steps; k++) {
      for (let i = 0; i < sim.sand.length; i++) {
        const p = sim.sand[i];
        const z = evaluateChladni(p.u, p.v, m, n, s);
        const amp = Math.abs(z);
        if (amp < 0.015) continue;
        // Sand jumps radially proportional to local plate vibration |z| and drifts down gradient of z^2
        const zx = (Math.abs(evaluateChladni(p.u + eps, p.v, m, n, s)) - amp) / eps;
        const zy = (Math.abs(evaluateChladni(p.u, p.v + eps, m, n, s)) - amp) / eps;
        const kick = amp * 0.022;
        const jx = (nextRand(sim) - 0.5) * kick;
        const jy = (nextRand(sim) - 0.5) * kick;
        p.u += -zx * amp * 0.00055 + jx;
        p.v += -zy * amp * 0.00055 + jy;
        if (p.u < 0.01) p.u = 0.01 + nextRand(sim) * 0.02;
        if (p.u > 0.99) p.u = 0.99 - nextRand(sim) * 0.02;
        if (p.v < 0.01) p.v = 0.01 + nextRand(sim) * 0.02;
        if (p.v > 0.99) p.v = 0.99 - nextRand(sim) * 0.02;
      }
    }
  }
}
