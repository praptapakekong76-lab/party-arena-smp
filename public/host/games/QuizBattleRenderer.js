class QuizBattleRenderer {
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

    // Latar belakang kuis
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    if (!this.latestState) return;

    const { round, totalRounds, subject, question, options, phase, correctIndex, players } = this.latestState;

    // 1. Kotak Pertanyaan Utama di Bagian Atas
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    this.roundRect(ctx, 40, 24, w - 80, 220, 20, true, true);

    // Badge Mata Pelajaran & Nomor Soal
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 18px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SOAL ${round}/${totalRounds}  •  ${subject}`, w / 2, 62);

    // Teks Pertanyaan (otomatis wrap jika panjang)
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px "Segoe UI", sans-serif';
    this.drawWrappedText(ctx, question, w / 2, 118, w - 160, 42);

    // 2. Empat Kotak Pilihan Jawaban (A, B, C, D)
    const optionStyles = [
      { label: 'A', color: '#ef4444', x: 40, y: 270 },
      { label: 'B', color: '#3b82f6', x: 615, y: 270 },
      { label: 'C', color: '#10b981', x: 40, y: 415 },
      { label: 'D', color: '#f59e0b', x: 615, y: 415 }
    ];
    const boxW = 545;
    const boxH = 120;

    options.forEach((optText, idx) => {
      const style = optionStyles[idx];
      if (!style) return;

      ctx.save();
      let bgColor = '#1e293b';
      let borderColor = style.color;
      let alpha = 1.0;

      if (phase === 'REVEAL') {
        if (idx === correctIndex) {
          bgColor = '#14532d';
          borderColor = '#4ade80';
        } else {
          alpha = 0.35;
        }
      }

      ctx.globalAlpha = alpha;
      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = phase === 'REVEAL' && idx === correctIndex ? 6 : 3;
      this.roundRect(ctx, style.x, style.y, boxW, boxH, 16, true, true);

      // Lingkaran Huruf A/B/C/D
      ctx.fillStyle = style.color;
      ctx.beginPath();
      ctx.arc(style.x + 52, style.y + boxH / 2, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 26px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(style.label, style.x + 52, style.y + boxH / 2 + 1);

      // Teks Pilihan Jawaban
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 24px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(optText, style.x + 100, style.y + boxH / 2 + 1);

      // Tanda Centang jika Jawaban Benar saat REVEAL
      if (phase === 'REVEAL' && idx === correctIndex) {
        ctx.fillStyle = '#4ade80';
        ctx.font = '900 28px "Segoe UI", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('✓ BENAR', style.x + boxW - 24, style.y + boxH / 2 + 1);
      }

      ctx.restore();
    });

    // 3. Baris Status Jawaban Pemain di Bagian Bawah
    ctx.fillStyle = '#1e293b';
    this.roundRect(ctx, 40, 565, w - 80, 105, 16, true, false);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 14px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      phase === 'QUESTION'
        ? 'PILIH JAWABAN A / B / C / D DI LAYAR HP KAMU!'
        : 'HASIL RONDE INI:',
      w / 2,
      588
    );

    const pillW = Math.min(200, (w - 120) / Math.max(1, players.length) - 10);
    const totalRowW = players.length * (pillW + 10) - 10;
    let startX = (w - totalRowW) / 2;

    const labels = ['A', 'B', 'C', 'D'];

    players.forEach((p) => {
      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = p.hasAnswered ? '#22c55e' : '#334155';
      ctx.lineWidth = 2;
      this.roundRect(ctx, startX, 602, pillW, 52, 10, true, true);

      // Avatar warna
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(startX + 22, 628, 11, 0, Math.PI * 2);
      ctx.fill();

      // Nama pemain
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(p.name, startX + 40, 624);

      // Status Jawaban
      ctx.font = '800 13px "Segoe UI", sans-serif';
      if (phase === 'QUESTION') {
        ctx.fillStyle = p.hasAnswered ? '#4ade80' : '#94a3b8';
        ctx.fillText(p.hasAnswered ? '✔ Terkunci' : 'Memikirkan...', startX + 40, 643);
      } else {
        const chosenLabel = p.selectedOption !== null ? labels[p.selectedOption] : '-';
        if (p.lastPointsEarned > 0) {
          ctx.fillStyle = '#4ade80';
          ctx.fillText(`Jawab ${chosenLabel} (+${p.lastPointsEarned})`, startX + 40, 643);
        } else {
          ctx.fillStyle = '#f87171';
          ctx.fillText(`Jawab ${chosenLabel} (+0)`, startX + 40, 643);
        }
      }

      ctx.restore();
      startX += pillW + 10;
    });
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