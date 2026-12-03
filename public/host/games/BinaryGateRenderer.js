class BinaryGateRenderer {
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

    // Latar belakang papan sirkuit gelap
    ctx.fillStyle = '#090f1d';
    ctx.fillRect(0, 0, w, h);

    // Pola jalur PCB dekoratif halus
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.06)';
    ctx.lineWidth = 2;
    for (let x = 60; x < w; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    if (!this.latestState) return;

    const { players, weights } = this.latestState;

    // Header instruksi atas
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, 64);

    ctx.fillStyle = '#4ade80';
    ctx.font = '900 20px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NYALAKAN SAKELAR BINER (1 / 0) DI HP AGAR JUMLAHNYA SAMA DENGAN TARGET!', w / 2, 40);

    // Atur grid kartu pemain (maks 2 kolom x 4 baris = hingga 8 pemain)
    const count = players.length;
    const cols = count <= 2 ? 1 : 2;
    const rows = Math.ceil(count / cols);

    const marginX = 36;
    const topStart = 84;
    const gapX = 24;
    const gapY = 16;

    const cardW = (w - marginX * 2 - gapX * (cols - 1)) / cols;
    const cardH = Math.min(185, (h - topStart - 24 - gapY * (rows - 1)) / Math.max(1, rows));

    players.forEach((p, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);

      const x = marginX + col * (cardW + gapX);
      const y = topStart + row * (cardH + gapY);

      ctx.save();

      // Bingkai kartu (menyala hijau terang saat gerbang berhasil dibuka)
      const borderColor = p.isUnlockedFlash ? '#4ade80' : p.color;
      const bgColor = p.isUnlockedFlash ? '#14532d' : '#1e293b';

      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = p.isUnlockedFlash ? 5 : 3;
      this.roundRect(ctx, x, y, cardW, cardH, 16, true, true);

      // Avatar & Nama Pemain
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x + 24, y + 26, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(p.name, x + 42, y + 32);

      // Jumlah Gerbang Terbuka di kanan atas kartu
      ctx.fillStyle = '#94a3b8';
      ctx.font = '800 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`GERBANG TERBUKA: ${p.gatesSolved}`, x + cardW - 20, y + 31);

      // Kotak Angka Target Desimal di sisi kiri kartu
      const targetBoxW = 120;
      const targetBoxH = cardH - 64;
      const targetBoxX = x + 18;
      const targetBoxY = y + 48;

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, targetBoxX, targetBoxY, targetBoxW, targetBoxH, 12, true, true);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TARGET DESIMAL', targetBoxX + targetBoxW / 2, targetBoxY + 22);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 44px "Segoe UI", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.targetNumber), targetBoxX + targetBoxW / 2, targetBoxY + targetBoxH * 0.62);
      ctx.textBaseline = 'alphabetic';

      // 5 Node Bit Biner (16, 8, 4, 2, 1) di sisi kanan kartu
      const bitsAreaX = targetBoxX + targetBoxW + 18;
      const bitsAreaW = cardW - (bitsAreaX - x) - 18;
      const bitCount = weights.length;
      const bitGap = 8;
      const bitBoxW = (bitsAreaW - bitGap * (bitCount - 1)) / bitCount;
      const bitBoxH = targetBoxH;

      let currentSum = 0;

      weights.forEach((weight, bIdx) => {
        const isOn = p.bits[bIdx] === 1;
        if (isOn) currentSum += weight;

        const bx = bitsAreaX + bIdx * (bitBoxW + bitGap);
        const by = targetBoxY;

        ctx.fillStyle = isOn ? '#16a34a' : '#0f172a';
        ctx.strokeStyle = isOn ? '#86efac' : '#334155';
        ctx.lineWidth = 2;
        this.roundRect(ctx, bx, by, bitBoxW, bitBoxH, 10, true, true);

        // Label bobot bit di bagian atas (16, 8, 4, 2, 1)
        ctx.fillStyle = isOn ? '#dcfce7' : '#64748b';
        ctx.font = '800 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(weight), bx + bitBoxW / 2, by + 20);

        // Nilai Bit (1 atau 0) besar di tengah
        ctx.fillStyle = isOn ? '#ffffff' : '#475569';
        ctx.font = '900 32px "Segoe UI", sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(isOn ? '1' : '0', bx + bitBoxW / 2, by + bitBoxH * 0.62);
        ctx.textBaseline = 'alphabetic';
      });

      // Keterangan total saat ini di bawah label nama
      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`TOTAL SAAT INI: ${currentSum}`, x + 165, y + 32);

      ctx.restore();
    });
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