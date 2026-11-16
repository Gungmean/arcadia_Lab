export const SCENARIO_CONFIGS = {
  movingSource: {
    id: 'movingSource',
    worldWidth: 360,
    worldHeight: 190,
    speedOfSound: 340,
    sourceFreq: 440,
    sourceSpeed: 95,
    listenerSpeed: 0,
    windSpeed: 0,
    offsetY: 22,
    sourceStartX: -145,
    listenerStartX: 20,
    emissionRate: 11
  },
  movingListener: {
    id: 'movingListener',
    worldWidth: 360,
    worldHeight: 190,
    speedOfSound: 340,
    sourceFreq: 440,
    sourceSpeed: 0,
    listenerSpeed: 85,
    windSpeed: 0,
    offsetY: 18,
    sourceStartX: 0,
    listenerStartX: -140,
    emissionRate: 11
  },
  bothMoving: {
    id: 'bothMoving',
    worldWidth: 360,
    worldHeight: 190,
    speedOfSound: 340,
    sourceFreq: 440,
    sourceSpeed: 70,
    listenerSpeed: -60,
    windSpeed: 30,
    offsetY: 20,
    sourceStartX: -135,
    listenerStartX: 135,
    emissionRate: 11
  },
  supersonic: {
    id: 'supersonic',
    worldWidth: 420,
    worldHeight: 220,
    speedOfSound: 340,
    sourceFreq: 380,
    sourceSpeed: 442,
    listenerSpeed: 0,
    windSpeed: 0,
    offsetY: 42,
    sourceStartX: -175,
    listenerStartX: 35,
    emissionRate: 14
  },
  comparison: {
    id: 'comparison',
    worldWidth: 360,
    worldHeight: 190,
    speedOfSound: 340,
    sourceFreq: 440,
    sourceSpeed: 120,
    listenerSpeed: 0,
    windSpeed: 0,
    offsetY: 0,
    sourceStartX: -130,
    listenerStartX: 40,
    emissionRate: 12
  }
};

export const DOPPLER_PRESETS = [
  { id: 'ambulance', label: '구급차 통과 (95 m/s)', scenario: 'movingSource', sourceFreq: 520, sourceSpeed: 95, listenerSpeed: 0, windSpeed: 0, offsetY: 20 },
  { id: 'onAxis', label: '일직선 접근·후퇴 (0 m)', scenario: 'movingSource', sourceFreq: 440, sourceSpeed: 85, listenerSpeed: 0, windSpeed: 0, offsetY: 0 },
  { id: 'runToward', label: '청취자 접근 (+102 m/s)', scenario: 'movingListener', sourceFreq: 440, sourceSpeed: 0, listenerSpeed: 102, windSpeed: 0, offsetY: 12 },
  { id: 'headOn', label: '정면 교차 (+75 / -75)', scenario: 'bothMoving', sourceFreq: 440, sourceSpeed: 75, listenerSpeed: -75, windSpeed: 0, offsetY: 16 },
  { id: 'mach13', label: '초음속 마하 1.3 (442 m/s)', scenario: 'supersonic', sourceFreq: 380, sourceSpeed: 442, listenerSpeed: 0, windSpeed: 0, offsetY: 42 },
  { id: 'mach18', label: '초음속 마하 1.8 (612 m/s)', scenario: 'supersonic', sourceFreq: 380, sourceSpeed: 612, listenerSpeed: 0, windSpeed: 0, offsetY: 42 }
];

export function speedOfSoundFromTemp(tempC = 15) {
  return 331.3 + 0.606 * tempC;
}

/**
 * Exact 2D retarded-time Doppler solver in a moving medium (windSpeed along +x).
 * Source moves along y=0 at speed sourceSpeed; listener moves along y=offsetY at speed listenerSpeed.
 */
export function evaluateDopplerInstant({
  sourceX,
  listenerX,
  offsetY = 0,
  sourceSpeed = 0,
  listenerSpeed = 0,
  windSpeed = 0,
  speedOfSound = 340,
  sourceFreq = 440
}) {
  const c = Math.max(40, speedOfSound);
  const f0 = Math.max(40, sourceFreq);
  const us = sourceSpeed - windSpeed;
  const uo = listenerSpeed - windSpeed;
  const dx = listenerX - sourceX;
  const dy = offsetY;
  const distSq = dx * dx + dy * dy;
  const dist = Math.sqrt(distSq);

  const du = dx * us; // dot(d, u_s) since u_s = (us, 0)
  const a = c * c - us * us;
  const mach = Math.abs(us) / c;
  const isSupersonic = Math.abs(us) >= c;

  let delays = [];
  let inMachCone = true;
  let onShockBoundary = false;

  if (dist < 1e-6) {
    delays = [0];
  } else if (Math.abs(a) < 1e-4) {
    // Exactly Mach 1 relative to medium: -2*(du)*Delta - distSq = 0
    if (du < -1e-6) {
      delays = [-distSq / (2 * du)];
    } else {
      inMachCone = false;
    }
  } else if (a > 0) {
    // Subsonic: always unique causal delay > 0
    const disc = du * du + a * distSq;
    const delta = (du + Math.sqrt(Math.max(0, disc))) / a;
    if (delta >= 0) delays = [delta];
  } else {
    // Supersonic (|us| > c, a < 0): inside trailing cone iff du < 0 and discriminant >= 0
    const disc = du * du + a * distSq;
    if (du >= 0 || disc < 0) {
      inMachCone = false;
    } else {
      const sqrtDisc = Math.sqrt(disc);
      // Since a < 0: (-du +/- sqrtDisc) / (-a) gives two positive delays
      const d1 = (du + sqrtDisc) / a;
      const d2 = (du - sqrtDisc) / a;
      if (d1 >= 0) delays.push(d1);
      if (d2 >= 0 && Math.abs(d2 - d1) > 1e-6) delays.push(d2);
      onShockBoundary = disc < Math.abs(a) * 6;
    }
  }

  if (delays.length === 0) {
    return {
      observedFreq: 0,
      freqRatio: 0,
      lambdaFront: c > us ? Math.max(0.01, (c - us) / f0) : 0,
      lambdaRear: (c + us) / f0,
      lambdaMedium: c / f0,
      lambdaLocal: 0,
      mach,
      machAngleDeg: mach > 1 ? (Math.asin(1 / mach) * 180) / Math.PI : 90,
      cosTheta: dist > 1e-6 ? -dx / dist : 0,
      distance: dist,
      acousticPath: dist,
      inMachCone: false,
      isSupersonic,
      sonicBoomIntensity: 0,
      pan: Math.max(-0.9, Math.min(0.9, -dx / 120)),
      arrivals: []
    };
  }

  // Primary arrival: shortest delay (most recently emitted wavefront arriving now)
  delays.sort((p, q) => p - q);
  const arrivals = delays.map((delta) => {
    const rx = dx + us * delta;
    const ry = dy;
    const pathLen = Math.max(1e-6, c * delta);
    const nx = dist < 1e-6 ? 1 : rx / pathLen;
    const ny = dist < 1e-6 ? 0 : ry / pathLen;

    const usDotN = us * nx;
    const uoDotN = uo * nx;
    const denom = c - usDotN;
    const numer = Math.max(0, c - uoDotN);
    let ratio;
    if (Math.abs(denom) < 4) {
      ratio = Math.min(6, numer / 4);
    } else if (denom < 0) {
      // Receding side of second arrival inside Mach cone
      ratio = Math.abs(numer / denom);
    } else {
      ratio = numer / denom;
    }
    return {
      delay: delta,
      nx,
      ny,
      acousticPath: pathLen,
      ratio: Math.min(6, ratio),
      freq: f0 * Math.min(6, ratio)
    };
  });

  const primary = arrivals[0];
  const machAngleDeg = mach > 1 ? (Math.asin(Math.min(1, 1 / mach)) * 180) / Math.PI : 90;

  // Wavelength ahead & behind source in stationary air (along axis, adjusted for wind along x)
  const lambdaFront = us < c ? (c - us) / f0 : 0;
  const lambdaRear = (c + us) / f0;
  const lambdaAtListener = (c - us * primary.nx) / f0;

  // Sonic boom spike near the Mach cone envelope
  let sonicBoomIntensity = 0;
  if (isSupersonic && inMachCone) {
    const machSin = 1 / Math.max(1.0001, mach);
    const machTan = machSin / Math.sqrt(Math.max(1e-6, 1 - machSin * machSin));
    const coneY = Math.abs(dx) * machTan;
    const coneDiff = Math.abs(Math.abs(dy) - coneY);
    if (dx < 0 && coneDiff < 9) {
      sonicBoomIntensity = Math.max(0, 1 - coneDiff / 9);
    }
  }

  return {
    observedFreq: primary.freq,
    freqRatio: primary.ratio,
    lambdaFront,
    lambdaRear,
    lambdaMedium: c / f0,
    lambdaLocal: Math.max(0.01, lambdaAtListener),
    mach,
    machAngleDeg,
    cosTheta: primary.nx,
    distance: dist,
    acousticPath: primary.acousticPath,
    inMachCone,
    isSupersonic,
    onShockBoundary,
    sonicBoomIntensity,
    pan: Math.max(-0.9, Math.min(0.9, (sourceX - listenerX) / 110)),
    arrivals
  };
}

export function createSimulationState(scenarioId = 'movingSource', overrides = {}) {
  const cfg = SCENARIO_CONFIGS[scenarioId] || SCENARIO_CONFIGS.movingSource;
  const state = {
    scenario: cfg.id,
    worldWidth: cfg.worldWidth,
    worldHeight: cfg.worldHeight,
    speedOfSound: overrides.speedOfSound ?? cfg.speedOfSound,
    sourceFreq: overrides.sourceFreq ?? cfg.sourceFreq,
    sourceSpeed: overrides.sourceSpeed ?? cfg.sourceSpeed,
    listenerSpeed: overrides.listenerSpeed ?? cfg.listenerSpeed,
    windSpeed: overrides.windSpeed ?? cfg.windSpeed,
    offsetY: overrides.offsetY ?? cfg.offsetY,
    emissionRate: cfg.emissionRate,
    t: 0,
    running: true,
    playbackRate: 0.28,
    wrapWorld: true,
    showVectors: true,
    showMachCone: true,
    showWaveNormals: true,
    soundEnabled: false,
    soundMode: 'siren',
    sourceX: overrides.sourceStartX ?? cfg.sourceStartX,
    listenerX: overrides.listenerStartX ?? cfg.listenerStartX,
    wavefronts: [],
    emitAccumulator: 0,
    history: [],
    historyTimer: 0,
    boomFlash: 0,
    wasInCone: false
  };

  // Seed initial wavefronts so the canvas has rich structure immediately upon load
  seedInitialWavefronts(state);
  recordHistoryPoint(state);
  return state;
}

export function seedInitialWavefronts(state) {
  state.wavefronts = [];
  const stepDt = 1 / state.emissionRate;
  const maxAge = (state.worldWidth * 0.72) / Math.max(80, state.speedOfSound);
  const steps = Math.min(18, Math.floor(maxAge / stepDt));
  for (let i = steps; i >= 1; i--) {
    const age = i * stepDt;
    const x = state.sourceX - state.sourceSpeed * age + state.windSpeed * age;
    const r = state.speedOfSound * age;
    if (r > 0) {
      state.wavefronts.push({
        x,
        y: 0,
        r,
        age,
        index: steps - i
      });
    }
  }
}

export function recordHistoryPoint(state) {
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
  state.history.push({
    t: state.t,
    observedFreq: metrics.observedFreq,
    sourceFreq: state.sourceFreq,
    inMachCone: metrics.inMachCone,
    boom: metrics.sonicBoomIntensity
  });
  if (state.history.length > 220) {
    state.history.shift();
  }
  return metrics;
}

export function stepSimulation(state, realDt) {
  const simDt = Math.min(0.05, Math.max(0, realDt)) * state.playbackRate;
  if (simDt <= 0) return null;

  state.t += simDt;
  state.sourceX += state.sourceSpeed * simDt;
  state.listenerX += state.listenerSpeed * simDt;

  const halfW = state.worldWidth * 0.52;
  let wrapped = false;
  if (state.wrapWorld) {
    if (state.sourceSpeed > 0 && state.sourceX > halfW) {
      state.sourceX = -halfW;
      wrapped = true;
    } else if (state.sourceSpeed < 0 && state.sourceX < -halfW) {
      state.sourceX = halfW;
      wrapped = true;
    }
    if (state.listenerSpeed > 0 && state.listenerX > halfW) {
      state.listenerX = -halfW;
    } else if (state.listenerSpeed < 0 && state.listenerX < -halfW) {
      state.listenerX = halfW;
    }
  }

  // Update existing wavefronts (drift with wind + expand at speedOfSound)
  const maxR = state.worldWidth * 1.15;
  for (let i = state.wavefronts.length - 1; i >= 0; i--) {
    const wf = state.wavefronts[i];
    wf.x += state.windSpeed * simDt;
    wf.r += state.speedOfSound * simDt;
    wf.age += simDt;
    if (wf.r > maxR) {
      state.wavefronts.splice(i, 1);
    }
  }

  if (wrapped) {
    state.wavefronts = state.wavefronts.filter((wf) => wf.r < state.worldWidth * 0.42);
  }

  // Emit periodic wavefront rings
  const emitInterval = 1 / Math.max(3, Math.min(28, state.emissionRate * (state.sourceFreq / 440)));
  state.emitAccumulator += simDt;
  let guard = 0;
  while (state.emitAccumulator >= emitInterval && guard < 8) {
    state.emitAccumulator -= emitInterval;
    const lag = state.emitAccumulator;
    state.wavefronts.push({
      x: state.sourceX - (state.sourceSpeed - state.windSpeed) * lag,
      y: 0,
      r: state.speedOfSound * lag,
      age: lag
    });
    guard += 1;
  }

  state.historyTimer += simDt;
  let metrics = null;
  if (state.historyTimer >= 0.015) {
    state.historyTimer = 0;
    metrics = recordHistoryPoint(state);
  } else {
    metrics = evaluateDopplerInstant({
      sourceX: state.sourceX,
      listenerX: state.listenerX,
      offsetY: state.offsetY,
      sourceSpeed: state.sourceSpeed,
      listenerSpeed: state.listenerSpeed,
      windSpeed: state.windSpeed,
      speedOfSound: state.speedOfSound,
      sourceFreq: state.sourceFreq
    });
  }

  // Trigger boom pulse when entering Mach cone from outside
  if (metrics.isSupersonic && metrics.inMachCone && !state.wasInCone) {
    state.boomFlash = 1;
  } else {
    state.boomFlash = Math.max(0, state.boomFlash - realDt * 2.5);
  }
  state.wasInCone = metrics.inMachCone;

  return metrics;
}
