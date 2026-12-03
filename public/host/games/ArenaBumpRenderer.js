class ArenaBumpRenderer {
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

    // Bersihkan canvas
    ctx.clearRect(0, 0, w, h);

    // Gambar latar belakang arena & pola grid halus
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 2;
    const gridSize = 60;
    for (let x = gridSize; x < w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = gridSize; y < h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Lingkaran dekorasi tengah arena
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 120, 0, Math.PI * 2);
    ctx.stroke();

    if (!this.latestState) return;

    const now = Date.now();

    // 1. Gambar Koin dan Bintang Emas
    for (const coin of this.latestState.coins) {
      const pulse = Math.sin(now / 150 + coin.id) * 2.5;
      ctx.save();
      ctx.translate(coin.x, coin.y);

      if (coin.type === 'star') {
        // Bintang Emas (3 Poin)
        ctx.rotate(now / 400);
        this.drawStar(ctx, 0, 0, 5, coin.radius + pulse, (coin.radius + pulse) * 0.5, '#fbbf24', '#fef08a');
      } else {
        // Koin Biasa (1 Poin)
        ctx.beginPath();
        ctx.arc(0, 0, coin.radius + pulse * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#bae6fd';
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Gambar Karakter Pemain
    for (const p of this.latestState.players) {
      ctx.save();
      ctx.translate(p.x, p.y);

      // Efek aura saat Dash aktif
      if (p.isDashing) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fill();
      }

      // Indikator cincin jika Dash siap digunakan
      if (p.dashReady) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Badan utama lingkaran pemain
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Mata arah gerak (memberi kesan hidup saat bergerak)
      const speed = Math.hypot(p.vx, p.vy);
      const lookX = speed > 10 ? (p.vx / speed) * 6 : 0;
      const lookY = speed > 10 ? (p.vy / speed) * 6 : 0;

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-8 + lookX, -4 + lookY, 5, 0, Math.PI * 2);
      ctx.arc(8 + lookX, -4 + lookY, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-8 + lookX * 1.3, -4 + lookY * 1.3, 2.5, 0, Math.PI * 2);
      ctx.arc(8 + lookX * 1.3, -4 + lookY * 1.3, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Label Nama & Skor di atas karakter
      ctx.font = 'bold 15px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 4;
      ctx.fillText(`${p.name} (${p.score})`, 0, -p.radius - 12);

      ctx.restore();
    }
  }

  drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius, fillColor, strokeColor) {
    let rot = (Math.PI / 2) * 3;
    let x = cx;
    let y = cy;
    const step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
  }
}