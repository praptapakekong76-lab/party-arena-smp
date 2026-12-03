class ChemLabRenderer {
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

    // Latar laboratorium gelap dengan pola ubin heksagonal / grid halus
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const topHUD = this.latestState ? this.latestState.arena.topHUDHeight : 100;

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
    ctx.lineWidth = 2;
    const gridSize = 50;
    for (let x = gridSize; x < w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, topHUD);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = topHUD + gridSize; y < h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (!this.latestState) return;

    const { atoms, players } = this.latestState;
    const now = Date.now();

    // 1. Papan Instruksi & Daftar Target Resep Pemain di Bagian Atas (0 .. topHUD)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, topHUD);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, topHUD);
    ctx.lineTo(w, topHUD);
    ctx.stroke();

    // Tampilkan kartu target senyawa masing-masing pemain di papan atas
    const cardWidth = Math.min(260, (w - 40) / Math.max(1, players.length) - 12);
    const totalCardsWidth = players.length * (cardWidth + 12) - 12;
    let startX = (w - totalCardsWidth) / 2;

    players.forEach((p) => {
      ctx.save();
      // Kotak kartu resep pemain
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      this.roundRect(ctx, startX, 12, cardWidth, topHUD - 24, 12, true, true);

      // Titik warna & nama pemain
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(startX + 18, 30, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(p.name, startX + 32, 35);

      // Rumus & Nama Senyawa Target
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 18px "Segoe UI", sans-serif';
      ctx.fillText(`${p.recipe.formula} (${p.recipe.name})`, startX + 14, 62);

      // Rincian progres atom (misal: H: 1/2  O: 0/1)
      const reqEntries = Object.entries(p.recipe.requirements);
      const progressText = reqEntries
        .map(([sym, req]) => `${sym}: ${p.recipe.collected[sym] || 0}/${req}`)
        .join('   ');

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.fillText(progressText, startX + 14, 82);

      ctx.restore();
      startX += cardWidth + 12;
    });

    // 2. Gambar Bola-Bola Atom di Arena
    for (const atom of atoms) {
      const hover = Math.sin(now / 180 + atom.id) * 2;
      ctx.save();
      ctx.translate(atom.x, atom.y);

      // Orbit cincin atom dekoratif
      ctx.beginPath();
      ctx.ellipse(0, 0, atom.radius + 7, (atom.radius + 7) * 0.45, now / 500 + atom.id, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Inti atom
      ctx.beginPath();
      ctx.arc(0, 0, atom.radius + hover * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = atom.color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Simbol Unsur Kimia (H, O, C, Na, Cl, N)
      ctx.fillStyle = atom.textColor;
      ctx.font = '900 18px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(atom.symbol, 0, 1);

      ctx.restore();
    }

    // 3. Gambar Karakter Pemain
    for (const p of players) {
      ctx.save();
      ctx.translate(p.x, p.y);

      // Efek asap/kilau jika salah mengambil atom (Stunned)
      if (p.isStunned) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 14 + Math.sin(now / 60) * 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.fill();
      }

      // Efek aura Dash
      if (p.isDashing) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fill();
      }

      // Indikator Dash siap
      if (p.dashReady && !p.isStunned) {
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
      ctx.fillStyle = p.isStunned ? '#991b1b' : p.color;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Mata arah gerak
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

      // Nama & Target Rumus di atas kepala
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 4;
      ctx.fillText(`${p.name} [${p.recipe.formula}]`, 0, -p.radius - 12);

      // Teks notifikasi mengambang (+H, SELESAI!, SALAH UNSUR!)
      if (p.feedbackText) {
        ctx.font = '900 17px "Segoe UI", sans-serif';
        ctx.fillStyle = p.feedbackColor;
        ctx.fillText(p.feedbackText, 0, -p.radius - 32);
      }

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