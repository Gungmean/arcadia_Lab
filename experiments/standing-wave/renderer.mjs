import {
  computeResonanceGain,
  evaluateSuperposition,
  getSuperpositionNodesAntinodes,
  evaluateStringDisplacement,
  evaluatePipeField,
  evaluateChladni,
  chladniFrequencyEstimate,
  evaluateFourierString
} from './physics.mjs';

export class StandingWaveRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  getPalette() {
    const isLight = document.body.dataset.theme === 'light';
    if (isLight) {
      return {
        bgTop: '#f3f6fc',
        bgBottom: '#e7eef9',
        grid: 'rgba(48, 78, 156, 0.14)',
        axis: 'rgba(20, 32, 88, 0.4)',
        waveMain: '#1f1b8d',
        waveGlow: 'rgba(31, 27, 141, 0.16)',
        waveRight: '#0284c7',
        waveLeft: '#c026d3',
        envelope: 'rgba(31, 27, 141, 0.28)',
        node: '#dc2626',
        antinode: '#059669',
        pressure: '#d97706',
        particle: '#2563eb',
        pipeWall: '#1e3a8a',
        pipeFill: 'rgba(255, 255, 255, 0.65)',
        plateBg: '#1e293b',
        plateBorder: '#475569',
        sand: '#fde047',
        text: '#142058',
        muted: '#475569',
        badgeBg: 'rgba(255, 255, 255, 0.9)'
      };
    }
    return {
      bgTop: '#080c1a',
      bgBottom: '#10182b',
      grid: 'rgba(96, 165, 223, 0.14)',
      axis: 'rgba(182, 201, 231, 0.36)',
      waveMain: '#60a5df',
      waveGlow: 'rgba(96, 165, 223, 0.28)',
      waveRight: '#38bdf8',
      waveLeft: '#e879f9',
      envelope: 'rgba(96, 165, 223, 0.34)',
      node: '#fb7185',
      antinode: '#34d399',
      pressure: '#fbbf24',
      particle: '#7dd3fc',
      pipeWall: '#60a5df',
      pipeFill: 'rgba(15, 23, 42, 0.65)',
      plateBg: '#0b1020',
      plateBorder: '#304e9c',
      sand: '#fde68a',
      text: '#f8fafc',
      muted: '#94a3b8',
      badgeBg: 'rgba(16, 24, 43, 0.88)'
    };
  }

  prepareMetrics() {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(260, rect.width || this.canvas.width);
    const cssH = Math.max(240, rect.height || this.canvas.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const tw = Math.round(cssW * dpr);
    const th = Math.round(cssH * dpr);
    if (this.canvas.width !== tw || this.canvas.height !== th) {
      this.canvas.width = tw;
      this.canvas.height = th;
    }
    return { cssW, cssH, dpr };
  }

  render(sim) {
    const m = this.prepareMetrics();
    const ctx = this.ctx;
    const pal = this.getPalette();

    ctx.save();
    ctx.scale(m.dpr, m.dpr);

    const bg = ctx.createLinearGradient(0, 0, 0, m.cssH);
    bg.addColorStop(0, pal.bgTop);
    bg.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, m.cssW, m.cssH);

    if (sim.scenarioId === 'superposition') {
      this.drawSuperposition(ctx, sim, m, pal);
    } else if (sim.scenarioId === 'string') {
      this.drawString(ctx, sim, m, pal);
    } else if (sim.scenarioId === 'openPipe' || sim.scenarioId === 'closedPipe') {
      this.drawPipe(ctx, sim, m, pal);
    } else if (sim.scenarioId === 'chladni') {
      this.drawChladni(ctx, sim, m, pal);
    } else if (sim.scenarioId === 'fourier') {
      this.drawFourier(ctx, sim, m, pal);
    }

    ctx.restore();
  }

  drawWaveGrid(ctx, box, pal) {
    ctx.save();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    const cols = 8;
    const rows = 4;
    for (let i = 0; i <= cols; i++) {
      const x = box.x + (box.w * i) / cols;
      ctx.beginPath();
      ctx.moveTo(x, box.y);
      ctx.lineTo(x, box.y + box.h);
      ctx.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      const y = box.y + (box.h * j) / rows;
      ctx.beginPath();
      ctx.moveTo(box.x, y);
      ctx.lineTo(box.x + box.w, y);
      ctx.stroke();
    }
    // Equilibrium centerline
    ctx.strokeStyle = pal.axis;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(box.x, box.midY);
    ctx.lineTo(box.x + box.w, box.midY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawSuperposition(ctx, sim, m, pal) {
    const padX = Math.max(36, m.cssW * 0.065);
    const box = {
      x: padX,
      y: m.cssH * 0.14,
      w: m.cssW - padX * 2,
      h: m.cssH * 0.72,
      midY: m.cssH * 0.50
    };
    const yScale = box.h * 0.42;
    this.drawWaveGrid(ctx, box, pal);

    const N = 220;

    // 1. Envelope shading
    if (sim.showEnvelope) {
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const val = evaluateSuperposition(sim, u);
        const px = box.x + u * box.w;
        const py = box.midY - val.envelope * yScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let i = N; i >= 0; i--) {
        const u = i / N;
        const val = evaluateSuperposition(sim, u);
        const px = box.x + u * box.w;
        const py = box.midY + val.envelope * yScale;
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = pal.waveGlow;
      ctx.fill();

      ctx.strokeStyle = pal.envelope;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.25;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const val = evaluateSuperposition(sim, u);
          const px = box.x + u * box.w;
          const py = box.midY + sgn * val.envelope * yScale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Traveling components y1 (rightward) & y2 (leftward)
    if (sim.showComponents) {
      ctx.save();
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      for (const [key, color] of [
        ['y1', pal.waveRight],
        ['y2', pal.waveLeft]
      ]) {
        ctx.strokeStyle = color;
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const val = evaluateSuperposition(sim, u);
          const px = box.x + u * box.w;
          const py = box.midY - val[key] * yScale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 3. Standing wave resultant
    ctx.save();
    ctx.strokeStyle = pal.waveMain;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const val = evaluateSuperposition(sim, u);
      const px = box.x + u * box.w;
      const py = box.midY - val.y * yScale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    // 4. Medium beads oscillating purely vertically
    if (sim.showParticles) {
      ctx.save();
      const beadCount = 24;
      for (let i = 0; i <= beadCount; i++) {
        const u = i / beadCount;
        const val = evaluateSuperposition(sim, u);
        const px = box.x + u * box.w;
        const py = box.midY - val.y * yScale;
        ctx.fillStyle = Math.abs(val.envelope) < 0.06 ? pal.node : pal.particle;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Boundary end visualization (Fixed wall vs Free ring on vertical rod)
    const rightX = box.x + box.w;
    ctx.save();
    if (sim.boundary === 'fixed') {
      ctx.fillStyle = pal.pipeWall;
      ctx.fillRect(rightX, box.y + box.h * 0.25, 10, box.h * 0.5);
      ctx.fillStyle = pal.node;
      ctx.beginPath();
      ctx.arc(rightX, box.midY, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const endY = box.midY - evaluateSuperposition(sim, 1.0).y * yScale;
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rightX, box.y + 12);
      ctx.lineTo(rightX, box.y + box.h - 12);
      ctx.stroke();
      ctx.strokeStyle = pal.antinode;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(rightX, endY, 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 6. Node & Antinode markers + half-wavelength ruler
    const { nodes, antinodes } = getSuperpositionNodesAntinodes(sim);
    ctx.save();
    ctx.font = '700 11px "Gmarket Sans", sans-serif';
    ctx.textAlign = 'center';
    for (const nu of nodes) {
      const px = box.x + nu * box.w;
      ctx.fillStyle = pal.node;
      ctx.beginPath();
      ctx.arc(px, box.midY, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText('마디', px, box.midY + 18);
    }
    for (const au of antinodes) {
      const px = box.x + au * box.w;
      ctx.fillStyle = pal.antinode;
      ctx.fillText('배', px, box.y - 6);
    }

    if (nodes.length >= 2) {
      const x1 = box.x + nodes[0] * box.w;
      const x2 = box.x + nodes[1] * box.w;
      const ry = box.y + box.h + 18;
      ctx.strokeStyle = pal.pressure;
      ctx.fillStyle = pal.pressure;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x1, ry);
      ctx.lineTo(x2, ry);
      ctx.moveTo(x1, ry - 4);
      ctx.lineTo(x1, ry + 4);
      ctx.moveTo(x2, ry - 4);
      ctx.lineTo(x2, ry + 4);
      ctx.stroke();
      ctx.fillText(`마디 간격 = λ/2 (${(sim.wavelength * 0.5).toFixed(2)} m)`, (x1 + x2) * 0.5, ry + 15);
    }

    // Legend top-left
    ctx.textAlign = 'left';
    if (sim.showComponents) {
      ctx.fillStyle = pal.waveRight;
      ctx.fillText('--- 입사파(+x)', box.x, box.y - 22);
      ctx.fillStyle = pal.waveLeft;
      ctx.fillText('--- 반사파(−x)', box.x + 110, box.y - 22);
      ctx.fillStyle = pal.waveMain;
      ctx.fillText('━ 합성 정상파', box.x + 225, box.y - 22);
    }
    ctx.restore();
  }

  drawString(ctx, sim, m, pal) {
    const padX = Math.max(40, m.cssW * 0.08);
    const box = {
      x: padX,
      y: m.cssH * 0.16,
      w: m.cssW - padX * 2,
      h: m.cssH * 0.68,
      midY: m.cssH * 0.5
    };
    const yScale = box.h * 0.42;
    this.drawWaveGrid(ctx, box, pal);

    const res = sim._cachedResonance || computeResonanceGain('string', sim);
    const N = 220;

    if (sim.showEnvelope) {
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const { envelope } = evaluateStringDisplacement(sim, u);
        const px = box.x + u * box.w;
        const py = box.midY - envelope * yScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let i = N; i >= 0; i--) {
        const u = i / N;
        const { envelope } = evaluateStringDisplacement(sim, u);
        const px = box.x + u * box.w;
        const py = box.midY + envelope * yScale;
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = res.isResonant ? 'rgba(52, 211, 153, 0.18)' : pal.waveGlow;
      ctx.fill();
      ctx.restore();
    }

    // String displacement curve
    ctx.save();
    ctx.strokeStyle = res.isResonant && sim.driveActive ? pal.antinode : pal.waveMain;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const { y } = evaluateStringDisplacement(sim, u);
      const px = box.x + u * box.w;
      const py = box.midY - y * yScale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    // Bridge anchors on both ends
    ctx.save();
    ctx.fillStyle = pal.pipeWall;
    ctx.fillRect(box.x - 10, box.midY - 38, 10, 76);
    ctx.fillRect(box.x + box.w, box.midY - 38, 10, 76);
    ctx.fillStyle = pal.node;
    ctx.beginPath();
    ctx.arc(box.x, box.midY, 5, 0, Math.PI * 2);
    ctx.arc(box.x + box.w, box.midY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Show resonant mode nodes if near resonance
    if (sim.driveActive && res.isResonant && res.nearest) {
      const n = res.nearest.n;
      ctx.font = '700 11px "Gmarket Sans", sans-serif';
      ctx.textAlign = 'center';
      for (let k = 1; k < n; k++) {
        const nu = k / n;
        const px = box.x + nu * box.w;
        ctx.fillStyle = pal.node;
        ctx.beginPath();
        ctx.arc(px, box.midY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText('마디', px, box.midY + 18);
      }
      for (let k = 0; k < n; k++) {
        const au = (k + 0.5) / n;
        ctx.fillStyle = pal.antinode;
        ctx.fillText('배', box.x + au * box.w, box.y - 6);
      }
    }

    // Status pill inside canvas
    ctx.font = '700 12px "Gmarket Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = sim.pluck?.active
      ? pal.pressure
      : res.isResonant
      ? pal.antinode
      : pal.muted;
    const statusText = sim.pluck?.active
      ? `자유 진동(튕김 위치 x/L = ${sim.pluck.pluckXNorm.toFixed(2)})`
      : res.isResonant
      ? `공진! ${res.nearest.label} (${res.nearest.freq.toFixed(1)} Hz)`
      : `비공명 강제 진동 (가장 가까운 공명: ${res.nearest.label} · ${res.nearest.freq.toFixed(1)} Hz)`;
    ctx.fillText(statusText, box.x, box.y - 20);
    ctx.restore();
  }

  drawPipe(ctx, sim, m, pal) {
    const isClosed = sim.scenarioId === 'closedPipe';
    const maxLen = 1.20;
    const ratio = Math.max(0.25, Math.min(1.0, sim.pipeLength / maxLen));

    const padX = Math.max(42, m.cssW * 0.08);
    const fullW = m.cssW - padX * 2;
    const pipeW = fullW * ratio;
    const pipeX = padX;
    const pipeY = m.cssH * 0.16;
    const pipeH = m.cssH * 0.34;
    const pipeMidY = pipeY + pipeH * 0.5;

    const graphY = m.cssH * 0.58;
    const graphH = m.cssH * 0.28;
    const graphMidY = graphY + graphH * 0.5;

    const res = sim._cachedResonance || computeResonanceGain(sim.scenarioId, sim);

    // 1. Acoustic Tube Body + Longitudinal Pressure Shading
    ctx.save();
    ctx.fillStyle = pal.pipeFill;
    ctx.fillRect(pipeX, pipeY, pipeW, pipeH);

    const slices = 72;
    const sw = pipeW / slices;
    for (let i = 0; i < slices; i++) {
      const u = (i + 0.5) / slices;
      const pf = evaluatePipeField(sim, u);
      const alpha = Math.min(0.45, Math.abs(pf.pressure) * 0.45);
      if (alpha > 0.01) {
        ctx.fillStyle =
          pf.pressure >= 0
            ? `rgba(251, 191, 36, ${alpha})` // Compression (+)
            : `rgba(56, 189, 248, ${alpha})`; // Rarefaction (-)
        ctx.fillRect(pipeX + i * sw, pipeY + 2, sw + 0.8, pipeH - 4);
      }
    }

    // Top and bottom glass pipe walls
    ctx.strokeStyle = pal.pipeWall;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pipeX, pipeY);
    ctx.lineTo(pipeX + pipeW, pipeY);
    ctx.moveTo(pipeX, pipeY + pipeH);
    ctx.lineTo(pipeX + pipeW, pipeY + pipeH);
    ctx.stroke();

    // Closed piston plug if closedPipe
    if (isClosed) {
      ctx.fillStyle = pal.pipeWall;
      ctx.fillRect(pipeX + pipeW - 6, pipeY - 4, 16, pipeH + 8);
      // Piston handle
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(pipeX + pipeW + 10, pipeMidY);
      ctx.lineTo(pipeX + fullW + 12, pipeMidY);
      ctx.stroke();
    }

    // Sound speaker diaphragm on left open end
    ctx.strokeStyle = pal.waveRight;
    ctx.lineWidth = 2.5;
    const coneX = pipeX - 10;
    ctx.beginPath();
    ctx.moveTo(coneX - 10, pipeMidY - 12);
    ctx.lineTo(coneX, pipeMidY - 24);
    ctx.lineTo(coneX, pipeMidY + 24);
    ctx.lineTo(coneX - 10, pipeMidY + 12);
    ctx.closePath();
    ctx.stroke();

    // Longitudinal Air Molecules inside pipe
    if (sim.showParticles) {
      const maxShift = Math.min(24, pipeW * 0.055);
      for (let i = 0; i < sim.airParticles.length; i++) {
        const pt = sim.airParticles[i];
        const pf = evaluatePipeField(sim, pt.x0);
        const px = pipeX + pt.x0 * pipeW + pf.displacement * maxShift;
        const py = pipeY + pt.yFrac * pipeH;
        if (px < pipeX + 2 || px > pipeX + pipeW - (isClosed ? 8 : 2)) continue;
        ctx.fillStyle = pal.particle;
        ctx.beginPath();
        ctx.arc(px, py, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Transverse Overlay Plot below pipe: Displacement (blue/green) vs Pressure (amber dashed)
    const gBox = { x: pipeX, y: graphY, w: pipeW, h: graphH, midY: graphMidY };
    this.drawWaveGrid(ctx, gBox, pal);
    const yAmp = graphH * 0.42;
    const N = 160;

    // Displacement envelope & instantaneous curve
    ctx.strokeStyle = pal.waveMain;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const pf = evaluatePipeField(sim, u);
      const px = pipeX + u * pipeW;
      const py = graphMidY - pf.displacement * yAmp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Pressure curve
    if (sim.showPressure) {
      ctx.strokeStyle = pal.pressure;
      ctx.lineWidth = 2.1;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const pf = evaluatePipeField(sim, u);
        const px = pipeX + u * pipeW;
        const py = graphMidY - pf.pressure * yAmp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Labels
    ctx.font = '700 11px "Gmarket Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = res.isResonant ? pal.antinode : pal.muted;
    ctx.fillText(
      res.isResonant
        ? `공명! ${res.nearest.label} (L = ${sim.pipeLength.toFixed(2)} m, f = ${res.nearest.freq.toFixed(1)} Hz)`
        : `관 길이 L = ${sim.pipeLength.toFixed(2)} m · 가장 가까운 공명: ${res.nearest.label} (${res.nearest.freq.toFixed(1)} Hz)`,
      pipeX,
      pipeY - 12
    );

    ctx.fillStyle = pal.waveMain;
    ctx.fillText('━ 공기 변위(ξ)', pipeX, graphY - 8);
    if (sim.showPressure) {
      ctx.fillStyle = pal.pressure;
      ctx.fillText('--- 압력 변화(ΔP)', pipeX + 115, graphY - 8);
    }
    ctx.restore();
  }

  drawChladni(ctx, sim, m, pal) {
    const size = Math.min(m.cssW * 0.78, m.cssH * 0.78);
    const ox = (m.cssW - size) * 0.5;
    const oy = (m.cssH - size) * 0.5 + 8;

    ctx.save();
    // Subtle plate vibration contour backdrop
    if (sim.showContours) {
      const cells = 36;
      const cs = size / cells;
      for (let iy = 0; iy < cells; iy++) {
        const v = (iy + 0.5) / cells;
        for (let ix = 0; ix < cells; ix++) {
          const u = (ix + 0.5) / cells;
          const z = evaluateChladni(u, v, sim.modeM, sim.modeN, sim.modeSign);
          const mag = Math.min(1, Math.abs(z));
          if (z >= 0) {
            ctx.fillStyle = `rgba(56, 189, 248, ${(mag * 0.24).toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(186, 103, 243, ${(mag * 0.24).toFixed(3)})`;
          }
          ctx.fillRect(ox + ix * cs, oy + iy * cs, cs + 0.6, cs + 0.6);
        }
      }
    } else {
      ctx.fillStyle = pal.plateBg;
      ctx.fillRect(ox, oy, size, size);
    }

    // Plate border & central driver mount
    ctx.strokeStyle = pal.plateBorder;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(ox, oy, size, size);

    // Sand grains settling on nodal lines
    ctx.fillStyle = pal.sand;
    for (let i = 0; i < sim.sand.length; i++) {
      const p = sim.sand[i];
      ctx.fillRect(ox + p.u * size - 1, oy + p.v * size - 1, 2.2, 2.2);
    }

    // Center clamp bolt
    ctx.fillStyle = pal.muted;
    ctx.beginPath();
    ctx.arc(ox + size * 0.5, oy + size * 0.5, 5, 0, Math.PI * 2);
    ctx.fill();

    // Header text
    const fEst = chladniFrequencyEstimate(sim.modeM, sim.modeN, sim.baseFreq);
    ctx.font = '700 12px "Gmarket Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.text;
    ctx.fillText(
      `모드 (m=${sim.modeM}, n=${sim.modeN}, ${sim.modeSign > 0 ? '+' : '−'}) · 공진 주파수 ≈ ${fEst} Hz`,
      m.cssW * 0.5,
      oy - 12
    );
    ctx.restore();
  }

  drawFourier(ctx, sim, m, pal) {
    const padX = Math.max(40, m.cssW * 0.08);
    const box = {
      x: padX,
      y: m.cssH * 0.16,
      w: m.cssW - padX * 2,
      h: m.cssH * 0.68,
      midY: m.cssH * 0.5
    };
    const yScale = box.h * 0.40;
    this.drawWaveGrid(ctx, box, pal);

    const N = 240;

    if (sim.subMode === 'beats') {
      // Draw f1, f2 faint waves + resultant + slow beat envelope
      ctx.save();
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 4]);
      for (const [key, col] of [
        ['y1', pal.waveRight],
        ['y2', pal.waveLeft]
      ]) {
        ctx.strokeStyle = col;
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const val = evaluateFourierString(sim, u);
          const px = box.x + u * box.w;
          const py = box.midY - val[key] * yScale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);

      ctx.strokeStyle = pal.waveMain;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const val = evaluateFourierString(sim, u);
        const px = box.x + u * box.w;
        const py = box.midY - val.y * yScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.font = '700 12px "Gmarket Sans", sans-serif';
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText(
        `맥놀이 진동수 f_beat = |${sim.beatF1} − ${sim.beatF2}| = ${Math.abs(sim.beatF1 - sim.beatF2)} Hz`,
        box.x,
        box.y - 16
      );
      ctx.restore();
      return;
    }

    // Draw individual active harmonic dashed lines
    ctx.save();
    const visOmega = 7.2;
    let normSum = 0;
    for (const c of sim.harmonics) normSum += Math.abs(c);
    const scale = normSum > 1.2 ? 1.15 / normSum : 1.0;

    for (let hIdx = 0; hIdx < sim.harmonics.length; hIdx++) {
      const c = sim.harmonics[hIdx];
      if (Math.abs(c) < 0.02) continue;
      const n = hIdx + 1;
      ctx.strokeStyle = hIdx % 2 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(232, 121, 249, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const u = i / 140;
        const y = c * scale * Math.sin(n * Math.PI * u) * Math.cos(n * visOmega * sim.t);
        const px = box.x + u * box.w;
        const py = box.midY - y * yScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Draw resultant Fourier standing wave
    ctx.strokeStyle = pal.waveMain;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const val = evaluateFourierString(sim, u);
      const px = box.x + u * box.w;
      const py = box.midY - val.y * yScale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = pal.pipeWall;
    ctx.fillRect(box.x - 8, box.midY - 34, 8, 68);
    ctx.fillRect(box.x + box.w, box.midY - 34, 8, 68);
    ctx.restore();
  }
}
