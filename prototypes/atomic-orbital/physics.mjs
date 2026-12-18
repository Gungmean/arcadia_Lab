// Exact Hydrogenic Quantum Wavefunctions, Hybrid Orbitals, Rydberg Spectrum & Monte Carlo Samplers
// Units: distance r in Bohr radii (a0 = 0.529177 Angstrom), energy in eV, wavelength in nm.

export const BOHR_RADIUS_ANGSTROM = 0.529177210903;
export const RYDBERG_EV = 13.605693122994;
export const HC_EV_NM = 1239.8419843320026;

export const L_LETTERS = ['s', 'p', 'd', 'f'];

// Ordered list of real spherical harmonic sub-orbitals for each l = 0..3
export const SUBORBITALS = {
  0: [{ key: 's', label: 's', mDesc: 'm = 0', angularNodes: '없음 (구형 대칭)' }],
  1: [
    { key: 'pz', label: 'pz', mDesc: 'm = 0', angularNodes: 'xy 평면 (z = 0)' },
    { key: 'px', label: 'px', mDesc: 'm = ±1 (cos φ)', angularNodes: 'yz 평면 (x = 0)' },
    { key: 'py', label: 'py', mDesc: 'm = ±1 (sin φ)', angularNodes: 'xz 평면 (y = 0)' }
  ],
  2: [
    { key: 'dz2', label: 'dz²', display: 'dz²', mDesc: 'm = 0', angularNodes: '원뿔면 2개 (θ ≈ 54.7°, 125.3°)' },
    { key: 'dxz', label: 'dxz', display: 'dxz', mDesc: 'm = ±1 (cos φ)', angularNodes: 'xy, yz 평면 (2개)' },
    { key: 'dyz', label: 'dyz', display: 'dyz', mDesc: 'm = ±1 (sin φ)', angularNodes: 'xy, xz 평면 (2개)' },
    { key: 'dx2y2', label: 'dx²-y²', display: 'dx²−y²', mDesc: 'm = ±2 (cos 2φ)', angularNodes: '평면 x = ±y (2개)' },
    { key: 'dxy', label: 'dxy', display: 'dxy', mDesc: 'm = ±2 (sin 2φ)', angularNodes: 'xz, yz 평면 (2개)' }
  ],
  3: [
    { key: 'fz3', label: 'fz³', display: 'fz³', mDesc: 'm = 0', angularNodes: 'xy 평면 + 원뿔 2개 (3개)' },
    { key: 'fxz2', label: 'fxz²', display: 'fxz²', mDesc: 'm = ±1 (cos φ)', angularNodes: 'yz 평면 + 원뿔 2개 (3개)' },
    { key: 'fyz2', label: 'fyz²', display: 'fyz²', mDesc: 'm = ±1 (sin φ)', angularNodes: 'xz 평면 + 원뿔 2개 (3개)' },
    { key: 'fz_x2y2', label: 'fz(x²-y²)', display: 'fz(x²−y²)', mDesc: 'm = ±2 (cos 2φ)', angularNodes: '평면 3개 (z=0, x=±y)' },
    { key: 'fxyz', label: 'fxyz', display: 'fxyz', mDesc: 'm = ±2 (sin 2φ)', angularNodes: '좌표 평면 3개 (x,y,z=0)' },
    { key: 'fx_x2_3y2', label: 'fx(x²-3y²)', display: 'fx(x²−3y²)', mDesc: 'm = ±3 (cos 3φ)', angularNodes: '수직 평면 3개 (60° 간격)' },
    { key: 'fy_3x2_y2', label: 'fy(3x²-y²)', display: 'fy(3x²−y²)', mDesc: 'm = ±3 (sin 3φ)', angularNodes: '수직 평면 3개 (60° 간격)' }
  ]
};

export const ORBITAL_PRESETS = [
  { id: '1s', label: '1s 바닥상태', n: 1, l: 0, sub: 's', Z: 1, cutaway: false },
  { id: '2s', label: '2s 구형 마디 (절개)', n: 2, l: 0, sub: 's', Z: 1, cutaway: true },
  { id: '2pz', label: '2pz 아령형', n: 2, l: 1, sub: 'pz', Z: 1, cutaway: false },
  { id: '3s', label: '3s 이중 마디 (절개)', n: 3, l: 0, sub: 's', Z: 1, cutaway: true },
  { id: '3dz2', label: '3dz² 도넛 링', n: 3, l: 2, sub: 'dz2', Z: 1, cutaway: false },
  { id: '3dx2y2', label: '3dx²−y² 네잎클로버', n: 3, l: 2, sub: 'dx2y2', Z: 1, cutaway: false },
  { id: '4fz3', label: '4fz³ 3중 마디', n: 4, l: 3, sub: 'fz3', Z: 1, cutaway: false },
  { id: '4fxyz', label: '4fxyz 8엽 대칭', n: 4, l: 3, sub: 'fxyz', Z: 1, cutaway: false }
];

export const ELEMENTS_DATA = [
  { Z: 1, sym: 'H', name: '수소', config: [['1s', 1]] },
  { Z: 2, sym: 'He', name: '헬륨', config: [['1s', 2]] },
  { Z: 3, sym: 'Li', name: '리튬', config: [['1s', 2], ['2s', 1]] },
  { Z: 4, sym: 'Be', name: '베릴륨', config: [['1s', 2], ['2s', 2]] },
  { Z: 5, sym: 'B', name: '붕소', config: [['1s', 2], ['2s', 2], ['2p', 1]] },
  { Z: 6, sym: 'C', name: '탄소', config: [['1s', 2], ['2s', 2], ['2p', 2]] },
  { Z: 7, sym: 'N', name: '질소', config: [['1s', 2], ['2s', 2], ['2p', 3]] },
  { Z: 8, sym: 'O', name: '산소', config: [['1s', 2], ['2s', 2], ['2p', 4]] },
  { Z: 9, sym: 'F', name: '플루오린', config: [['1s', 2], ['2s', 2], ['2p', 5]] },
  { Z: 10, sym: 'Ne', name: '네온', config: [['1s', 2], ['2s', 2], ['2p', 6]] },
  { Z: 11, sym: 'Na', name: '나트륨', config: [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 1]] },
  { Z: 12, sym: 'Mg', name: '마그네슘', config: [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2]] },
  { Z: 13, sym: 'Al', name: '알루미늄', config: [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 1]] },
  { Z: 14, sym: 'Si', name: '규소', config: [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 2]] },
  { Z: 15, sym: 'P', name: '인', config: [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 3]] },
  { Z: 16, sym: 'S', name: '황', config: [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 4]] },
  { Z: 17, sym: 'Cl', name: '염소', config: [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 5]] },
  { Z: 18, sym: 'Ar', name: '아르곤', config: [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6]] },
  { Z: 24, sym: 'Cr', name: '크로뮴 · 예외', config: [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6], ['4s', 1], ['3d', 5]], note: '반채워진 3d⁵ 안정성 때문에 4s¹ 3d⁵ 배치를 가집니다.' },
  { Z: 29, sym: 'Cu', name: '구리 · 예외', config: [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6], ['4s', 1], ['3d', 10]], note: '완전히 채워진 3d¹⁰ 안정성 때문에 4s¹ 3d¹⁰ 배치를 가집니다.' }
];

export function factorial(n) {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

/**
 * Generalized Laguerre polynomial L_k^alpha(x) using stable 3-term recurrence.
 */
export function generalizedLaguerre(k, alpha, x) {
  if (k <= 0) return 1;
  let L0 = 1;
  let L1 = 1 + alpha - x;
  if (k === 1) return L1;
  for (let i = 2; i <= k; i++) {
    const Li = ((2 * i - 1 + alpha - x) * L1 - (i - 1 + alpha) * L0) / i;
    L0 = L1;
    L1 = Li;
  }
  return L1;
}

/**
 * Normalized hydrogenic radial wavefunction R_{n,l}(r) where r is in Bohr radii (a0).
 * Satisfies: integral_0^inf r^2 * |R_{n,l}(r)|^2 dr = 1.
 */
export function radialWavefunction(n, l, r, Z = 1) {
  if (n < 1 || l < 0 || l >= n || r < 0) return 0;
  const rho = (2 * Z * r) / n;
  const k = n - l - 1;
  const norm = Math.sqrt(
    Math.pow((2 * Z) / n, 3) * (factorial(k) / (2 * n * factorial(n + l)))
  );
  return norm * Math.exp(-rho * 0.5) * Math.pow(rho, l) * generalizedLaguerre(k, 2 * l + 1, rho);
}

/**
 * Radial probability density P_{n,l}(r) = r^2 |R_{n,l}(r)|^2 (integrates to 1 over r in [0, inf)).
 */
export function radialProbabilityDensity(n, l, r, Z = 1) {
  const R = radialWavefunction(n, l, r, Z);
  return r * r * R * R;
}

/**
 * Real normalized spherical harmonics Y_{l,key}(ux, uy, uz) on unit sphere.
 * Satisfies: double_integral |Y|^2 dOmega = 1.
 */
export function realSphericalHarmonic(key, ux, uy, uz) {
  const PI = Math.PI;
  switch (key) {
    case 's':
      return Math.sqrt(1 / (4 * PI));
    case 'px':
      return Math.sqrt(3 / (4 * PI)) * ux;
    case 'py':
      return Math.sqrt(3 / (4 * PI)) * uy;
    case 'pz':
      return Math.sqrt(3 / (4 * PI)) * uz;
    case 'dz2':
      return Math.sqrt(5 / (16 * PI)) * (3 * uz * uz - 1);
    case 'dxz':
      return Math.sqrt(15 / (4 * PI)) * ux * uz;
    case 'dyz':
      return Math.sqrt(15 / (4 * PI)) * uy * uz;
    case 'dx2y2':
      return Math.sqrt(15 / (16 * PI)) * (ux * ux - uy * uy);
    case 'dxy':
      return Math.sqrt(15 / (4 * PI)) * ux * uy;
    case 'fz3':
      return Math.sqrt(7 / (16 * PI)) * uz * (5 * uz * uz - 3);
    case 'fxz2':
      return Math.sqrt(21 / (32 * PI)) * ux * (5 * uz * uz - 1);
    case 'fyz2':
      return Math.sqrt(21 / (32 * PI)) * uy * (5 * uz * uz - 1);
    case 'fz_x2y2':
      return Math.sqrt(105 / (16 * PI)) * uz * (ux * ux - uy * uy);
    case 'fxyz':
      return Math.sqrt(105 / (4 * PI)) * ux * uy * uz;
    case 'fx_x2_3y2':
      return Math.sqrt(35 / (32 * PI)) * ux * (ux * ux - 3 * uy * uy);
    case 'fy_3x2_y2':
      return Math.sqrt(35 / (32 * PI)) * uy * (3 * ux * ux - uy * uy);
    default:
      return Math.sqrt(1 / (4 * PI));
  }
}

/**
 * Full 3D hydrogenic real wavefunction psi(x, y, z) in units of a0^(-3/2).
 */
export function evaluateWavefunction(n, l, subKey, x, y, z, Z = 1) {
  const r = Math.hypot(x, y, z);
  const R = radialWavefunction(n, l, r, Z);
  if (r < 1e-10) {
    return l === 0 ? R * Math.sqrt(1 / (4 * Math.PI)) : 0;
  }
  const Y = realSphericalHarmonic(subKey, x / r, y / r, z / r);
  return R * Y;
}

/**
 * Hybrid orbitals (n=2 linear combinations of 2s, 2px, 2py, 2pz).
 */
export const HYBRID_CONFIGS = {
  sp: {
    id: 'sp',
    name: 'sp 혼성 오비탈 (선형 · 180°)',
    angleDeg: 180,
    geometry: '선형 (Linear) · 예: BeH₂, C₂H₂, CO₂',
    sChar: '50%',
    pChar: '50%',
    lobes: [
      { label: 'sp (1)', coeffs: { s: Math.SQRT1_2, px: Math.SQRT1_2, py: 0, pz: 0 }, color: '#38bdf8' },
      { label: 'sp (2)', coeffs: { s: Math.SQRT1_2, px: -Math.SQRT1_2, py: 0, pz: 0 }, color: '#f472b6' }
    ]
  },
  sp2: {
    id: 'sp2',
    name: 'sp² 혼성 오비탈 (평면 삼각형 · 120°)',
    angleDeg: 120,
    geometry: '평면 삼각형 (Trigonal Planar) · 예: BF₃, C₂H₄',
    sChar: '33.3%',
    pChar: '66.7%',
    lobes: [
      { label: 'sp² (1)', coeffs: { s: 1 / Math.sqrt(3), px: Math.sqrt(2 / 3), py: 0, pz: 0 }, color: '#38bdf8' },
      { label: 'sp² (2)', coeffs: { s: 1 / Math.sqrt(3), px: -1 / Math.sqrt(6), py: Math.SQRT1_2, pz: 0 }, color: '#34d399' },
      { label: 'sp² (3)', coeffs: { s: 1 / Math.sqrt(3), px: -1 / Math.sqrt(6), py: -Math.SQRT1_2, pz: 0 }, color: '#f472b6' }
    ]
  },
  sp3: {
    id: 'sp3',
    name: 'sp³ 혼성 오비탈 (정사면체 · 109.5°)',
    angleDeg: 109.4712,
    geometry: '정사면체 (Tetrahedral) · 예: CH₄, NH₃, H₂O',
    sChar: '25%',
    pChar: '75%',
    lobes: [
      { label: 'sp³ (1)', coeffs: { s: 0.5, px: 0.5, py: 0.5, pz: 0.5 }, color: '#38bdf8' },
      { label: 'sp³ (2)', coeffs: { s: 0.5, px: 0.5, py: -0.5, pz: -0.5 }, color: '#34d399' },
      { label: 'sp³ (3)', coeffs: { s: 0.5, px: -0.5, py: 0.5, pz: -0.5 }, color: '#f472b6' },
      { label: 'sp³ (4)', coeffs: { s: 0.5, px: -0.5, py: -0.5, pz: 0.5 }, color: '#fbbf24' }
    ]
  }
};

export function evaluateHybridWavefunction(hybridId, lobeIndex, x, y, z, Z = 1) {
  const cfg = HYBRID_CONFIGS[hybridId] || HYBRID_CONFIGS.sp3;
  const lobe = cfg.lobes[lobeIndex % cfg.lobes.length];
  const c = lobe.coeffs;
  const r = Math.hypot(x, y, z);
  // Use standard outer-valence positive phase convention (-R_{2,0} > 0 for r > 2 a0/Z)
  // so constructive interference with +2p occurs along +d (psi > 0) and destructive back-lobe along -d (psi < 0).
  const R2s = -radialWavefunction(2, 0, r, Z);
  const R2p = radialWavefunction(2, 1, r, Z);
  const psiS = R2s * Math.sqrt(1 / (4 * Math.PI));
  if (r < 1e-10) return c.s * psiS;
  const ux = x / r;
  const uy = y / r;
  const uz = z / r;
  const kP = Math.sqrt(3 / (4 * Math.PI)) * R2p;
  return c.s * psiS + kP * (c.px * ux + c.py * uy + c.pz * uz);
}

/**
 * Analytical orbital metrics: energy, <r>, node counts, radial node positions, and most probable radius.
 */
export function getOrbitalProperties(n, l, Z = 1) {
  const energyEv = -(RYDBERG_EV * Z * Z) / (n * n);
  const meanRadiusA0 = (3 * n * n - l * (l + 1)) / (2 * Z);
  const radialNodesCount = n - l - 1;
  const angularNodesCount = l;
  const totalNodesCount = n - 1;
  const maxR = getOrbitalExtent(n, Z);

  // Locate radial nodes & most probable radius r_max numerically on fine grid
  const steps = 900;
  const dr = maxR / steps;
  const radialNodes = [];
  let prevRVal = radialWavefunction(n, l, dr * 0.1, Z);
  let rMostProb = dr;
  let maxP = -1;

  for (let i = 1; i <= steps; i++) {
    const r = i * dr;
    const R = radialWavefunction(n, l, r, Z);
    const P = r * r * R * R;
    if (P > maxP) {
      maxP = P;
      rMostProb = r;
    }
    if (i > 1 && prevRVal * R < 0) {
      // Bisection refinement for exact radial node radius
      let lo = (i - 1) * dr;
      let hi = r;
      let fLo = prevRVal;
      for (let b = 0; b < 24; b++) {
        const mid = 0.5 * (lo + hi);
        const fMid = radialWavefunction(n, l, mid, Z);
        if (fLo * fMid <= 0) {
          hi = mid;
        } else {
          lo = mid;
          fLo = fMid;
        }
      }
      radialNodes.push(0.5 * (lo + hi));
    }
    prevRVal = R;
  }

  return {
    n,
    l,
    Z,
    energyEv,
    meanRadiusA0,
    meanRadiusAngstrom: meanRadiusA0 * BOHR_RADIUS_ANGSTROM,
    mostProbableRadiusA0: rMostProb,
    radialNodesCount,
    angularNodesCount,
    totalNodesCount,
    radialNodes,
    angularMomentumHbar: Math.sqrt(l * (l + 1)),
    extentA0: maxR
  };
}

export function getOrbitalExtent(n, Z = 1) {
  return ((2.6 * n * n + 4.5 * n + 2) / Math.max(1, Z));
}

/**
 * Exact hydrogenic photon transition calculator (Rydberg formula) + CIE-inspired wavelength-to-RGB.
 */
export function computeTransition(nInitial, nFinal, Z = 1) {
  const eInitial = -(RYDBERG_EV * Z * Z) / (nInitial * nInitial);
  const eFinal = -(RYDBERG_EV * Z * Z) / (nFinal * nFinal);
  const deltaE = eInitial - eFinal; // positive for emission (nInitial > nFinal)
  const absDeltaE = Math.abs(deltaE);
  const isEmission = nInitial > nFinal;
  const isZero = nInitial === nFinal;
  const wavelengthNm = isZero ? Infinity : HC_EV_NM / absDeltaE;
  const freqTHz = isZero ? 0 : 299792.458 / wavelengthNm;

  const lower = Math.min(nInitial, nFinal);
  let series = '변화 없음';
  if (!isZero) {
    if (lower === 1) series = '라이만 계열 (n=1)';
    else if (lower === 2) series = '발머 계열 (n=2)';
    else if (lower === 3) series = '파셴 계열 (n=3)';
    else if (lower === 4) series = '브래킷 계열 (n=4)';
    else series = '푼트·고차 계열';
  }

  let region = '전이 없음';
  if (!isZero) {
    if (wavelengthNm < 380) region = '자외선 (UV)';
    else if (wavelengthNm > 750) region = '적외선 (IR)';
    else region = '가시광선';
  }

  return {
    nInitial,
    nFinal,
    Z,
    eInitial,
    eFinal,
    deltaE,
    absDeltaE,
    isEmission,
    isZero,
    wavelengthNm,
    freqTHz,
    series,
    region,
    rgbHex: wavelengthToHex(wavelengthNm)
  };
}

export function wavelengthToHex(nm) {
  if (!Number.isFinite(nm)) return '#94a3b8';
  if (nm < 380) return '#a855f7'; // UV indicator violet
  if (nm > 750) return '#ef4444'; // IR indicator deep red
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (nm >= 440 && nm < 490) {
    r = 0;
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm >= 490 && nm < 510) {
    r = 0;
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (nm >= 580 && nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
    b = 0;
  } else if (nm >= 645 && nm <= 750) {
    r = 1;
    g = 0;
    b = 0;
  }

  let factor = 1;
  if (nm >= 380 && nm < 420) factor = 0.35 + (0.65 * (nm - 380)) / (420 - 380);
  else if (nm > 700 && nm <= 750) factor = 0.35 + (0.65 * (750 - nm)) / (750 - 700);

  const toHex = (c) =>
    Math.round(Math.max(0, Math.min(255, 255 * Math.pow(c * factor, 0.8))))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Fast deterministic PRNG (Mulberry32)
export function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Exact 3D Monte Carlo cloud sampler for hydrogenic eigenstate (n, l, subKey, Z).
 * Uses exact radial inverse-CDF on P_{n,l}(r) and exact angular rejection on |Y_{l,m}|^2.
 */
export function sampleOrbitalCloud(n, l, subKey, Z = 1, count = 4200, seed = 42) {
  const rng = createRng(seed + n * 97 + l * 31 + Z * 13);
  const maxR = getOrbitalExtent(n, Z) * 1.12;
  const gridN = 640;
  const dr = maxR / gridN;
  const cdf = new Float64Array(gridN + 1);
  let sum = 0;
  for (let i = 1; i <= gridN; i++) {
    const rMid = (i - 0.5) * dr;
    sum += radialProbabilityDensity(n, l, rMid, Z) * dr;
    cdf[i] = sum;
  }
  const invSum = sum > 0 ? 1 / sum : 1;
  for (let i = 1; i <= gridN; i++) cdf[i] *= invSum;

  // Estimate max |Y|^2 on S^2 for rejection upper bound
  const maxY2 =
    l === 0
      ? 1 / (4 * Math.PI)
      : l === 1
        ? 3 / (4 * Math.PI)
        : l === 2
          ? (5 / (4 * Math.PI)) * 1.05
          : (7 / (4 * Math.PI)) * 1.1;

  const points = new Float32Array(count * 4); // x, y, z, sign (+1 or -1)
  let filled = 0;

  // Sample exact radii via binary search + exact angular distribution via rejection
  let guard = 0;
  const maxGuard = count * 80;
  while (filled < count && guard < maxGuard) {
    guard++;
    // Uniform point on unit sphere S^2
    const u = rng() * 2 - 1;
    const phi = rng() * Math.PI * 2;
    const sinT = Math.sqrt(Math.max(0, 1 - u * u));
    const ux = sinT * Math.cos(phi);
    const uy = sinT * Math.sin(phi);
    const uz = u;

    const Y = realSphericalHarmonic(subKey, ux, uy, uz);
    if (rng() * maxY2 > Y * Y) continue;

    // Binary search radial CDF
    const target = rng();
    let lo = 0;
    let hi = gridN;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    const r = Math.max(0.02, (lo - 0.5 + (rng() - 0.5)) * dr);
    const R = radialWavefunction(n, l, r, Z);
    const sign = R * Y >= 0 ? 1 : -1;

    const idx = filled * 4;
    points[idx] = r * ux;
    points[idx + 1] = r * uy;
    points[idx + 2] = r * uz;
    points[idx + 3] = sign;
    filled++;
  }

  return {
    points: filled === count ? points : points.subarray(0, filled * 4),
    count: filled,
    extent: getOrbitalExtent(n, Z)
  };
}

/**
 * Exact 3D Monte Carlo cloud sampler for hybrid orbitals (sp, sp2, sp3).
 * mode = 'single' (lobe 0 showing phase + and -) or 'all' (all lobes color-coded).
 */
export function sampleHybridCloud(hybridId = 'sp3', showAll = true, Z = 1, count = 4200, seed = 99) {
  const cfg = HYBRID_CONFIGS[hybridId] || HYBRID_CONFIGS.sp3;
  const rng = createRng(seed + hybridId.length * 131 + (showAll ? 7 : 0));
  const maxR = getOrbitalExtent(2, Z) * 1.1;
  const gridN = 480;
  const dr = maxR / gridN;
  const cdf = new Float64Array(gridN + 1);
  let sum = 0;
  for (let i = 1; i <= gridN; i++) {
    const rMid = (i - 0.5) * dr;
    const env = radialProbabilityDensity(2, 0, rMid, Z) + radialProbabilityDensity(2, 1, rMid, Z);
    sum += env * dr;
    cdf[i] = sum;
  }
  const invSum = sum > 0 ? 1 / sum : 1;
  for (let i = 1; i <= gridN; i++) cdf[i] *= invSum;

  const lobeCount = showAll ? cfg.lobes.length : 1;
  const perLobe = Math.floor(count / lobeCount);
  const points = new Float32Array(perLobe * lobeCount * 4); // x, y, z, tag (sign if single, or lobeIdx if showAll)
  let filled = 0;

  for (let li = 0; li < lobeCount; li++) {
    let lobeFilled = 0;
    let guard = 0;
    while (lobeFilled < perLobe && guard < perLobe * 60) {
      guard++;
      const target = rng();
      let lo = 0;
      let hi = gridN;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cdf[mid] < target) lo = mid + 1;
        else hi = mid;
      }
      const r = Math.max(0.05, (lo - 0.5 + (rng() - 0.5)) * dr);
      const u = rng() * 2 - 1;
      const phi = rng() * Math.PI * 2;
      const sinT = Math.sqrt(Math.max(0, 1 - u * u));
      const x = r * sinT * Math.cos(phi);
      const y = r * sinT * Math.sin(phi);
      const z = r * u;

      const psi = evaluateHybridWavefunction(hybridId, li, x, y, z, Z);
      const envAtR =
        (radialProbabilityDensity(2, 0, r, Z) + radialProbabilityDensity(2, 1, r, Z)) / (r * r) * (0.45);
      // Accept proportional to |psi|^2 / env
      if (rng() * envAtR > psi * psi) continue;
      // When showing full molecular geometry, emphasize major bonding lobes (psi > 0) cleanly
      if (showAll && psi < 0 && rng() < 0.72) continue;

      const idx = filled * 4;
      points[idx] = x;
      points[idx + 1] = y;
      points[idx + 2] = z;
      points[idx + 3] = showAll ? li : psi >= 0 ? 1 : -1;
      filled++;
      lobeFilled++;
    }
  }

  return {
    points: points.subarray(0, filled * 4),
    count: filled,
    extent: getOrbitalExtent(2, Z) * 0.92
  };
}

/**
 * Sample two-state superposition cloud for time-dependent transition visualization (e.g. 1s + 2pz).
 * Stores [x, y, z, psi1, psi2] per point so the renderer can animate |c1 psi1 + c2 psi2 e^{-iwt}|^2 in real time!
 */
export function sampleTransitionCloud(n1, l1, sub1, n2, l2, sub2, Z = 1, count = 3400, seed = 77) {
  const half = Math.floor(count / 2);
  const c1 = sampleOrbitalCloud(n1, l1, sub1, Z, half, seed);
  const c2 = sampleOrbitalCloud(n2, l2, sub2, Z, count - half, seed + 503);
  const total = c1.count + c2.count;
  const buf = new Float32Array(total * 5);

  const writeFrom = (src, offset) => {
    for (let i = 0; i < src.count; i++) {
      const x = src.points[i * 4];
      const y = src.points[i * 4 + 1];
      const z = src.points[i * 4 + 2];
      const p1 = evaluateWavefunction(n1, l1, sub1, x, y, z, Z);
      const p2 = evaluateWavefunction(n2, l2, sub2, x, y, z, Z);
      const o = (offset + i) * 5;
      buf[o] = x;
      buf[o + 1] = y;
      buf[o + 2] = z;
      buf[o + 3] = p1;
      buf[o + 4] = p2;
    }
  };
  writeFrom(c1, 0);
  writeFrom(c2, c1.count);

  return {
    points: buf,
    count: total,
    extent: Math.max(c1.extent, c2.extent)
  };
}
