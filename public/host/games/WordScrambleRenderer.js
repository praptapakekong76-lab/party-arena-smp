class WordScrambleRenderer {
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

    // Latar dasar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    if (!this.latestState) return;

    const { players } = this.latestState;

    // Header instruksi atas
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, 64);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 20px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KETUK URUTAN HURUF DI LAYAR HP UNTUK MENYUSUN KATA YANG TEPAT!', w / 2, 40);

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

      // Warna bingkai kartu (menyala hijau jika baru benar, merah jika salah)
      let borderColor = p.color;
      let bgColor = '#1e293b';
      if (p.statusEffect === 'CORRECT') {
        borderColor = '#4ade80';
        bgColor = '#14532d';
      } else if (p.statusEffect === 'WRONG') {
        borderColor = '#f87171';
        bgColor = '#450a0a';
      }

      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 3;
      this.roundRect(ctx, x, y, cardW, cardH, 16, true, true);

      // Baris Atas Kartu: Nama Pemain, Bahasa, & Jumlah Kata Selesai
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x + 24, y + 26, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(p.name, x + 42, y + 32);

      // Badge Kategori Bahasa & Kata Selesai di kanan atas kartu
      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${p.lang}  •  ${p.wordsSolved} KATA`, x + cardW - 20, y + 31);

      // Petunjuk Kata (Clue)
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 16px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      this.drawClueSingleOrTwoLines(ctx, p.clue, x + 20, y + 60, cardW - 40, 22);

      // Kotak-Kotak Slot Huruf di Bagian Bawah Kartu
      const totalSlots = p.wordLength || 1;
      const slotGap = 6;
      const maxSlotSize = 42;
      const slotSize = Math.min(maxSlotSize, (cardW - 40 - slotGap * (totalSlots - 1)) / totalSlots);
      const totalSlotsWidth = totalSlots * slotSize + (totalSlots - 1) * slotGap;
      let slotX = x + (cardW - totalSlotsWidth) / 2;
      const slotY = y + cardH - slotSize - 16;

      for (let i = 0; i < totalSlots; i++) {
        const char = p.currentTyped[i] || '';
        ctx.fillStyle = char ? '#38bdf8' : '#0f172a';
        ctx.strokeStyle = char ? '#bae6fd' : '#475569';
        ctx.lineWidth = 2;
        this.roundRect(ctx, slotX, slotY, slotSize, slotSize, 8, true, true);

        if (char) {
          ctx.fillStyle = '#0f172a';
          ctx.font = `900 ${Math.round(slotSize * 0.58)}px "Segoe UI", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(char, slotX + slotSize / 2, slotY + slotSize / 2 + 1);
        }

        slotX += slotSize + slotGap;
      }

      ctx.restore();
    });
  }

  drawClueSingleOrTwoLines(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    const lines = [];

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        lines.push(line.trim());
        line = words[n] + ' ';
      } else {
        line = testLine;
      }
    }
    lines.push(line.trim());

    lines.slice(0, 2).forEach((l, idx) => {
      ctx.fillText(l, x, y + idx * lineHeight);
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