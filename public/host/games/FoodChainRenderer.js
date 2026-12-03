class FoodChainRenderer {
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

    // Latar belakang padang ekosistem hijau gelap
    ctx.fillStyle = '#0b1f17';
    ctx.fillRect(0, 0, w, h);

    // Pola grid habitat halus
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.06)';
    ctx.lineWidth = 2;
    for (let x = 60; x < w; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 130);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 130; y < h; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (!this.latestState) return;

    const { round, totalRounds, roundTimer, ecosystem, chain, organisms, players } = this.latestState;

    // 1. Header Panel Rantai Makanan Rumpang di Bagian Atas
    ctx.fillStyle = '#142e24';
    ctx.fillRect(0, 0, w, 130);

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 130);
    ctx.lineTo(w, 130);
    ctx.stroke();

    // Info Ronde & Nama Ekosistem
    ctx.fillStyle = '#34d399';
    ctx.font = '800 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`RONDE ${round}/${totalRounds}  •  ${ecosystem}`, 28, 30);

    // Timer Ronde di Kanan Atas
    ctx.fillStyle = roundTimer <= 3 ? '#f87171' : '#fbbf24';
    ctx.font = '900 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`SISA WAKTU RONDE: ${roundTimer}s`, w - 28, 30);

    // Gambar Rantai Makanan (Kotak-kotak berpanah)
    if (chain && chain.length > 0) {
      const boxW = 215;
      const boxH = 58;
      const arrowGap = 46;
      const totalChainW = chain.length * boxW + (chain.length - 1) * arrowGap;
      let startX = (w - totalChainW) / 2;
      const boxY = 50;

      chain.forEach((nodeText, idx) => {
        const isBlank = nodeText === '???';

        ctx.fillStyle = isBlank ? '#451a03' : '#064e3b';
        ctx.strokeStyle = isBlank ? '#f59e0b' : '#34d399';
        ctx.lineWidth = isBlank ? 3.5 : 2.5;
        this.roundRect(ctx, startX, boxY, boxW, boxH, 12, true, true);

        ctx.fillStyle = isBlank ? '#fbbf24' : '#ffffff';
        ctx.font = isBlank ? '900 22px "Segoe UI", sans-serif' : '800 18px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(nodeText, startX + boxW / 2, boxY + boxH / 2 + 1);
        ctx.textBaseline = 'alphabetic';

        // Panah penghubung antar tingkat trofik
        if (idx < chain.length - 1) {
          ctx.fillStyle = '#6ee7b7';
          ctx.font = '900 24px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('➔', startX + boxW + arrowGap / 2, boxY + boxH / 2 + 1);
          ctx.textBaseline = 'alphabetic';
        }

        startX += boxW + arrowGap;
      });
    }

    // 2. Gambar Organisme yang Berkeliaran di Arena
    for (const org of organisms) {
      ctx.save();
      ctx.translate(org.x, org.y);

      // Lingkaran organisme
      ctx.beginPath();
      ctx.arc(0, 0, org.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#94a3b8';
      ctx.stroke();

      // Emoji / Ikon Makhluk Hidup
      ctx.font = '32px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(org.icon, 0, -2);
      ctx.textBaseline = 'alphabetic';

      // Label Nama Organisme di bawah lingkaran
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      this.roundRect(ctx, -56, org.radius + 4, 112, 22, 6, true, false);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(org.name, 0, org.radius + 19);

      ctx.restore();
    }

    // 3. Gambar Karakter Pemain
    for (const p of players) {
      ctx.save();
      ctx.translate(p.x, p.y);

      // Efek Dash
      if (p.isDashing) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 10, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fill();
      }

      // Aura hijau jika pemain sudah benar pada ronde ini
      if (p.solvedThisRound) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 8, 0, Math.PI * 2);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Badan Pemain
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.isStunned ? '#64748b' : p.color;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Mata karakter
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-7, -4, 5, 0, Math.PI * 2);
      ctx.arc(7, -4, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-7, -4, 2.5, 0, Math.PI * 2);
      ctx.arc(7, -4, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Nama Pemain & Status
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      const label = p.solvedThisRound ? `✔ ${p.name}` : p.isStunned ? `💫 ${p.name}` : p.name;
      ctx.fillText(label, 0, -p.radius - 10);

      ctx.restore();
    }
  }

  roundRect(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }
}