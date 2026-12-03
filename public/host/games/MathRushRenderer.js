class MathRushRenderer {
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

    const { zones, phase, correctZoneId, question, round, totalRounds, players } = this.latestState;

    // 1. Gambar 4 Zona Jawaban (A, B, C, D)
    for (const zone of zones) {
      ctx.save();

      let fillColor = zone.color;
      let alpha = 0.25;

      if (phase === 'REVEAL') {
        if (zone.id === correctZoneId) {
          fillColor = '#22c55e'; // Hijau terang untuk jawaban benar
          alpha = 0.65;
        } else {
          fillColor = '#1e293b'; // Redup untuk jawaban salah
          alpha = 0.85;
        }
      }

      // Isi kotak zona
      ctx.fillStyle = this.hexToRgba(fillColor, alpha);
      ctx.fillRect(zone.x + 6, zone.y + 6, zone.w - 12, zone.h - 12);

      // Garis tepi zona
      ctx.lineWidth = phase === 'REVEAL' && zone.id === correctZoneId ? 6 : 3;
      ctx.strokeStyle = phase === 'REVEAL' && zone.id === correctZoneId ? '#86efac' : zone.color;
      ctx.strokeRect(zone.x + 6, zone.y + 6, zone.w - 12, zone.h - 12);

      // Badge Huruf Zona (A, B, C, D) di pojok kiri atas zona
      ctx.fillStyle = zone.color;
      ctx.beginPath();
      ctx.arc(zone.x + 42, zone.y + 42, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 22px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(zone.label, zone.x + 42, zone.y + 43);

      // Teks Angka Pilihan Jawaban di tengah zona
      ctx.font = '900 54px "Segoe UI", sans-serif';
      ctx.fillStyle = phase === 'REVEAL' && zone.id !== correctZoneId
        ? 'rgba(255, 255, 255, 0.25)'
        : 'rgba(255, 255, 255, 0.9)';
      ctx.fillText(zone.text, zone.x + zone.w / 2, zone.y + zone.h / 2);

      ctx.restore();
    }

    // 2. Gambar Papan Soal Matematika di Bagian Atas Arena (y: 0..110)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, 110);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 110);
    ctx.lineTo(w, 110);
    ctx.stroke();

    // Label Ronde
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 18px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SOAL ${round} DARI ${totalRounds}`, w / 2, 30);

    // Teks Soal
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px "Segoe UI", sans-serif';
    ctx.fillText(question, w / 2, 74);

    // 3. Gambar Karakter Pemain
    for (const p of players) {
      ctx.save();
      ctx.translate(p.x, p.y);

      // Efek aura Dash
      if (p.isDashing) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fill();
      }

      // Indikator Dash siap
      if (p.dashReady) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Badan pemain
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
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

      // Nama pemain
      ctx.font = 'bold 15px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 4;
      ctx.fillText(p.name, 0, -p.radius - 12);

      // Notifikasi hasil ronde (+100 / SALAH) saat fase REVEAL
      if (phase === 'REVEAL' && p.lastRoundResult) {
        ctx.font = '900 18px "Segoe UI", sans-serif';
        if (p.lastRoundResult === 'CORRECT') {
          ctx.fillStyle = '#4ade80';
          ctx.fillText('+100!', 0, -p.radius - 32);
        } else {
          ctx.fillStyle = '#f87171';
          ctx.fillText('✗', 0, -p.radius - 32);
        }
      }

      ctx.restore();
    }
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