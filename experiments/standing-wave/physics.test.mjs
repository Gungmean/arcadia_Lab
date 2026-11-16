import test from 'node:test';
import assert from 'node:assert/strict';
import {
  speedOfSound,
  stringWaveSpeed,
  getAllowedHarmonics,
  computeResonanceGain,
  evaluateSuperposition,
  getSuperpositionNodesAntinodes,
  pluckString,
  evaluatePipeField,
  evaluateChladni,
  createSimulation,
  stepSimulation
} from './physics.mjs';

test('superposition nodes remain zero across time and spacing equals half wavelength', () => {
  const sim = createSimulation('superposition');
  sim.boundary = 'fixed';
  sim.wavelength = 0.8; // domain L = 2.0 m -> 2.5 wavelengths -> 6 nodes (xNorm = 0, 0.2, 0.4, 0.6, 0.8, 1.0)
  const { nodes, antinodes } = getSuperpositionNodesAntinodes(sim);
  assert.equal(nodes.length, 6);
  for (const nx of nodes) {
    for (let t = 0; t <= 1.2; t += 0.17) {
      const val = evaluateSuperposition(sim, nx, t);
      assert.ok(Math.abs(val.y) < 1e-12, `Node at ${nx} moved to y=${val.y} at t=${t}`);
    }
  }
  assert.ok(antinodes.length >= 5);
  // Check spacing between consecutive nodes = lambda / (2 * L) = 0.4 / 2.0 = 0.2
  assert.ok(Math.abs((nodes[1] - nodes[0]) - 0.2) < 1e-9);
});

test('free boundary superposition turns reflection point x=L into an antinode', () => {
  const sim = createSimulation('superposition');
  sim.boundary = 'free';
  sim.wavelength = 1.0;
  const endVal = evaluateSuperposition(sim, 1.0, 0);
  assert.ok(Math.abs(Math.abs(endVal.y) - 2 * sim.amplitude * 0.48) < 1e-12);
});

test('string fundamental frequency scales with sqrt(T/mu)/(2L) and resonance peaks at harmonics', () => {
  const sim = createSimulation('string');
  const v0 = stringWaveSpeed(sim.tension, sim.linearDensity);
  const { modes } = getAllowedHarmonics('string', sim);
  assert.ok(Math.abs(modes[0].freq - v0 / (2 * sim.length)) < 1e-9);
  assert.ok(Math.abs(modes[2].freq - 3 * modes[0].freq) < 1e-9);

  // Quadrupling tension doubles fundamental frequency
  sim.tension *= 4;
  const { modes: doubled } = getAllowedHarmonics('string', sim);
  assert.ok(Math.abs(doubled[0].freq - 2 * modes[0].freq) < 1e-9);

  // Resonance response sharply peaks on harmonic vs midpoint antiresonance
  const resOn = computeResonanceGain('string', sim, doubled[0].freq);
  const resOff = computeResonanceGain('string', sim, 0.5 * (doubled[0].freq + doubled[1].freq));
  assert.ok(resOn.gain > 0.98);
  assert.ok(resOff.gain < 0.35);
});

test('open pipe allows all integer harmonics whereas closed pipe allows only odd harmonics', () => {
  const openSim = createSimulation('openPipe');
  const closedSim = createSimulation('closedPipe');
  openSim.pipeLength = 0.8;
  closedSim.pipeLength = 0.8;
  const vs = speedOfSound(20);
  assert.ok(Math.abs(vs - 343.62) < 1e-6);

  const openModes = getAllowedHarmonics('openPipe', openSim).modes;
  const closedModes = getAllowedHarmonics('closedPipe', closedSim).modes;
  assert.deepEqual(openModes.slice(0, 4).map(m => m.n), [1, 2, 3, 4]);
  assert.deepEqual(closedModes.slice(0, 4).map(m => m.n), [1, 3, 5, 7]);
  assert.ok(Math.abs(closedModes[0].freq - vs / (4 * 0.8)) < 1e-9);
  assert.ok(Math.abs(openModes[0].freq - 2 * closedModes[0].freq) < 1e-9);

  // Closed pipe end x=L must have displacement=0 and maximum pressure magnitude
  const closedEnd = evaluatePipeField(closedSim, 1.0);
  assert.ok(Math.abs(closedEnd.displacement) < 1e-12);
  assert.ok(Math.abs(closedEnd.pressEnv) > 0.05);
});

test('plucking a string at center suppresses all even harmonics physically', () => {
  const sim = createSimulation('string');
  const coeffs = pluckString(sim, 0.5, 1.0);
  assert.ok(Math.abs(coeffs[0]) > 0.5); // n=1 fundamental strong
  assert.ok(Math.abs(coeffs[1]) < 1e-12); // n=2 node at center -> 0
  assert.ok(Math.abs(coeffs[3]) < 1e-12); // n=4 node at center -> 0
  assert.ok(Math.abs(coeffs[5]) < 1e-12); // n=6 node at center -> 0
});

test('2D Chladni sand particles migrate toward nodal lines over time', () => {
  const sim = createSimulation('chladni');
  sim.modeM = 2;
  sim.modeN = 3;
  sim.modeSign = -1;

  const meanAmp = () =>
    sim.sand.reduce((sum, p) => sum + Math.abs(evaluateChladni(p.u, p.v, sim.modeM, sim.modeN, sim.modeSign)), 0) /
    sim.sand.length;

  const initialMean = meanAmp();
  for (let i = 0; i < 160; i++) {
    stepSimulation(sim, 1 / 60);
  }
  const settledMean = meanAmp();
  assert.ok(settledMean < initialMean * 0.35, `Expected sand to gather near nodal lines: ${initialMean} -> ${settledMean}`);
});
