import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateDopplerInstant,
  createSimulationState,
  stepSimulation,
  speedOfSoundFromTemp
} from './physics.mjs';

test('moving source compresses front wavelength and raises approaching frequency on axis', () => {
  const approach = evaluateDopplerInstant({
    sourceX: -60,
    listenerX: 60,
    offsetY: 0,
    sourceSpeed: 68,
    listenerSpeed: 0,
    speedOfSound: 340,
    sourceFreq: 440
  });
  // f' = 440 * 340 / (340 - 68) = 440 * 340 / 272 = 550 Hz
  assert.ok(Math.abs(approach.observedFreq - 550) < 0.05);
  assert.ok(approach.lambdaFront < approach.lambdaMedium);
  assert.ok(approach.lambdaRear > approach.lambdaMedium);
  assert.ok(Math.abs(approach.lambdaFront - (340 - 68) / 440) < 1e-6);

  const recede = evaluateDopplerInstant({
    sourceX: 60,
    listenerX: -60,
    offsetY: 0,
    sourceSpeed: 68,
    listenerSpeed: 0,
    speedOfSound: 340,
    sourceFreq: 440
  });
  // f' = 440 * 340 / (340 + 68) = 440 * 340 / 408 = 366.6667 Hz
  assert.ok(Math.abs(recede.observedFreq - (440 * 340) / 408) < 0.05);
});

test('moving listener changes observed frequency without altering medium wavelength', () => {
  const toward = evaluateDopplerInstant({
    sourceX: 0,
    listenerX: 60,
    offsetY: 0,
    sourceSpeed: 0,
    listenerSpeed: -85, // moving left toward source at 0
    speedOfSound: 340,
    sourceFreq: 400
  });
  // f' = 400 * (340 + 85) / 340 = 500 Hz; medium wavelength stays c / f0
  assert.ok(Math.abs(toward.observedFreq - 500) < 0.05);
  assert.ok(Math.abs(toward.lambdaFront - toward.lambdaMedium) < 1e-6);
  assert.ok(Math.abs(toward.lambdaRear - toward.lambdaMedium) < 1e-6);

  const away = evaluateDopplerInstant({
    sourceX: 0,
    listenerX: 60,
    offsetY: 0,
    sourceSpeed: 0,
    listenerSpeed: 85, // moving right away from source
    speedOfSound: 340,
    sourceFreq: 400
  });
  // f' = 400 * (340 - 85) / 340 = 300 Hz
  assert.ok(Math.abs(away.observedFreq - 300) < 0.05);
});

test('co-moving source and listener have zero Doppler shift regardless of wind speed', () => {
  const withWind = evaluateDopplerInstant({
    sourceX: -50,
    listenerX: 50,
    offsetY: 18,
    sourceSpeed: 60,
    listenerSpeed: 60,
    windSpeed: 45,
    speedOfSound: 340,
    sourceFreq: 440
  });
  assert.ok(Math.abs(withWind.observedFreq - 440) < 0.05);
});

test('supersonic source forms Mach cone with sin(mu)=1/M and keeps region ahead silent', () => {
  // M = 510 / 340 = 1.5 -> sin(mu) = 2/3 -> tan(mu) = 2 / sqrt(5) ~ 0.8944
  // Listener ahead of jet (dx = +40, dy = 20): silence (not in cone)
  const ahead = evaluateDopplerInstant({
    sourceX: 0,
    listenerX: 40,
    offsetY: 20,
    sourceSpeed: 510,
    listenerSpeed: 0,
    speedOfSound: 340,
    sourceFreq: 400
  });
  assert.equal(ahead.isSupersonic, true);
  assert.equal(ahead.inMachCone, false);
  assert.equal(ahead.observedFreq, 0);

  // Listener well inside trailing cone (dx = -100, dy = 20 < 100 * 0.8944 = 89.44)
  const inside = evaluateDopplerInstant({
    sourceX: 0,
    listenerX: -100,
    offsetY: 20,
    sourceSpeed: 510,
    listenerSpeed: 0,
    speedOfSound: 340,
    sourceFreq: 400
  });
  assert.equal(inside.inMachCone, true);
  assert.ok(inside.arrivals.length >= 1);
  assert.ok(Math.abs(inside.machAngleDeg - (Math.asin(1 / 1.5) * 180) / Math.PI) < 0.1);
});

test('simulation steps expand wavefronts at speedOfSound and trigger sonic boom on cone entry', () => {
  const state = createSimulationState('supersonic', {
    sourceStartX: -40,
    listenerStartX: 20,
    offsetY: 20
  });
  state.playbackRate = 1;
  state.wavefronts = [];
  let sawBoom = false;
  for (let i = 0; i < 12; i++) {
    const res = stepSimulation(state, 0.03);
    if (res && state.boomFlash > 0.5) sawBoom = true;
  }
  assert.ok(state.wavefronts.length > 0);
  assert.ok(sawBoom);
});

test('speedOfSoundFromTemp increases linearly around 340 m/s at 15 C', () => {
  const v15 = speedOfSoundFromTemp(15);
  assert.ok(Math.abs(v15 - 340.39) < 0.1);
  assert.ok(speedOfSoundFromTemp(30) > v15);
});
