export class DopplerRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sprites = {};
    this._initSprites();
  }

  _initSprites() {
    if (typeof Image === 'undefined') return;
    const sources =
      typeof DOPPLER_SPRITES !== 'undefined'
        ? DOPPLER_SPRITES
        : {
            ambulance: './assets/ambulance.svg',
            listener: './assets/listener.svg',
            jet: './assets/jet.svg'
          };
    for (const [key, src] of Object.entries(sources)) {
      const img = new Image();
      img.src = src;
      this.sprites[key] = img;
    }
  }

  getPalette(theme) {
    if (theme === 'light') {
      return {
        bg: '#f1f5fb',
        grid: 'rgba(20, 32, 88, 0.08)',
        track: 'rgba(20, 32, 88, 0.18)',
        wave: 'rgba(31, 27, 141, 0.42)',
        waveAccent: 'rgba(37, 99, 235, 0.55)',
        mach: '#dc2626',
        ray: 'rgba(13, 148, 136, 0.65)',
        sourceFill: '#2563eb',
        sourceGlow: 'rgba(37, 99, 235, 0.28)',
        listenerFill: '#0f766e',
        highPitch: '#2563eb',
        lowPitch: '#dc2626',
        neutralPitch: '#475569',
        text: '#0f172a',
        muted: '#475569',
        badgeBg: 'rgba(255, 255, 255, 0.92)',
        badgeBorder: 'rgba(20, 32, 88, 0.2)',
        wind: 'rgba(14, 116, 144, 0.45)'
      };
    }
    return {
      bg: '#081022',
      grid: 'rgba(96, 165, 223, 0.09)',
      track: 'rgba(148, 163, 184, 0.25)',
      wave: 'rgba(96, 165, 223, 0.46)',
      waveAccent: 'rgba(125, 211, 252, 0.65)',
      mach: '#f87171',
      ray: 'rgba(52, 211, 153, 0.58)',
      sourceFill: '#60a5df',
      sourceGlow: 'rgba(96, 165, 223, 0.42)',
      listenerFill: '#34d399',
      highPitch: '#60a5fa',
      lowPitch: '#fb7185',
      neutralPitch: '#cbd5e1',
      text: '#f8fafc',
      muted: '#94a3b8',
      badgeBg: 'rgba(13, 22, 48, 0.9)',
      badgeBorder: 'rgba(96, 165, 223, 0.35)',
      wind: 'rgba(56, 189, 248, 0.38)'
    };
  }

  resizeIfNeeded() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.max(320, Math.round(rect.width * dpr));
    const targetH = Math.max(260, Math.round(rect.height * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    return { w: this.canvas.width, h: this.canvas.height, dpr };
  }

  drawArrow(ctx, x1, y1, dx, dy, color, label) {
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const ux = dx / len;
    const uy = dy / len;
    const head = 8;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + dx, y1 + dy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1 + dx, y1 + dy);
    ctx.lineTo(x1 + dx - ux * head + uy * (head * 0.52), y1 + dy - uy * head - ux * (head * 0.52));
    ctx.lineTo(x1 + dx - ux * head - uy * (head * 0.52), y1 + dy - uy * head + ux * (head * 0.52));
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.font = 'bold 11px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x1 + dx * 0.5, y1 + dy * 0.5 - 8);
    }
    ctx.restore();
  }

  render(state, metrics, theme = 'dark') {
    const { w, h, dpr } = this.resizeIfNeeded();
    const ctx = this.ctx;
    const pal = this.getPalette(theme);

    ctx.save();
    ctx.scale(dpr, dpr);
    const cssW = w / dpr;
    const cssH = h / dpr;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    // Sonic boom ambient flash
    if (state.boomFlash > 0.02) {
      ctx.fillStyle = `rgba(248, 113, 113, ${state.boomFlash * 0.16})`;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    const scale = Math.min(cssW / state.worldWidth, cssH / state.worldHeight);
    const cx = cssW * 0.5;
    const cy = cssH * 0.52;
    const toPx = (wx, wy) => ({ x: cx + wx * scale, y: cy + wy * scale });

    // Background coordinate grid (every 25 m)
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    const gridStep = 25;
    for (let wx = -Math.ceil(state.worldWidth / 2 / gridStep) * gridStep; wx <= state.worldWidth / 2; wx += gridStep) {
      const p = toPx(wx, 0);
      ctx.beginPath();
      ctx.moveTo(p.x, 0);
      ctx.lineTo(p.x, cssH);
      ctx.stroke();
    }
    for (let wy = -Math.ceil(state.worldHeight / 2 / gridStep) * gridStep; wy <= state.worldHeight / 2; wy += gridStep) {
      const p = toPx(0, wy);
      ctx.beginPath();
      ctx.moveTo(0, p.y);
      ctx.lineTo(cssW, p.y);
      ctx.stroke();
    }

    // Wind streaks if windSpeed != 0
    if (Math.abs(state.windSpeed) > 1) {
      ctx.save();
      ctx.strokeStyle = pal.wind;
      ctx.lineWidth = 1.4;
      const windDir = Math.sign(state.windSpeed);
      const drift = ((state.t * state.windSpeed * 2.2) % 80 + 80) % 80;
      for (let row = 0; row < 4; row++) {
        const py = cssH * (0.14 + row * 0.24);
        for (let x = -40 + drift; x < cssW + 40; x += 110) {
          ctx.beginPath();
          ctx.moveTo(x - 16 * windDir, py);
          ctx.lineTo(x + 16 * windDir, py);
          ctx.lineTo(x + 10 * windDir, py - 4);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Tracks for source (y=0) and listener (y=offsetY)
    const srcTrackY = toPx(0, 0).y;
    const obsTrackY = toPx(0, state.offsetY).y;
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = pal.track;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, srcTrackY);
    ctx.lineTo(cssW, srcTrackY);
    if (Math.abs(state.offsetY) > 2) {
      ctx.moveTo(0, obsTrackY);
      ctx.lineTo(cssW, obsTrackY);
    }
    ctx.stroke();
    ctx.restore();

    // Expanding circular wavefronts
    for (let i = 0; i < state.wavefronts.length; i++) {
      const wf = state.wavefronts[i];
      const p = toPx(wf.x, wf.y);
      const rPx = wf.r * scale;
      if (rPx < 2) continue;
      const alpha = Math.max(0.08, 1 - wf.r / (state.worldWidth * 0.85));
      ctx.beginPath();
      ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
      ctx.strokeStyle = i % 3 === 0 ? pal.waveAccent : pal.wave;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = i === state.wavefronts.length - 1 ? 2.2 : 1.4;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const srcPx = toPx(state.sourceX, 0);
    const obsPx = toPx(state.listenerX, state.offsetY);

    // Supersonic Mach cone tangent lines
    if (state.showMachCone && metrics.mach >= 1.001) {
      const sinMu = 1 / metrics.mach;
      const mu = Math.asin(sinMu);
      const dir = Math.sign(state.sourceSpeed - state.windSpeed) || 1;
      const rayLen = cssW * 1.15;
      const cosMu = Math.cos(mu);
      const sinM = Math.sin(mu);

      ctx.save();
      // Shaded Mach cone interior
      ctx.beginPath();
      ctx.moveTo(srcPx.x, srcPx.y);
      ctx.lineTo(srcPx.x - dir * rayLen * cosMu, srcPx.y - rayLen * sinM);
      ctx.lineTo(srcPx.x - dir * rayLen * cosMu, srcPx.y + rayLen * sinM);
      ctx.closePath();
      ctx.fillStyle = 'rgba(248, 113, 113, 0.08)';
      ctx.fill();

      ctx.strokeStyle = pal.mach;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(srcPx.x, srcPx.y);
      ctx.lineTo(srcPx.x - dir * rayLen * cosMu, srcPx.y - rayLen * sinM);
      ctx.moveTo(srcPx.x, srcPx.y);
      ctx.lineTo(srcPx.x - dir * rayLen * cosMu, srcPx.y + rayLen * sinM);
      ctx.stroke();

      // Angle label mu positioned cleanly away from the v_s arrow
      ctx.setLineDash([]);
      ctx.fillStyle = pal.mach;
      ctx.font = 'bold 11px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `마하 콘 (M=${metrics.mach.toFixed(2)}, μ=${metrics.machAngleDeg.toFixed(1)}°)`,
        Math.max(90, Math.min(cssW - 90, srcPx.x - dir * 92)),
        Math.max(24, srcPx.y - 54)
      );
      ctx.restore();
    }

    // Acoustic propagation ray / line-of-sight vector from emission point
    if (state.showWaveNormals && metrics.arrivals.length > 0) {
      const p0 = metrics.arrivals[0];
      const emitX = state.listenerX - p0.nx * p0.acousticPath;
      const emitY = state.offsetY - p0.ny * p0.acousticPath;
      const emitPx = toPx(emitX, emitY);
      ctx.save();
      ctx.strokeStyle = pal.ray;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(emitPx.x, emitPx.y);
      ctx.lineTo(obsPx.x, obsPx.y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = pal.ray;
      ctx.beginPath();
      ctx.arc(emitPx.x, emitPx.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Source entity (Supersonic Jet at M>=1, otherwise Ambulance Sprite)
    ctx.save();
    ctx.translate(srcPx.x, srcPx.y);
    if (metrics.mach >= 1) {
      const dir = Math.sign(state.sourceSpeed) || 1;
      ctx.scale(dir, 1);
      const jetImg = this.sprites.jet;
      if (jetImg && jetImg.complete && jetImg.naturalWidth > 0) {
        ctx.drawImage(jetImg, -30, -17, 60, 34);
      } else {
        ctx.fillStyle = '#f87171';
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-14, -10);
        ctx.lineTo(-9, 0);
        ctx.lineTo(-14, 10);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const dir = Math.abs(state.sourceSpeed) > 1 ? Math.sign(state.sourceSpeed) : (state.listenerX >= state.sourceX ? 1 : -1);
      ctx.scale(dir, 1);
      const ambImg = this.sprites.ambulance;
      if (ambImg && ambImg.complete && ambImg.naturalWidth > 0) {
        // Subtle emergency siren beacon halo above the roof bar
        const pulse = Math.sin(state.t * 28) > 0;
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = pulse ? '#ef4444' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(-4, -15, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.drawImage(ambImg, -31, -20, 62, 40);
      } else {
        ctx.shadowBlur = 14;
        ctx.shadowColor = pal.sourceGlow;
        ctx.fillStyle = pal.sourceFill;
        ctx.beginPath();
        ctx.roundRect(-16, -9, 32, 18, 5);
        ctx.fill();
      }
    }
    ctx.restore();

    // Source velocity arrow + label
    if (state.showVectors && Math.abs(state.sourceSpeed) > 1) {
      const vxPx = (state.sourceSpeed / state.speedOfSound) * 62;
      this.drawArrow(ctx, srcPx.x, srcPx.y - 28, vxPx, 0, pal.sourceFill, `v_s=${state.sourceSpeed} m/s`);
    }

    // Listener entity (Person Sprite with Acoustic Headphones)
    const pitchColor =
      !metrics.inMachCone
        ? pal.muted
        : metrics.freqRatio > 1.02
          ? pal.highPitch
          : metrics.freqRatio < 0.98
            ? pal.lowPitch
            : pal.neutralPitch;

    ctx.save();
    ctx.translate(obsPx.x, obsPx.y);
    const faceDir =
      Math.abs(state.listenerSpeed) > 1
        ? Math.sign(state.listenerSpeed)
        : state.sourceX >= state.listenerX
          ? 1
          : -1;
    ctx.scale(faceDir, 1);
    const obsImg = this.sprites.listener;
    if (obsImg && obsImg.complete && obsImg.naturalWidth > 0) {
      ctx.drawImage(obsImg, -20, -25, 40, 48);
    } else {
      ctx.fillStyle = pal.listenerFill;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (state.showVectors && Math.abs(state.listenerSpeed) > 1) {
      const voPx = (state.listenerSpeed / state.speedOfSound) * 62;
      this.drawArrow(ctx, obsPx.x, obsPx.y + 30, voPx, 0, pal.listenerFill, `v_o=${state.listenerSpeed} m/s`);
    }

    // Listener live pitch pill
    const badgeText = metrics.inMachCone
      ? `청취자 f′ = ${metrics.observedFreq.toFixed(1)} Hz`
      : '청취자 (마하 콘 밖 · 무음)';
    ctx.save();
    ctx.font = 'bold 11.5px "Gmarket Sans", ui-monospace, sans-serif';
    const tw = ctx.measureText(badgeText).width + 18;
    const bx = Math.max(8, Math.min(cssW - tw - 8, obsPx.x - tw / 2));
    const hasVo = state.showVectors && Math.abs(state.listenerSpeed) > 1;
    const by = obsPx.y + (state.offsetY >= 0 ? (hasVo ? 42 : 30) : -56);
    ctx.fillStyle = pal.badgeBg;
    ctx.strokeStyle = pitchColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pitchColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + tw / 2, by + 12.5);
    ctx.restore();

    // Scale bar & sonic boom toast
    const barPx = 50 * scale;
    ctx.save();
    ctx.strokeStyle = pal.muted;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(16, cssH - 18);
    ctx.lineTo(16 + barPx, cssH - 18);
    ctx.moveTo(16, cssH - 22);
    ctx.lineTo(16, cssH - 14);
    ctx.moveTo(16 + barPx, cssH - 22);
    ctx.lineTo(16 + barPx, cssH - 14);
    ctx.stroke();
    ctx.fillStyle = pal.muted;
    ctx.font = '11px ui-monospace, Consolas, monospace';
    ctx.fillText('50 m', 16 + barPx + 8, cssH - 14);

    if (state.boomFlash > 0.08) {
      ctx.fillStyle = pal.mach;
      ctx.font = 'bold 14px "Gmarket Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('💥 SONIC BOOM · 충격파 통과!', cssW - 18, 28);
    }
    ctx.restore();

    ctx.restore();
  }
}

export function renderFrequencyPlot(canvas, state, metrics, theme = 'dark') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(260, Math.round(rect.width * dpr));
  const h = Math.max(130, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const isLight = theme === 'light';
  const bg = isLight ? '#f8fafc' : '#081022';
  const grid = isLight ? 'rgba(20, 32, 88, 0.1)' : 'rgba(96, 165, 223, 0.12)';
  const baseLine = isLight ? '#64748b' : '#94a3b8';
  const curveColor = isLight ? '#2563eb' : '#60a5df';
  const text = isLight ? '#0f172a' : '#e2e8f0';

  ctx.save();
  ctx.scale(dpr, dpr);
  const cssW = w / dpr;
  const cssH = h / dpr;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cssW, cssH);

  const padL = 48;
  const padR = 14;
  const padT = 18;
  const padB = 22;
  const pw = cssW - padL - padR;
  const ph = cssH - padT - padB;

  const f0 = state.sourceFreq;
  const maxObserved = state.history.reduce((m, pt) => Math.max(m, pt.observedFreq), f0 * 1.35);
  const yMax = Math.max(f0 * 1.45, maxObserved * 1.1);
  const yMin = 0;

  ctx.strokeStyle = grid;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const yy = padT + (ph * i) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, yy);
    ctx.lineTo(padL + pw, yy);
    ctx.stroke();
  }

  // Baseline f0
  const yF0 = padT + ph * (1 - (f0 - yMin) / (yMax - yMin));
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = baseLine;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(padL, yF0);
  ctx.lineTo(padL + pw, yF0);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = baseLine;
  ctx.font = '10px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`f₀ ${Math.round(f0)}`, padL - 6, yF0 + 3);
  ctx.fillText(`${Math.round(yMax)}`, padL - 6, padT + 4);
  ctx.fillText('0 Hz', padL - 6, padT + ph + 3);

  // Observed frequency curve
  if (state.history.length > 1) {
    ctx.beginPath();
    state.history.forEach((pt, idx) => {
      const px = padL + (idx / Math.max(1, state.history.length - 1)) * pw;
      const py = padT + ph * (1 - (pt.observedFreq - yMin) / (yMax - yMin));
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = curveColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  ctx.fillStyle = text;
  ctx.font = 'bold 11px "Gmarket Sans", sans-serif';
  ctx.textAlign = 'left';
  const curLabel = metrics.inMachCone
    ? `현재 관측 진동수 f′ = ${metrics.observedFreq.toFixed(1)} Hz`
    : '충격파 전방: 무음 구간';
  ctx.fillText(curLabel, padL + 4, 13);

  ctx.restore();
}
