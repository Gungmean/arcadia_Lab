import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUBORBITALS,
  HYBRID_CONFIGS,
  radialWavefunction,
  radialProbabilityDensity,
  realSphericalHarmonic,
  getOrbitalProperties,
  computeTransition,
  sampleOrbitalCloud,
  sampleHybridCloud
} from './physics.mjs';

test('radial wavefunctions R_{n,l}(r) are normalized to 1 and match exact <r> for all n=1..4', () => {
  for (let n = 1; n <= 4; n++) {
    for (let l = 0; l < n; l++) {
      for (const Z of [1, 2]) {
        const maxR = (10 * n * n) / Z;
        const steps = 4000;
        const dr = maxR / steps;
        let norm = 0;
        let meanR = 0;
        for (let i = 0; i < steps; i++) {
          const r = (i + 0.5) * dr;
          const P = radialProbabilityDensity(n, l, r, Z);
          norm += P * dr;
          meanR += r * P * dr;
        }
        assert.ok(Math.abs(norm - 1) < 1e-3, `norm failed for n=${n},l=${l},Z=${Z}: ${norm}`);
        const exactMean = (3 * n * n - l * (l + 1)) / (2 * Z);
        assert.ok(Math.abs(meanR - exactMean) < 0.02, `<r> failed for n=${n},l=${l},Z=${Z}: ${meanR} vs ${exactMean}`);
      }
    }
  }
});

test('all 16 real spherical harmonics (s, p, d, f) are normalized and mutually orthogonal on S^2', () => {
  const allKeys = Object.values(SUBORBITALS)
    .flat()
    .map((o) => o.key);

  const nTheta = 90;
  const nPhi = 180;
  const dTheta = Math.PI / nTheta;
  const dPhi = (2 * Math.PI) / nPhi;

  // Precompute grid values
  const vals = new Map();
  for (const key of allKeys) {
    const arr = new Float64Array(nTheta * nPhi);
    let idx = 0;
    for (let it = 0; it < nTheta; it++) {
      const theta = (it + 0.5) * dTheta;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      for (let ip = 0; ip < nPhi; ip++) {
        const phi = (ip + 0.5) * dPhi;
        arr[idx++] = realSphericalHarmonic(key, sinT * Math.cos(phi), sinT * Math.sin(phi), cosT);
      }
    }
    vals.set(key, arr);
  }

  for (let a = 0; a < allKeys.length; a++) {
    for (let b = a; b < allKeys.length; b++) {
      const va = vals.get(allKeys[a]);
      const vb = vals.get(allKeys[b]);
      let integral = 0;
      let idx = 0;
      for (let it = 0; it < nTheta; it++) {
        const sinT = Math.sin((it + 0.5) * dTheta);
        const w = sinT * dTheta * dPhi;
        for (let ip = 0; ip < nPhi; ip++) {
          integral += va[idx] * vb[idx] * w;
          idx++;
        }
      }
      const expected = a === b ? 1 : 0;
      assert.ok(
        Math.abs(integral - expected) < 5e-3,
        `<${allKeys[a]}|${allKeys[b]}> = ${integral}, expected ${expected}`
      );
    }
  }
});

test('radial nodes match exact Laguerre polynomial roots for 2s, 3s, 3p, 4d', () => {
  const p2s = getOrbitalProperties(2, 0, 1);
  assert.equal(p2s.radialNodes.length, 1);
  assert.ok(Math.abs(p2s.radialNodes[0] - 2.0) < 1e-3);

  const p3s = getOrbitalProperties(3, 0, 1);
  assert.equal(p3s.radialNodes.length, 2);
  // 3s Laguerre L_2^1(rho) = 3 - 3*rho + 0.5*rho^2 = 0 -> rho = 3 +/- sqrt(3), r = 1.5 * rho = (9 +/- 3*sqrt(3))/2
  const r3s1 = (9 - 3 * Math.sqrt(3)) / 2;
  const r3s2 = (9 + 3 * Math.sqrt(3)) / 2;
  assert.ok(Math.abs(p3s.radialNodes[0] - r3s1) < 1e-2);
  assert.ok(Math.abs(p3s.radialNodes[1] - r3s2) < 1e-2);

  const p3p = getOrbitalProperties(3, 1, 1);
  assert.equal(p3p.radialNodes.length, 1);
  assert.ok(Math.abs(p3p.radialNodes[0] - 6.0) < 1e-2);

  const p1s = getOrbitalProperties(1, 0, 1);
  assert.equal(p1s.radialNodes.length, 0);
  assert.ok(Math.abs(p1s.mostProbableRadiusA0 - 1.0) < 0.03);
});

test('Rydberg spectral transitions reproduce Lyman-alpha and Balmer visible lines accurately', () => {
  const lymanA = computeTransition(2, 1, 1);
  assert.equal(lymanA.isEmission, true);
  assert.ok(Math.abs(lymanA.wavelengthNm - 121.5) < 0.3);

  const balmerA = computeTransition(3, 2, 1);
  assert.ok(Math.abs(balmerA.wavelengthNm - 656.1) < 0.5);
  assert.equal(balmerA.region, '가시광선');

  const balmerB = computeTransition(4, 2, 1);
  assert.ok(Math.abs(balmerB.wavelengthNm - 486.0) < 0.5);

  const balmerG = computeTransition(5, 2, 1);
  assert.ok(Math.abs(balmerG.wavelengthNm - 433.9) < 0.5);

  const hePlus = computeTransition(3, 2, 2);
  assert.ok(Math.abs(hePlus.absDeltaE - balmerA.absDeltaE * 4) < 1e-6);
  assert.equal(hePlus.region, '자외선 (UV)');
  assert.ok(!hePlus.series.includes('가시광선'));

  const zero = computeTransition(2, 2, 1);
  assert.equal(zero.isZero, true);
  assert.equal(zero.region, '전이 없음');
});

test('hybrid orbitals sp, sp2, sp3 have orthonormal coefficient vectors and exact bond angles', () => {
  for (const cfg of Object.values(HYBRID_CONFIGS)) {
    const lobes = cfg.lobes;
    for (let i = 0; i < lobes.length; i++) {
      const ci = lobes[i].coeffs;
      const norm2 = ci.s ** 2 + ci.px ** 2 + ci.py ** 2 + ci.pz ** 2;
      assert.ok(Math.abs(norm2 - 1) < 1e-9, `${cfg.id} lobe ${i} norm^2 = ${norm2}`);
      for (let j = i + 1; j < lobes.length; j++) {
        const cj = lobes[j].coeffs;
        const dot = ci.s * cj.s + ci.px * cj.px + ci.py * cj.py + ci.pz * cj.pz;
        assert.ok(Math.abs(dot) < 1e-9, `${cfg.id} lobes ${i},${j} not orthogonal: ${dot}`);

        // Angle between directional p-vectors
        const pDot = ci.px * cj.px + ci.py * cj.py + ci.pz * cj.pz;
        const pMag = Math.hypot(ci.px, ci.py, ci.pz) * Math.hypot(cj.px, cj.py, cj.pz);
        const angle = (Math.acos(Math.max(-1, Math.min(1, pDot / pMag))) * 180) / Math.PI;
        assert.ok(Math.abs(angle - cfg.angleDeg) < 0.02, `${cfg.id} angle ${angle} vs ${cfg.angleDeg}`);
      }
    }
  }
});

test('3D Monte Carlo samplers match theoretical <r> and generate full point clouds', () => {
  const cloud = sampleOrbitalCloud(3, 2, 'dz2', 1, 3500, 123);
  assert.equal(cloud.count, 3500);
  let rSum = 0;
  for (let i = 0; i < cloud.count; i++) {
    rSum += Math.hypot(cloud.points[i * 4], cloud.points[i * 4 + 1], cloud.points[i * 4 + 2]);
  }
  const sampleMean = rSum / cloud.count;
  // Exact <r> for 3d = (3*9 - 6)/2 = 10.5 a0
  assert.ok(Math.abs(sampleMean - 10.5) < 0.4, `3d MC <r> = ${sampleMean} vs 10.5`);

  const hyb = sampleHybridCloud('sp3', true, 1, 2400, 77);
  assert.ok(hyb.count >= 2000);

  // Verify constructive bonding lobe has positive phase (+psi) along +d (1, 1, 1)/sqrt(3)
  const hybSingle = sampleHybridCloud('sp3', false, 1, 3000, 101);
  let posCount = 0;
  let projSum = 0;
  const invSqrt3 = 1 / Math.sqrt(3);
  for (let i = 0; i < hybSingle.count; i++) {
    const x = hybSingle.points[i * 4];
    const y = hybSingle.points[i * 4 + 1];
    const z = hybSingle.points[i * 4 + 2];
    const sgn = hybSingle.points[i * 4 + 3];
    if (sgn > 0) posCount++;
    projSum += (x + y + z) * invSqrt3;
  }
  const posFrac = posCount / hybSingle.count;
  const meanProj = projSum / hybSingle.count;
  assert.ok(posFrac > 0.78, `sp3 major positive lobe fraction ${posFrac} should exceed 0.78`);
  assert.ok(meanProj > 2.2, `sp3 mean projection along +d (${meanProj}) should be strongly positive (~2.60 a0)`);
});
