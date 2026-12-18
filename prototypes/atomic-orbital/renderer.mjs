import {
  BOHR_RADIUS_ANGSTROM,
  HYBRID_CONFIGS,
  radialWavefunction,
  radialProbabilityDensity,
  evaluateWavefunction,
  getOrbitalProperties,
  computeTransition
} from './physics.mjs';

export class AtomicOrbitalRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.spriteCache = new Map();
    this.sliceCacheKey = '';
    this.sliceMaxAbs = 1;
    this.sliceCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  }

  getPalette(theme) {
    if (theme === 'light') {
      return {
        bg: '#f4f7fc',
        bgInner: '#ffffff',
        grid: 'rgba(20, 32, 88, 0.08)',
        axisX: '#e11d48',
        axisY: '#059669',
        axisZ: '#2563eb',
        posHex: '#0284c7',
        negHex: '#db2777',
        hybridHex: ['#0284c7', '#059669', '#db2777', '#d97706'],
        nodeStroke: 'rgba(15, 23, 42, 0.36)',
        nucleus: '#f59e0b',
        text: '#0f172a',
        muted: '#475569',
        panelBg: 'rgba(255, 255, 255, 0.92)',
        panelBorder: 'rgba(20, 32, 88, 0.2)',
        useAdditive: false
      };
    }
    return {
      bg: '#060c1c',
      bgInner: '#0c1630',
      grid: 'rgba(96, 165, 223, 0.09)',
      axisX: '#fb7185',
      axisY: '#34d399',
      axisZ: '#60a5fa',
      posHex: '#38bdf8',
      negHex: '#f472b6',
      hybridHex: ['#38bdf8', '#34d399', '#f472b6', '#fbbf24'],
      nodeStroke: 'rgba(248, 250, 252, 0.34)',
      nucleus: '#fde047',
      text: '#f8fafc',
      muted: '#94a3b8',
      panelBg: 'rgba(10, 18, 38, 0.88)',
      panelBorder: 'rgba(96, 165, 223, 0.32)',
      useAdditive: true
    };
  }

  getSprite(hex, isLight) {
    const key = `${hex}_${isLight ? 'L' : 'D'}`;
    if (this.spriteCache.has(key)) return this.spriteCache.get(key);
    const size = 28;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const r = size / 2;
    const grad = g.createRadialGradient(r, r, 0.5, r, r, r);
    if (isLight) {
      grad.addColorStop(0, hex);
      grad.addColorStop(0.42, hex + 'cc');
      grad.addColorStop(0.75, hex + '33');
      grad.addColorStop(1, hex + '00');
    } else {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.24, hex + 'ee');
      grad.addColorStop(0.62, hex + '55');
      grad.addColorStop(1, hex + '00');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    this.spriteCache.set(key, c);
    return c;
  }

  resizeIfNeeded() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.max(320, Math.round(rect.width * dpr));
    const targetH = Math.max(280, Math.round(rect.height * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    return { w: this.canvas.width, h: this.canvas.height, dpr };
  }

  /**
   * Right-handed 3D projection: at yaw=0, pitch=0 -> +x right, +z up, +y into screen (det = +1).
   */
  projectPoint(x, y, z, yaw, pitch, scale, cx, cy) {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const x1 = x * cosY - y * sinY;
    const y1 = x * sinY + y * cosY;

    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const z2 = z * cosP + y1 * sinP;
    const outDepth = z * sinP - y1 * cosP; // +outDepth points toward viewer

    const fov = 56;
    const persp = fov / (fov - Math.max(-35, Math.min(35, outDepth * 0.45)));
    return {
      sx: cx + x1 * scale * persp,
      sy: cy - z2 * scale * persp,
      depth: outDepth,
      persp
    };
  }

  draw3DAxes(ctx, extent, yaw, pitch, scale, cx, cy, pal) {
    const axisLen = extent * 0.88;
    const origin = this.projectPoint(0, 0, 0, yaw, pitch, scale, cx, cy);
    const axes = [
      { vec: [axisLen, 0, 0], color: pal.axisX, label: 'x' },
      { vec: [0, axisLen, 0], color: pal.axisY, label: 'y' },
      { vec: [0, 0, axisLen], color: pal.axisZ, label: 'z' }
    ];
    ctx.save();
    for (const a of axes) {
      const neg = this.projectPoint(-a.vec[0] * 0.65, -a.vec[1] * 0.65, -a.vec[2] * 0.65, yaw, pitch, scale, cx, cy);
      const pos = this.projectPoint(a.vec[0], a.vec[1], a.vec[2], yaw, pitch, scale, cx, cy);
      ctx.strokeStyle = a.color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(neg.sx, neg.sy);
      ctx.lineTo(origin.sx, origin.sy);
      ctx.stroke();

      ctx.globalAlpha = 0.72;
      ctx.setLineDash([]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(origin.sx, origin.sy);
      ctx.lineTo(pos.sx, pos.sy);
      ctx.stroke();

      ctx.fillStyle = a.color;
      ctx.globalAlpha = 0.92;
      ctx.font = 'bold 12px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(a.label, pos.sx + (pos.sx - origin.sx) * 0.08, pos.sy + (pos.sy - origin.sy) * 0.08);
    }
    ctx.restore();
  }

  drawNodalGuides3D(ctx, props, subKey, yaw, pitch, scale, cx, cy, pal) {
    ctx.save();
    ctx.strokeStyle = pal.nodeStroke;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);

    // Radial node spheres (3 orthogonal great circles per radial node)
    for (const rNode of props.radialNodes) {
      const segs = 48;
      const planes = [
        (a) => [rNode * Math.cos(a), rNode * Math.sin(a), 0],
        (a) => [rNode * Math.cos(a), 0, rNode * Math.sin(a)],
        (a) => [0, rNode * Math.cos(a), rNode * Math.sin(a)]
      ];
      for (const fn of planes) {
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const [x, y, z] = fn(a);
          const p = this.projectPoint(x, y, z, yaw, pitch, scale, cx, cy);
          if (i === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
      }
    }

    const R = props.extentA0 * 0.62;
    const drawSquarePlane = (corners) => {
      ctx.beginPath();
      corners.forEach(([x, y, z], idx) => {
        const p = this.projectPoint(x, y, z, yaw, pitch, scale, cx, cy);
        if (idx === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.closePath();
      ctx.fillStyle = pal.nodeStroke;
      ctx.globalAlpha = 0.07;
      ctx.fill();
      ctx.globalAlpha = 0.48;
      ctx.stroke();
    };

    const drawNodalCones = (cosTheta) => {
      const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));
      for (const sgn of [1, -1]) {
        const zc = sgn * R * cosTheta;
        const rc = R * sinTheta;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const p = this.projectPoint(rc * Math.cos(a), rc * Math.sin(a), zc, yaw, pitch, scale, cx, cy);
          if (i === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
      }
    };

    const xyPlane = [[-R, -R, 0], [R, -R, 0], [R, R, 0], [-R, R, 0]];
    const yzPlane = [[0, -R, -R], [0, R, -R], [0, R, R], [0, -R, R]];
    const xzPlane = [[-R, 0, -R], [R, 0, -R], [R, 0, R], [-R, 0, R]];
    const diag1 = [[-R * 0.71, -R * 0.71, -R], [R * 0.71, R * 0.71, -R], [R * 0.71, R * 0.71, R], [-R * 0.71, -R * 0.71, R]];
    const diag2 = [[-R * 0.71, R * 0.71, -R], [R * 0.71, -R * 0.71, -R], [R * 0.71, -R * 0.71, R], [-R * 0.71, R * 0.71, R]];

    if (subKey === 'pz') drawSquarePlane(xyPlane);
    else if (subKey === 'px') drawSquarePlane(yzPlane);
    else if (subKey === 'py') drawSquarePlane(xzPlane);
    else if (subKey === 'dz2') drawNodalCones(Math.sqrt(1 / 3));
    else if (subKey === 'dxz') {
      drawSquarePlane(xyPlane);
      drawSquarePlane(yzPlane);
    } else if (subKey === 'dyz') {
      drawSquarePlane(xyPlane);
      drawSquarePlane(xzPlane);
    } else if (subKey === 'dxy') {
      drawSquarePlane(yzPlane);
      drawSquarePlane(xzPlane);
    } else if (subKey === 'dx2y2') {
      drawSquarePlane(diag1);
      drawSquarePlane(diag2);
    } else if (subKey === 'fz3') {
      drawSquarePlane(xyPlane);
      drawNodalCones(Math.sqrt(3 / 5));
    } else if (subKey === 'fxyz') {
      drawSquarePlane(xyPlane);
      drawSquarePlane(yzPlane);
      drawSquarePlane(xzPlane);
    } else if (subKey === 'fz_x2y2') {
      drawSquarePlane(xyPlane);
      drawSquarePlane(diag1);
      drawSquarePlane(diag2);
    } else if (subKey === 'fxz2') {
      drawSquarePlane(yzPlane);
      drawNodalCones(Math.sqrt(1 / 5));
    } else if (subKey === 'fyz2') {
      drawSquarePlane(xzPlane);
      drawNodalCones(Math.sqrt(1 / 5));
    }

    ctx.restore();
  }

  render3DCloud(ctx, cssW, cssH, state, props, cloud, pal, theme, centerXRatio = 0.5) {
    const isLight = theme === 'light';
    const cx = cssW * centerXRatio;
    const cy = cssH * 0.51;
    const extent = cloud.extent || props.extentA0;
    const scale = (Math.min(cssW * (centerXRatio === 0.5 ? 0.92 : 0.44), cssH * 0.88) / (2.05 * extent)) * state.zoom;

    const bgGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(cssW, cssH) * 0.55);
    bgGrad.addColorStop(0, pal.bgInner);
    bgGrad.addColorStop(1, pal.bg);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    if (state.showAxes) {
      this.draw3DAxes(ctx, extent, state.yaw, state.pitch, scale, cx, cy, pal);
    }
    if (state.showNodes && (state.mode === 'orbital3d' || state.mode === 'aufbau')) {
      this.drawNodalGuides3D(ctx, props, state.sub, state.yaw, state.pitch, scale, cx, cy, pal);
    }

    const posSprite = this.getSprite(pal.posHex, isLight);
    const negSprite = this.getSprite(pal.negHex, isLight);
    const hybSprites = pal.hybridHex.map((hex) => this.getSprite(hex, isLight));

    const pts = cloud.points;
    const count = cloud.count;
    const isHybridAll = state.mode === 'hybrid' && state.hybridShowAll;
    const cutaway = state.cutaway && state.mode !== 'hybrid';

    const drawList = [];
    for (let i = 0; i < count; i++) {
      const x = pts[i * 4];
      const y = pts[i * 4 + 1];
      const z = pts[i * 4 + 2];
      const tag = pts[i * 4 + 3];

      if (cutaway && x > 0 && y < 0) continue;

      const proj = this.projectPoint(x, y, z, state.yaw, state.pitch, scale, cx, cy);
      drawList.push(proj.sx, proj.sy, proj.depth, proj.persp, tag);
    }

    ctx.save();
    if (pal.useAdditive) {
      ctx.globalCompositeOperation = 'lighter';
    }
    const baseSize = Math.max(4.5, Math.min(11, 8.2 * Math.sqrt(state.zoom)));
    const depthSpan = Math.max(1, extent);

    for (let i = 0; i < drawList.length; i += 5) {
      const sx = drawList[i];
      const sy = drawList[i + 1];
      const depth = drawList[i + 2];
      const persp = drawList[i + 3];
      const tag = drawList[i + 4];

      const depthFactor = Math.max(0.28, Math.min(1.0, 0.62 + (depth / depthSpan) * 0.42));
      const sz = baseSize * persp * (0.75 + 0.3 * depthFactor);
      ctx.globalAlpha = (isLight ? 0.42 : 0.44) * depthFactor;

      let sprite;
      if (isHybridAll) {
        sprite = hybSprites[Math.abs(Math.round(tag)) % hybSprites.length];
      } else {
        sprite = tag >= 0 ? posSprite : negSprite;
      }
      ctx.drawImage(sprite, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
    }
    ctx.restore();

    // Nucleus core dot at origin
    const nuc = this.projectPoint(0, 0, 0, state.yaw, state.pitch, scale, cx, cy);
    ctx.save();
    ctx.fillStyle = pal.nucleus;
    ctx.shadowBlur = 12;
    ctx.shadowColor = pal.nucleus;
    ctx.beginPath();
    ctx.arc(nuc.sx, nuc.sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (!state.hideHud) {
      this.drawOverlayHud(ctx, cssW, cssH, state, extent, scale, pal);
    }
  }

  drawOverlayHud(ctx, cssW, cssH, state, extent, scale, pal) {
    ctx.save();
    const items =
      state.mode === 'hybrid' && state.hybridShowAll
        ? (HYBRID_CONFIGS[state.hybridId] || HYBRID_CONFIGS.sp3).lobes.map((lb, idx) => ({
            color: pal.hybridHex[idx % pal.hybridHex.length],
            label: lb.label
          }))
        : [
            { color: pal.posHex, label: '위상 +ψ' },
            { color: pal.negHex, label: '위상 −ψ' },
            { color: pal.nucleus, label: `핵 (+${state.Z}e)` }
          ];

    ctx.font = 'bold 11px "Gmarket Sans", sans-serif';
    const lx = 14;
    const ly = 14;
    const pillH = 26;
    let totalW = 14;
    for (const it of items) totalW += ctx.measureText(it.label).width + 24;
    ctx.fillStyle = pal.panelBg;
    ctx.strokeStyle = pal.panelBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx, ly, Math.min(cssW - 28, totalW), pillH, 6);
    ctx.fill();
    ctx.stroke();

    let curX = lx + 12;
    for (const it of items) {
      if (curX > cssW - 44) break;
      ctx.fillStyle = it.color;
      ctx.beginPath();
      ctx.arc(curX, ly + pillH / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.label, curX + 9, ly + pillH / 2 + 0.5);
      curX += ctx.measureText(it.label).width + 24;
    }

    const barUnits = extent > 24 ? 10 : extent > 12 ? 5 : 2;
    const barPx = barUnits * scale;
    const bx = 16;
    const by = cssH - 18;
    ctx.strokeStyle = pal.muted;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + barPx, by);
    ctx.moveTo(bx, by - 4);
    ctx.lineTo(bx, by + 4);
    ctx.moveTo(bx + barPx, by - 4);
    ctx.lineTo(bx + barPx, by + 4);
    ctx.stroke();
    ctx.fillStyle = pal.muted;
    ctx.font = '11px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${barUnits} a₀ (${(barUnits * BOHR_RADIUS_ANGSTROM).toFixed(2)} Å)`, bx + barPx + 8, by);

    if (state.cutaway && (state.mode === 'orbital3d' || state.mode === 'aufbau')) {
      ctx.fillStyle = pal.posHex;
      ctx.font = 'bold 11px "Gmarket Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(cssW < 420 ? '단면 절개 활성' : '단면 절개 활성 (전면 1/4 제거)', cssW - 14, cssH - 18);
    }
    ctx.restore();
  }

  renderSlice2D(ctx, cssW, cssH, state, props, pal, theme) {
    const isLight = theme === 'light';
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    const extent = props.extentA0 / state.zoom;
    const size = Math.min(cssW - 36, cssH - 36);
    const ox = (cssW - size) / 2;
    const oy = (cssH - size) / 2;

    const cacheKey = `${state.n}_${state.l}_${state.sub}_${state.Z}_${state.slicePlane}_${extent.toFixed(2)}_${theme}`;
    const res = 220;
    if (this.sliceCacheKey !== cacheKey && this.sliceCanvas) {
      this.sliceCacheKey = cacheKey;
      this.sliceCanvas.width = res;
      this.sliceCanvas.height = res;
      const sctx = this.sliceCanvas.getContext('2d');
      const imgData = sctx.createImageData(res, res);
      const vals = new Float32Array(res * res);
      let maxAbs = 0;

      for (let py = 0; py < res; py++) {
        const v = (1 - (py / (res - 1)) * 2) * extent;
        for (let px = 0; px < res; px++) {
          const u = ((px / (res - 1)) * 2 - 1) * extent;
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
          vals[py * res + px] = psi;
          if (Math.abs(psi) > maxAbs) maxAbs = Math.abs(psi);
        }
      }

      this.sliceMaxAbs = maxAbs;
      const safeMax = maxAbs > 1e-10 ? maxAbs : 1;
      const d = imgData.data;
      for (let i = 0; i < vals.length; i++) {
        const norm = vals[i] / safeMax;
        const mag = maxAbs > 1e-10 ? Math.pow(Math.min(1, Math.abs(norm)), 0.56) : 0;
        const o = i * 4;
        if (isLight) {
          if (norm >= 0) {
            d[o] = Math.round(244 - mag * 238);
            d[o + 1] = Math.round(247 - mag * 115);
            d[o + 2] = Math.round(252 - mag * 48);
          } else {
            d[o] = Math.round(244 - mag * 22);
            d[o + 1] = Math.round(247 - mag * 204);
            d[o + 2] = Math.round(252 - mag * 130);
          }
          d[o + 3] = 255;
        } else {
          if (norm >= 0) {
            d[o] = Math.round(6 + mag * 74);
            d[o + 1] = Math.round(12 + mag * 198);
            d[o + 2] = Math.round(28 + mag * 226);
          } else {
            d[o] = Math.round(6 + mag * 240);
            d[o + 1] = Math.round(12 + mag * 104);
            d[o + 2] = Math.round(28 + mag * 158);
          }
          d[o + 3] = 255;
        }
      }
      sctx.putImageData(imgData, 0, 0);
    }

    if (this.sliceCanvas) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(ox, oy, size, size, 8);
      ctx.clip();
      ctx.drawImage(this.sliceCanvas, ox, oy, size, size);

      const cx = ox + size / 2;
      const cy = oy + size / 2;
      const pxPerA0 = size / (2 * extent);

      ctx.strokeStyle = pal.nodeStroke;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(ox, cy);
      ctx.lineTo(ox + size, cy);
      ctx.moveTo(cx, oy);
      ctx.lineTo(cx, oy + size);
      ctx.stroke();

      if (state.showNodes) {
        ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.65)' : 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = 1.4;
        for (const rNode of props.radialNodes) {
          const rr = rNode * pxPerA0;
          if (rr < size * 0.7) {
            ctx.beginPath();
            ctx.arc(cx, cy, rr, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        // Angular nodal lines on 2D slices
        if (state.sub === 'dz2' && state.slicePlane !== 'xy') {
          const slope = Math.sqrt(1 / 2);
          ctx.beginPath();
          ctx.moveTo(ox, cy - (size / 2) * slope);
          ctx.lineTo(ox + size, cy + (size / 2) * slope);
          ctx.moveTo(ox, cy + (size / 2) * slope);
          ctx.lineTo(ox + size, cy - (size / 2) * slope);
          ctx.stroke();
        } else if (state.sub === 'dx2y2' && state.slicePlane === 'xy') {
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(ox + size, oy + size);
          ctx.moveTo(ox + size, oy);
          ctx.lineTo(ox, oy + size);
          ctx.stroke();
        } else if (state.sub === 'fz3' && state.slicePlane !== 'xy') {
          const slope = Math.sqrt(3 / 2); // cos^2(theta)=3/5 -> z/x = sqrt(3/2)
          const halfX = (size / 2) / slope;
          ctx.beginPath();
          ctx.moveTo(cx - halfX, oy);
          ctx.lineTo(cx + halfX, oy + size);
          ctx.moveTo(cx + halfX, oy);
          ctx.lineTo(cx - halfX, oy + size);
          ctx.stroke();
        }
      }

      if (this.sliceMaxAbs <= 1e-10) {
        ctx.setLineDash([]);
        const bw = Math.min(size - 24, 300);
        const bh = 54;
        ctx.fillStyle = pal.panelBg;
        ctx.strokeStyle = pal.panelBorder;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.text;
        ctx.font = 'bold 12px "Gmarket Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('선택한 단면은 각 마디 평면 (ψ ≡ 0)입니다', cx, cy - 9);
        ctx.fillStyle = pal.muted;
        ctx.font = '11px "Gmarket Sans", sans-serif';
        ctx.fillText('다른 절단 평면(xz / xy / yz)을 선택해 보세요', cx, cy + 11);
      }

      if (state.sliceProbe && state.sliceProbe.inside) {
        const px = cx + state.sliceProbe.u * pxPerA0;
        const py = cy - state.sliceProbe.v * pxPerA0;
        ctx.setLineDash([]);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();

      ctx.strokeStyle = pal.panelBorder;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(ox, oy, size, size, 8);
      ctx.stroke();

      const hAxis = state.slicePlane === 'yz' ? 'y' : 'x';
      const vAxis = state.slicePlane === 'xy' ? 'y' : 'z';
      ctx.fillStyle = pal.text;
      ctx.font = 'bold 12px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`+${hAxis} (${extent.toFixed(1)} a₀)`, ox + size - 8, oy + size / 2 - 8);
      ctx.textAlign = 'left';
      ctx.fillText(`+${vAxis}`, ox + size / 2 + 8, oy + 16);

      if (state.sliceProbe && state.sliceProbe.inside) {
        const pr = state.sliceProbe;
        const txt = `r=${pr.r.toFixed(2)}a₀ | ψ=${pr.psi >= 0 ? '+' : ''}${pr.psi.toExponential(2)} | |ψ|²=${(pr.psi * pr.psi).toExponential(2)}`;
        ctx.font = '11px ui-monospace, Consolas, monospace';
        const pillW = Math.min(cssW - 28, ctx.measureText(txt).width + 20);
        ctx.fillStyle = pal.panelBg;
        ctx.strokeStyle = pal.panelBorder;
        ctx.beginPath();
        ctx.roundRect(14, cssH - 34, pillW, 24, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, 24, cssH - 22);
      }
    }
  }

  renderSpectrumStage(ctx, cssW, cssH, state, transitionCloud, pal, theme) {
    const isLight = theme === 'light';
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    const tr = computeTransition(state.nInit, state.nFinal, state.Z);
    const stacked = cssW < 560;

    // Region rects for Left/Top (3D quantum superposition) & Right/Bottom (Energy levels + Spectrum bar)
    const cloudRect = stacked
      ? { x: 0, y: 0, w: cssW, h: cssH * 0.42 }
      : { x: 0, y: 0, w: cssW * 0.46, h: cssH };
    const diagRect = stacked
      ? { x: 0, y: cssH * 0.43, w: cssW, h: cssH * 0.57 }
      : { x: cssW * 0.46, y: 0, w: cssW * 0.54, h: cssH };

    // 1) 3D Quantum Superposition Cloud
    const cx = cloudRect.x + cloudRect.w * (stacked ? 0.38 : 0.5);
    const cy = cloudRect.y + cloudRect.h * 0.48;
    const extent = transitionCloud.extent || 18;
    const scale =
      (Math.min(cloudRect.w * (stacked ? 0.72 : 0.86), cloudRect.h * 0.8) / (2.05 * extent)) * state.zoom;

    const posSprite = this.getSprite(pal.posHex, isLight);
    const negSprite = this.getSprite(pal.negHex, isLight);
    // Freeze phase at 1 when n_i === n_f (stationary state: zero oscillation)
    const phase = tr.isZero ? 1 : Math.cos(state.animTime * 4.5);
    const buf = transitionCloud.points;
    const nPts = transitionCloud.count;

    ctx.save();
    ctx.beginPath();
    ctx.rect(cloudRect.x, cloudRect.y, cloudRect.w, cloudRect.h);
    ctx.clip();
    if (pal.useAdditive) ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < nPts; i++) {
      const o = i * 5;
      const x = buf[o];
      const y = buf[o + 1];
      const z = buf[o + 2];
      const p1 = buf[o + 3];
      const p2 = buf[o + 4];
      const dens = 0.5 * (p1 * p1 + p2 * p2) + p1 * p2 * phase;
      const baseD = 0.5 * (p1 * p1 + p2 * p2) + 1e-12;
      const weight = tr.isZero ? 1 : Math.max(0.05, Math.min(1.6, dens / baseD));
      const proj = this.projectPoint(x, y, z, state.yaw, state.pitch, scale, cx, cy);
      const sz = (stacked ? 4.8 : 6.2) * proj.persp * Math.sqrt(weight);
      ctx.globalAlpha = Math.min(0.85, (isLight ? 0.36 : 0.42) * weight);
      const sign = p1 + p2 * phase >= 0;
      ctx.drawImage(sign ? posSprite : negSprite, proj.sx - sz / 2, proj.sy - sz / 2, sz, sz);
    }
    ctx.restore();

    // Animated emitted/absorbed photon wave packet
    if (!tr.isZero) {
      const cycle = (state.animTime * 0.75) % 1;
      const startX = tr.isEmission ? cx + 26 : cloudRect.x + cloudRect.w - 22;
      const endX = tr.isEmission ? cloudRect.x + cloudRect.w - 22 : cx + 26;
      const px = startX + (endX - startX) * cycle;
      const py = cy - (stacked ? 12 : 38);
      ctx.save();
      ctx.strokeStyle = tr.rgbHex;
      ctx.lineWidth = 2.4;
      ctx.shadowBlur = 10;
      ctx.shadowColor = tr.rgbHex;
      ctx.beginPath();
      const waveLen = Math.max(7, Math.min(18, tr.wavelengthNm / 40));
      for (let dx = -22; dx <= 22; dx += 2) {
        const env = Math.exp(-(dx * dx) / 220);
        const yOff = Math.sin((dx / waveLen) * Math.PI * 2 - state.animTime * 14) * 8 * env;
        if (dx === -22) ctx.moveTo(px + dx, py + yOff);
        else ctx.lineTo(px + dx, py + yOff);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = tr.rgbHex;
      ctx.font = `bold ${stacked ? 10 : 11}px ui-monospace, Consolas, monospace`;
      ctx.textAlign = 'center';
      const labelX = Math.max(66, Math.min(cloudRect.w - 66, (startX + endX) / 2));
      ctx.fillText(
        `${tr.isEmission ? '방출' : '흡수'} ${tr.wavelengthNm.toFixed(1)} nm`,
        labelX,
        py - 14
      );
      ctx.restore();
    }

    ctx.fillStyle = pal.muted;
    ctx.font = `bold ${stacked ? 10 : 11}px "Gmarket Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      tr.isZero ? '정상 상태 (전이 없음)' : stacked ? '전이 중 양자 중첩 진동' : '전이 중 양자 중첩 진동 |ψ₁ + ψ₂e⁻ⁱωᵗ|²',
      cloudRect.x + cloudRect.w * 0.5,
      cloudRect.y + cloudRect.h - 10
    );

    // Divider line
    ctx.strokeStyle = pal.panelBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (stacked) {
      ctx.moveTo(14, diagRect.y);
      ctx.lineTo(cssW - 14, diagRect.y);
    } else {
      ctx.moveTo(diagRect.x, 16);
      ctx.lineTo(diagRect.x, cssH - 16);
    }
    ctx.stroke();

    // 2) Bohr Energy Levels (n = 1..6) with monotonic, non-crushed visual spacing
    const padL = diagRect.x + (stacked ? 40 : 48);
    const padR = diagRect.x + diagRect.w - (stacked ? 14 : 22);
    const topY = diagRect.y + (stacked ? 18 : 28);
    const botY = diagRect.y + diagRect.h - (stacked ? 60 : 78);
    const e1 = -13.6057 * state.Z * state.Z;

    // Monotonic blend: preserves large n=1->2 jump while keeping n=3,4,5,6 clearly legible!
    const energyToY = (n) => {
      const eFrac = 1 - 1 / (n * n);
      const linFrac = (n - 1) / 5;
      const blended = 0.42 * eFrac + 0.58 * linFrac;
      return botY - blended * (botY - topY);
    };

    ctx.save();
    for (let lv = 1; lv <= 6; lv++) {
      const yy = energyToY(lv);
      const isActive = lv === state.nInit || lv === state.nFinal;
      ctx.strokeStyle = isActive ? pal.posHex : pal.muted;
      ctx.globalAlpha = isActive ? 1 : 0.45;
      ctx.lineWidth = isActive ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(padL, yy);
      ctx.lineTo(padR, yy);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = isActive ? pal.text : pal.muted;
      ctx.font = `${isActive ? 'bold ' : ''}${stacked ? 10 : 11}px ui-monospace, Consolas, monospace`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`n=${lv}`, padL - 7, yy);

      ctx.textAlign = 'right';
      ctx.fillText(`${(e1 / (lv * lv)).toFixed(2)} eV`, padR, yy - 8);
    }

    // Transition arrow & readout pill
    if (!tr.isZero) {
      const yStart = energyToY(state.nInit);
      const yEnd = energyToY(state.nFinal);
      const ax = padL + (padR - padL) * 0.34;
      ctx.strokeStyle = tr.rgbHex;
      ctx.fillStyle = tr.rgbHex;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(ax, yStart);
      ctx.lineTo(ax, yEnd);
      ctx.stroke();

      const dir = Math.sign(yEnd - yStart);
      ctx.beginPath();
      ctx.moveTo(ax, yEnd);
      ctx.lineTo(ax - 5.5, yEnd - dir * 9);
      ctx.lineTo(ax + 5.5, yEnd - dir * 9);
      ctx.closePath();
      ctx.fill();

      const midY = (yStart + yEnd) / 2;
      const pillTxt = `ΔE=${tr.absDeltaE.toFixed(2)}eV · ${tr.wavelengthNm.toFixed(1)}nm`;
      ctx.font = `bold ${stacked ? 10 : 11}px ui-monospace, Consolas, monospace`;
      const tw = ctx.measureText(pillTxt).width + 14;
      const tx = Math.min(padR - tw - 4, ax + 10);
      ctx.fillStyle = pal.panelBg;
      ctx.strokeStyle = tr.rgbHex;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(tx, midY - 12, tw, 24, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = tr.rgbHex;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillTxt, tx + 7, midY);
    }

    // 3) Visible Line Spectrum Bar (380 - 750 nm)
    const barX = padL;
    const barW = padR - padL;
    const barY = diagRect.y + diagRect.h - (stacked ? 42 : 50);
    const barH = stacked ? 20 : 24;
    ctx.fillStyle = '#050814';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = pal.panelBorder;
    ctx.strokeRect(barX, barY, barW, barH);

    for (let nf = 1; nf <= 4; nf++) {
      for (let ni = nf + 1; ni <= 7; ni++) {
        const line = computeTransition(ni, nf, state.Z);
        if (line.wavelengthNm >= 380 && line.wavelengthNm <= 750) {
          const lx = barX + ((line.wavelengthNm - 380) / (750 - 380)) * barW;
          const isCurrent =
            Math.min(state.nInit, state.nFinal) === nf && Math.max(state.nInit, state.nFinal) === ni;
          ctx.strokeStyle = line.rgbHex;
          ctx.lineWidth = isCurrent ? 3.5 : 1.6;
          ctx.globalAlpha = isCurrent ? 1 : 0.72;
          ctx.beginPath();
          ctx.moveTo(lx, barY + 1);
          ctx.lineTo(lx, barY + barH - 1);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.muted;
    ctx.font = `${stacked ? 9.5 : 10}px ui-monospace, Consolas, monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(stacked ? '380nm' : '380 nm (보라)', barX, barY + barH + 5);
    ctx.textAlign = 'center';
    ctx.fillText(stacked ? '가시광선 선스펙트럼' : '가시광선 선스펙트럼 (380–750 nm)', barX + barW / 2, barY + barH + 5);
    ctx.textAlign = 'right';
    ctx.fillText(stacked ? '750nm' : '750 nm (빨강)', barX + barW, barY + barH + 5);
    ctx.restore();
  }

  render(state, props, cloud, transitionCloud, theme = 'dark') {
    const { w, h, dpr } = this.resizeIfNeeded();
    const ctx = this.ctx;
    const pal = this.getPalette(theme);

    ctx.save();
    ctx.scale(dpr, dpr);
    const cssW = w / dpr;
    const cssH = h / dpr;

    if (state.mode === 'slice2d') {
      this.renderSlice2D(ctx, cssW, cssH, state, props, pal, theme);
    } else if (state.mode === 'spectrum') {
      this.renderSpectrumStage(ctx, cssW, cssH, state, transitionCloud, pal, theme);
    } else {
      this.render3DCloud(ctx, cssW, cssH, state, props, cloud, pal, theme);
    }

    ctx.restore();
  }
}

/**
 * Mode-aware Radial Distribution Plot:
 * - orbital3d / slice2d / aufbau: P_{n,l}(r) + R_{n,l}(r) + radial nodes + <r>
 * - hybrid: 2s vs 2p radial probability comparison (n=2)
 * - spectrum: initial nInit vs final nFinal shell radial probability comparison
 */
export function renderRadialPlot(canvas, state, props, theme = 'dark') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(260, Math.round(rect.width * dpr));
  const h = Math.max(150, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const isLight = theme === 'light';
  const bg = isLight ? '#f8fafc' : '#081022';
  const grid = isLight ? 'rgba(20, 32, 88, 0.09)' : 'rgba(96, 165, 223, 0.12)';
  const pColor = isLight ? '#0284c7' : '#38bdf8';
  const rColor = isLight ? '#db2777' : '#f472b6';
  const meanColor = isLight ? '#059669' : '#34d399';
  const text = isLight ? '#0f172a' : '#e2e8f0';
  const muted = isLight ? '#64748b' : '#94a3b8';

  ctx.save();
  ctx.scale(dpr, dpr);
  const cssW = w / dpr;
  const cssH = h / dpr;
  const narrow = cssW < 450;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cssW, cssH);

  const padL = narrow ? 32 : 42;
  const padR = 14;
  const padT = 24;
  const padB = 24;
  const pw = cssW - padL - padR;
  const ph = cssH - padT - padB;
  const samples = 220;

  ctx.strokeStyle = grid;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const yy = padT + (ph * i) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, yy);
    ctx.lineTo(padL + pw, yy);
    ctx.stroke();
  }

  if (state.mode === 'spectrum' || state.mode === 'hybrid') {
    const isSpec = state.mode === 'spectrum';
    const n1 = isSpec ? state.nInit : 2;
    const l1 = 0;
    const n2 = isSpec ? state.nFinal : 2;
    const l2 = isSpec ? Math.min(1, n2 - 1) : 1;
    const maxR = Math.max(getOrbitalProperties(n1, l1, state.Z).extentA0, getOrbitalProperties(n2, l2, state.Z).extentA0);

    const a1 = new Float64Array(samples + 1);
    const a2 = new Float64Array(samples + 1);
    let maxP = 1e-9;
    for (let i = 0; i <= samples; i++) {
      const r = (i / samples) * maxR;
      a1[i] = radialProbabilityDensity(n1, l1, r, state.Z);
      a2[i] = radialProbabilityDensity(n2, l2, r, state.Z);
      if (a1[i] > maxP) maxP = a1[i];
      if (a2[i] > maxP) maxP = a2[i];
    }

    const baseY = padT + ph;
    const drawCurve = (arr, color, dashed, fillAlpha) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(padL, baseY);
      for (let i = 0; i <= samples; i++) {
        ctx.lineTo(padL + (i / samples) * pw, baseY - (arr[i] / maxP) * (ph * 0.88));
      }
      ctx.lineTo(padL + pw, baseY);
      ctx.closePath();
      ctx.fillStyle = fillAlpha;
      ctx.fill();

      if (dashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const px = padL + (i / samples) * pw;
        const py = baseY - (arr[i] / maxP) * (ph * 0.88);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.restore();
    };

    drawCurve(a1, pColor, false, isLight ? 'rgba(2, 132, 199, 0.14)' : 'rgba(56, 189, 248, 0.16)');
    drawCurve(a2, rColor, true, isLight ? 'rgba(219, 39, 119, 0.1)' : 'rgba(244, 114, 182, 0.12)');

    ctx.fillStyle = muted;
    ctx.font = '10px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('0', padL, cssH - 7);
    ctx.textAlign = 'center';
    ctx.fillText(`${(maxR * 0.5).toFixed(1)} a₀`, padL + pw * 0.5, cssH - 7);
    ctx.textAlign = 'right';
    ctx.fillText(`${maxR.toFixed(1)} a₀`, padL + pw, cssH - 7);

    ctx.fillStyle = text;
    ctx.font = `bold ${narrow ? 10 : 10.5}px "Gmarket Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(
      isSpec ? `실선: 초기 n=${n1} 분포   점선: 나중 n=${n2} 분포` : '실선: 2s 방사 확률 분포   점선: 2p 방사 확률 분포',
      padL + 2,
      14
    );
    ctx.restore();
    return;
  }

  // Standard P(r) + signed R(r) plot for orbital3d / slice2d / aufbau
  const maxR = props.extentA0;
  const pArr = new Float64Array(samples + 1);
  const rArr = new Float64Array(samples + 1);
  let pMax = 1e-9;
  let rPosMax = 1e-9;
  let rNegMin = 0;

  for (let i = 0; i <= samples; i++) {
    const r = (i / samples) * maxR;
    const R = radialWavefunction(state.n, state.l, r, state.Z);
    const P = radialProbabilityDensity(state.n, state.l, r, state.Z);
    pArr[i] = P;
    rArr[i] = R;
    if (P > pMax) pMax = P;
    if (R > rPosMax) rPosMax = R;
    if (R < rNegMin) rNegMin = R;
  }

  // Dynamically reserve exact room below zeroY so negative dips of R(r) (e.g. 4d) never clip!
  const negRatio = Math.abs(rNegMin) / Math.max(rPosMax, Math.abs(rNegMin));
  const belowFrac = rNegMin < -1e-6 ? Math.min(0.32, Math.max(0.18, negRatio * 0.45)) : 0.04;
  const zeroY = padT + ph * (1 - belowFrac);
  const aboveH = zeroY - padT - 4;
  const belowH = padT + ph - zeroY - 2;
  const rScale = Math.min(
    (aboveH * 0.72) / Math.max(1e-9, rPosMax),
    rNegMin < -1e-6 ? (belowH * 0.92) / Math.abs(rNegMin) : Infinity
  );

  ctx.strokeStyle = muted;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.moveTo(padL, zeroY);
  ctx.lineTo(padL + pw, zeroY);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Filled P(r)
  ctx.beginPath();
  ctx.moveTo(padL, zeroY);
  for (let i = 0; i <= samples; i++) {
    ctx.lineTo(padL + (i / samples) * pw, zeroY - (pArr[i] / pMax) * (aboveH * 0.92));
  }
  ctx.lineTo(padL + pw, zeroY);
  ctx.closePath();
  ctx.fillStyle = isLight ? 'rgba(2, 132, 199, 0.16)' : 'rgba(56, 189, 248, 0.18)';
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const px = padL + (i / samples) * pw;
    const py = zeroY - (pArr[i] / pMax) * (aboveH * 0.92);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = pColor;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Dashed R(r)
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const px = padL + (i / samples) * pw;
    const py = zeroY - rArr[i] * rScale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = rColor;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // Expectation radius <r> dashed line + non-overlapping top-right readout
  const meanX = padL + (props.meanRadiusA0 / maxR) * pw;
  if (meanX >= padL && meanX <= padL + pw) {
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = meanColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(meanX, padT);
    ctx.lineTo(meanX, zeroY);
    ctx.stroke();
    ctx.restore();
  }

  for (const rn of props.radialNodes) {
    const nx = padL + (rn / maxR) * pw;
    if (nx > padL && nx < padL + pw) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(nx, zeroY, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = muted;
  ctx.font = '10px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('0', padL, cssH - 7);
  ctx.textAlign = 'center';
  ctx.fillText(`${(maxR * 0.5).toFixed(1)} a₀`, padL + pw * 0.5, cssH - 7);
  ctx.textAlign = 'right';
  ctx.fillText(`${maxR.toFixed(1)} a₀`, padL + pw, cssH - 7);

  // Header legend (responsive compact wording on mobile) + right-aligned <r>
  ctx.fillStyle = text;
  ctx.font = `bold ${narrow ? 9.5 : 10.5}px "Gmarket Sans", sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText(
    narrow ? '실선 P(r) · 점선 R(r) · ● 마디' : '실선: 방사 확률 P(r)=r²|R|²  점선: R(r)  ●: 방사 마디',
    padL + 2,
    14
  );
  ctx.fillStyle = meanColor;
  ctx.font = `bold ${narrow ? 9.5 : 10.5}px ui-monospace, Consolas, monospace`;
  ctx.textAlign = 'right';
  ctx.fillText(`⟨r⟩=${props.meanRadiusA0.toFixed(1)}a₀`, padL + pw, 14);

  ctx.restore();
}
