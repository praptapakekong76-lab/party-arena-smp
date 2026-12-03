class NusantaraQuestRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.latestState = null;
    this.animFrameId = null;
    this.isRendering = false;
  }

  start() {
    if (this.isRendering) return;
    this.isRendering = true;
    const loop = () => {
      if (!this.isRendering) return;
      this.render();
      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }

  stop() {
    this.isRendering = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  updateState(state) {
    this.latestState = state;
    if (this.canvas.width !== state.arena.width || this.canvas.height !== state.arena.height) {
      this.canvas.width = state.arena.width;
      this.canvas.height = state.arena.height;
    }
  }

  render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Latar belakang lautan Nusantara (biru samudra gelap)
    ctx.fillStyle = '#0c192c';
    ctx.fillRect(0, 0, w, h);

    const topHUD = this.latestState ? this.latestState.arena.topHUDHeight : 115;

    // Garis koordinat peta (lintang & bujur)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1.5;
    for (let x = 80; x < w; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, topHUD);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = topHUD + 70; y < h; y += 70) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Garis Khatulistiwa (0° Lintang)
    const equatorY = 345;
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, equatorY);
    ctx.lineTo(w, equatorY);
    ctx.stroke();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('GARIS KHATULISTIWA (0°)', 16, equatorY - 6);
    ctx.restore();

    // Siluet daratan kepulauan Indonesia sebagai panduan visual geografis
    this.drawArchipelagoSilhouette(ctx);

    if (!this.latestState) return;

    const { regions, phase, targetRegionId, category, clue, round, totalRounds, players } = this.latestState;

    // 1. Gambar Zona Lingkaran Wilayah (Pulau & Selat)
    for (const reg of regions) {
      ctx.save();

      const isTarget = phase === 'REVEAL' && reg.id === targetRegionId;
      const isDimmed = phase === 'REVEAL' && reg.id !== targetRegionId;

      ctx.globalAlpha = isDimmed ? 0.3 : 1.0;

      // Lingkaran target pulau
      ctx.beginPath();
      ctx.arc(reg.x, reg.y, reg.radius, 0, Math.PI * 2);
      ctx.fillStyle = isTarget
        ? 'rgba(34, 197, 94, 0.45)'
        : this.hexToRgba(reg.color, 0.22);
      ctx.fill();

      ctx.lineWidth = isTarget ? 6 : 3;
      ctx.strokeStyle = isTarget ? '#4ade80' : reg.color;
      ctx.stroke();

      // Label nama pulau/wilayah
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 4;
      ctx.fillText(reg.name, reg.x, reg.y);

      ctx.restore();
    }

    // 2. Papan Petunjuk IPS di Bagian Atas Arena (0 .. topHUD)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, topHUD);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, topHUD);
    ctx.lineTo(w, topHUD);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`RONDE ${round}/${totalRounds}  •  ${category}`, w / 2, 26);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px "Segoe UI", sans-serif';
    this.drawWrappedText(ctx, clue, w / 2, 66, w - 120, 30);

    // 3. Gambar Karakter Pemain
    for (const p of players) {
      ctx.save();
      ctx.translate(p.x, p.y);

      if (p.isDashing) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fill();
      }

      if (p.dashReady) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Mata arah gerak
      const speed = Math.hypot(p.vx, p.vy);
      const lookX = speed > 10 ? (p.vx / speed) * 5 : 0;
      const lookY = speed > 10 ? (p.vy / speed) * 5 : 0;

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-7 + lookX, -4 + lookY, 4.5, 0, Math.PI * 2);
      ctx.arc(7 + lookX, -4 + lookY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-7 + lookX * 1.3, -4 + lookY * 1.3, 2.2, 0, Math.PI * 2);
      ctx.arc(7 + lookX * 1.3, -4 + lookY * 1.3, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 4;
      ctx.fillText(p.name, 0, -p.radius - 10);

      if (phase === 'REVEAL' && p.lastRoundResult) {
        ctx.font = '900 18px "Segoe UI", sans-serif';
        if (p.lastRoundResult === 'CORRECT') {
          ctx.fillStyle = '#4ade80';
          ctx.fillText('+100!', 0, -p.radius - 28);
        } else {
          ctx.fillStyle = '#f87171';
          ctx.fillText('✗', 0, -p.radius - 28);
        }
      }

      ctx.restore();
    }
  }

  drawArchipelagoSilhouette(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 58, 95, 0.55)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.lineWidth = 2;

    const islands = [
      // Sumatra
      [[80, 185], [140, 210], [245, 435], [210, 465], [95, 265]],
      // Jawa
      [[275, 515], [475, 535], [485, 575], [275, 555]],
      // Kalimantan
      [[395, 225], [535, 195], [575, 365], [415, 395]],
      // Sulawesi
      [[645, 260], [745, 265], [730, 445], [645, 440], [670, 355]],
      // Bali & Nusa Tenggara
      [[515, 565], [725, 575], [720, 605], [515, 595]],
      // Maluku
      [[825, 285], [915, 315], [900, 465], [820, 445]],
      // Papua
      [[955, 355], [1155, 415], [1160, 555], [1015, 525], [960, 425]]
    ];

    for (const poly of islands) {
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) {
        ctx.lineTo(poly[i][0], poly[i][1]);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    const lines = [];

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && n > 0) {
        lines.push(line.trim());
        line = words[n] + ' ';
      } else {
        line = testLine;
      }
    }
    lines.push(line.trim());

    const offsetY = lines.length > 1 ? -((lines.length - 1) * lineHeight) / 2 : 0;
    lines.forEach((l, idx) => {
      ctx.fillText(l, x, y + offsetY + idx * lineHeight);
    });
  }

  hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const bigint = parseInt(clean, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}