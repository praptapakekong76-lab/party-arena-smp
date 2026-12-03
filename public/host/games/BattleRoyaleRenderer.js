class BattleRoyaleRenderer {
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

    // Latar belakang arena Battle Royale
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, w, h);

    if (!this.latestState) return;

    const {
      phase,
      questionNumber,
      maxQuestions,
      questionsUntilElim,
      activeCount,
      totalCount,
      subject,
      questionText,
      options,
      correctOptionIndex,
      recentEliminated,
      players
    } = this.latestState;

    // 1. Header Atas: Info Soal, Mata Pelajaran, & Jumlah Bertahan
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, 68);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 18px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SOAL ${questionNumber}/${maxQuestions}  •  ${subject}`, 28, 41);

    // Peringatan Eliminasi di Tengah Header
    ctx.textAlign = 'center';
    if (phase === 'ELIMINATION') {
      ctx.fillStyle = '#f87171';
      ctx.font = '900 19px "Segoe UI", sans-serif';
      ctx.fillText('⚠️ FASE ELIMINASI SKOR TERBAWAH!', w / 2, 41);
    } else if (questionsUntilElim === 0) {
      ctx.fillStyle = '#fb7185';
      ctx.font = '900 17px "Segoe UI", sans-serif';
      ctx.fillText('🔥 SOAL PENENTUAN ELIMINASI!', w / 2, 41);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 16px "Segoe UI", sans-serif';
      ctx.fillText(`ELIMINASI DALAM ${questionsUntilElim} SOAL LAGI`, w / 2, 41);
    }

    // Penghitung Peserta Bertahan di Kanan Header
    ctx.fillStyle = '#4ade80';
    ctx.font = '900 18px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`BERTAHAN: ${activeCount} / ${totalCount}`, w - 28, 41);

    // 2. Jika Fase ELIMINATION -> Tampilkan Layar Pengumuman Eliminasi
    if (phase === 'ELIMINATION') {
      this.renderEliminationScreen(ctx, w, h, recentEliminated, activeCount);
      return;
    }

    // 3. Kotak Pertanyaan Utama
    const qBoxX = 40;
    const qBoxY = 86;
    const qBoxW = w - 80;
    const qBoxH = 148;

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    this.roundRect(ctx, qBoxX, qBoxY, qBoxW, qBoxH, 18, true, true);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 26px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    this.drawWrappedText(ctx, questionText, w / 2, qBoxY + 54, qBoxW - 64, 36);

    // 4. Grid 4 Pilihan Jawaban (A, B, C, D)
    const optionColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b'];
    const optionLetters = ['A', 'B', 'C', 'D'];
    const gridStartY = 254;
    const colGap = 24;
    const rowGap = 16;
    const cardW = (w - 80 - colGap) / 2;
    const cardH = 105;

    options.forEach((optText, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 40 + col * (cardW + colGap);
      const cy = gridStartY + row * (cardH + rowGap);

      const isRevealed = phase === 'REVEAL';
      const isCorrect = idx === correctOptionIndex;

      ctx.save();
      if (isRevealed && !isCorrect) {
        ctx.globalAlpha = 0.25;
      }

      ctx.fillStyle = isRevealed && isCorrect ? '#16a34a' : optionColors[idx];
      ctx.strokeStyle = isRevealed && isCorrect ? '#86efac' : '#ffffff';
      ctx.lineWidth = isRevealed && isCorrect ? 5 : 2;
      this.roundRect(ctx, cx, cy, cardW, cardH, 16, true, true);

      // Lencana Huruf A/B/C/D
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.arc(cx + 42, cy + cardH / 2, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 24px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(optionLetters[idx], cx + 42, cy + cardH / 2 + 1);

      // Teks Jawaban
      ctx.textAlign = 'left';
      ctx.font = '800 21px "Segoe UI", sans-serif';
      this.drawWrappedText(ctx, optText, cx + 82, cy + cardH / 2 - 4, cardW - 102, 26);

      ctx.restore();
    });

    // 5. Status Grid 30 Peserta di Bagian Bawah
    this.renderPlayersStatusStrip(ctx, w, h, players, phase);
  }

  renderEliminationScreen(ctx, w, h, recentEliminated, activeCount) {
    // Banner Merah Eliminasi
    ctx.fillStyle = '#450a0a';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    this.roundRect(ctx, 60, 96, w - 120, 560, 24, true, true);

    ctx.fillStyle = '#fca5a5';
    ctx.font = '900 34px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💥 PESERTA TERELIMINASI (SKOR TERBAWAH)', w / 2, 160);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 20px "Segoe UI", sans-serif';
    ctx.fillText(`Tersisa ${activeCount} peserta terbaik melaju ke babak berikutnya!`, w / 2, 200);

    if (!recentEliminated || recentEliminated.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 22px "Segoe UI", sans-serif';
      ctx.fillText('Tidak ada peserta yang tereliminasi pada gelombang ini.', w / 2, 340);
      return;
    }

    // Kartu Peserta Tereliminasi
    const cols = Math.min(3, recentEliminated.length);
    const cardW = 300;
    const cardH = 74;
    const gapX = 24;
    const gapY = 18;
    const totalW = cols * cardW + (cols - 1) * gapX;
    const startX = (w - totalW) / 2;
    const startY = 245;

    recentEliminated.forEach((v, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, x, y, cardW, cardH, 14, true, true);

      ctx.fillStyle = v.color;
      ctx.beginPath();
      ctx.arc(x + 34, y + cardH / 2, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(v.name, x + 62, y + 32);

      ctx.fillStyle = '#fca5a5';
      ctx.font = '700 14px "Segoe UI", sans-serif';
      ctx.fillText(`Skor Akhir: ${v.score} PTS`, x + 62, y + 54);
    });
  }

  renderPlayersStatusStrip(ctx, w, h, players, phase) {
    const startY = 500;
    const cols = 6; // 6 kolom x 5 baris = 30 peserta
    const gapX = 12;
    const gapY = 8;
    const pillW = (w - 80 - gapX * (cols - 1)) / cols;
    const pillH = 30;

    // Urutkan: peserta aktif di atas, tereliminasi di belakang
    const ordered = [...players].sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      return b.score - a.score;
    });

    ordered.slice(0, 30).forEach((p, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = 40 + col * (pillW + gapX);
      const y = startY + row * (pillH + gapY);

      ctx.save();
      if (p.eliminated) {
        ctx.globalAlpha = 0.32;
      }

      let bg = '#1e293b';
      let border = '#334155';
      if (!p.eliminated) {
        if (phase === 'REVEAL') {
          bg = p.lastRoundCorrect ? '#14532d' : '#450a0a';
          border = p.lastRoundCorrect ? '#4ade80' : '#f87171';
        } else if (p.hasAnswered) {
          bg = '#0c4a6e';
          border = '#38bdf8';
        }
      }

      ctx.fillStyle = bg;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, x, y, pillW, pillH, 8, true, true);

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x + 14, y + pillH / 2, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      const statusMark = p.eliminated ? '💀 ' : p.hasAnswered && phase === 'QUESTION' ? '✔ ' : '';
      const shortName = p.name.length > 9 ? p.name.substring(0, 9) + '…' : p.name;
      ctx.fillText(`${statusMark}${shortName}`, x + 25, y + 19);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(p.score), x + pillW - 8, y + 19);

      ctx.restore();
    });
  }

  drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text || '').split(' ');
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

    const offsetY = lines.length > 1 ? -((lines.length - 1) * lineHeight) / 2 : 0;
    lines.slice(0, 3).forEach((l, idx) => {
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