const GameInterface = require('../../core/GameInterface');

class MathRushServer extends GameInterface {
  constructor(room, io, onFinishCallback) {
    super(room, io);
    this.onFinishCallback = onFinishCallback;

    // Dimensi virtual arena
    this.arenaWidth = 1200;
    this.arenaHeight = 700;

    // Konfigurasi Ronde Matematika SMP
    this.totalRounds = 6;
    this.currentRound = 0;
    this.questionDuration = 10; // 10 detik menjawab
    this.revealDuration = 3; // 3 detik pengumuman hasil
    this.phase = 'QUESTION'; // 'QUESTION' | 'REVEAL'
    this.phaseTimer = this.questionDuration;

    // Fisika Gerakan
    this.playerRadius = 26;
    this.moveAcceleration = 1850;
    this.friction = 0.87;
    this.dashImpulse = 850;
    this.dashCooldownDuration = 1.4;

    // 4 Zona Jawaban (Kiri-Atas, Kanan-Atas, Kiri-Bawah, Kanan-Bawah)
    this.zones = [
      { id: 0, label: 'A', color: '#ef4444', x: 0, y: 110, w: 600, h: 295, text: '' },
      { id: 1, label: 'B', color: '#3b82f6', x: 600, y: 110, w: 600, h: 295, text: '' },
      { id: 2, label: 'C', color: '#10b981', x: 0, y: 405, w: 600, h: 295, text: '' },
      { id: 3, label: 'D', color: '#f59e0b', x: 600, y: 405, w: 600, h: 295, text: '' }
    ];

    this.currentQuestion = {
      prompt: '',
      correctZoneId: 0
    };

    this.entities = new Map();
  }

  onInit() {
    this.currentRound = 0;
    this.entities.clear();

    const playersArray = Array.from(this.room.players.values());
    const count = playersArray.length;
    const centerX = this.arenaWidth / 2;
    const centerY = 110 + (this.arenaHeight - 110) / 2;

    playersArray.forEach((player, index) => {
      const angle = (index / count) * Math.PI * 2;
      const offset = count === 1 ? 0 : 70;

      this.entities.set(player.token, {
        token: player.token,
        socketId: player.socketId,
        name: player.name,
        color: player.color,
        x: centerX + Math.cos(angle) * offset,
        y: centerY + Math.sin(angle) * offset,
        vx: 0,
        vy: 0,
        radius: this.playerRadius,
        score: 0,
        input: { dx: 0, dy: 0 },
        lastDir: { dx: Math.cos(angle), dy: Math.sin(angle) },
        dashCooldown: 0,
        dashFlashTimer: 0,
        lastRoundResult: null // 'CORRECT' | 'WRONG' | null
      });
    });

    this.startNextRound();
  }

  // Generator Soal Matematika SMP Otomatis
  generateSMPMathQuestion(roundNum) {
    const type = roundNum % 4;
    let prompt = '';
    let answer = 0;

    if (type === 1) {
      // Tipe 1: Operasi Campuran Bilangan Bulat (Kelas 7)
      const a = Math.floor(Math.random() * 15) + 5;
      const b = Math.floor(Math.random() * 8) + 2;
      const c = Math.floor(Math.random() * 20) + 1;
      answer = a * b - c;
      prompt = `Hitunglah: (${a} × ${b}) - ${c} = ?`;
    } else if (type === 2) {
      // Tipe 2: Persamaan Linear Satu Variabel / Aljabar (Kelas 7-8)
      const x = Math.floor(Math.random() * 12) + 2;
      const coef = Math.floor(Math.random() * 5) + 2;
      const constant = Math.floor(Math.random() * 15) + 1;
      const rhs = coef * x + constant;
      answer = x;
      prompt = `Jika ${coef}x + ${constant} = ${rhs}, nilai x adalah...`;
    } else if (type === 3) {
      // Tipe 3: Perpangkatan & Akar Kuadrat (Kelas 9)
      const base = Math.floor(Math.random() * 9) + 3; // 3..11
      const add = Math.floor(Math.random() * 15) + 5;
      answer = base * base + add;
      prompt = `Nilai dari ${base}² + ${add} adalah...`;
    } else {
      // Tipe 4: Pola Bilangan / Aritmatika (Kelas 8)
      const start = Math.floor(Math.random() * 10) + 2;
      const diff = Math.floor(Math.random() * 6) + 3;
      const n1 = start;
      const n2 = start + diff;
      const n3 = start + diff * 2;
      answer = start + diff * 3;
      prompt = `Lanjutkan pola bilangan: ${n1}, ${n2}, ${n3}, ...`;
    }

    // Buat 3 pengecoh (distractor) yang masuk akal dan unik
    const choices = new Set([answer]);
    while (choices.size < 4) {
      const offset = (Math.floor(Math.random() * 9) + 1) * (Math.random() < 0.5 ? 1 : -1);
      const fake = answer + offset;
      if (fake !== answer) {
        choices.add(fake);
      }
    }

    // Acak urutan pilihan A, B, C, D
    const shuffled = Array.from(choices).sort(() => Math.random() - 0.5);
    const correctZoneId = shuffled.indexOf(answer);

    this.zones.forEach((z, idx) => {
      z.text = String(shuffled[idx]);
    });

    this.currentQuestion = {
      prompt,
      correctZoneId
    };
  }

  startNextRound() {
    this.currentRound++;
    if (this.currentRound > this.totalRounds) {
      this.endGame();
      return;
    }

    this.phase = 'QUESTION';
    this.phaseTimer = this.questionDuration;
    this.generateSMPMathQuestion(this.currentRound);

    for (const p of this.entities.values()) {
      p.lastRoundResult = null;
    }
  }

  evaluateAnswers() {
    this.phase = 'REVEAL';
    this.phaseTimer = this.revealDuration;

    const correctZone = this.zones[this.currentQuestion.correctZoneId];

    for (const p of this.entities.values()) {
      const inCorrectX = p.x >= correctZone.x && p.x <= correctZone.x + correctZone.w;
      const inCorrectY = p.y >= correctZone.y && p.y <= correctZone.y + correctZone.h;

      if (inCorrectX && inCorrectY) {
        p.score += 100;
        p.lastRoundResult = 'CORRECT';
        this.triggerHaptic(p.socketId, [40, 30, 90]);
      } else {
        p.lastRoundResult = 'WRONG';
        this.triggerHaptic(p.socketId, [150]);
      }

      const roomPlayer = this.room.players.get(p.token);
      if (roomPlayer) {
        roomPlayer.score = p.score;
      }
    }
  }

  onPlayerReconnect(player) {
    const entity = this.entities.get(player.token);
    if (entity) {
      entity.socketId = player.socketId;
    }
  }

  onPlayerInput(playerToken, inputData) {
    const entity = this.entities.get(playerToken);
    if (!entity) return;

    if (typeof inputData.dx === 'number' && typeof inputData.dy === 'number') {
      const mag = Math.hypot(inputData.dx, inputData.dy);
      if (mag > 1) {
        entity.input.dx = inputData.dx / mag;
        entity.input.dy = inputData.dy / mag;
      } else {
        entity.input.dx = inputData.dx;
        entity.input.dy = inputData.dy;
      }

      if (mag > 0.15) {
        entity.lastDir.dx = entity.input.dx / mag;
        entity.lastDir.dy = entity.input.dy / mag;
      }
    }

    if (inputData.dash && entity.dashCooldown <= 0) {
      entity.vx += entity.lastDir.dx * this.dashImpulse;
      entity.vy += entity.lastDir.dy * this.dashImpulse;
      entity.dashCooldown = this.dashCooldownDuration;
      entity.dashFlashTimer = 0.25;
      this.triggerHaptic(entity.socketId, [30]);
    }
  }

  onUpdate(dt) {
    this.phaseTimer -= dt;

    if (this.phase === 'QUESTION' && this.phaseTimer <= 0) {
      this.evaluateAnswers();
    } else if (this.phase === 'REVEAL' && this.phaseTimer <= 0) {
      this.startNextRound();
      return;
    }

    const entitiesList = Array.from(this.entities.values());
    const topWall = 110; // Batas bawah papan soal

    // Update pergerakan pemain
    for (const p of entitiesList) {
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.dashFlashTimer > 0) p.dashFlashTimer = Math.max(0, p.dashFlashTimer - dt);

      p.vx += p.input.dx * this.moveAcceleration * dt;
      p.vy += p.input.dy * this.moveAcceleration * dt;

      p.vx *= this.friction;
      p.vy *= this.friction;

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Pantulan dinding arena bermain
      if (p.x - p.radius < 0) {
        p.x = p.radius;
        p.vx = Math.abs(p.vx) * 0.7;
      } else if (p.x + p.radius > this.arenaWidth) {
        p.x = this.arenaWidth - p.radius;
        p.vx = -Math.abs(p.vx) * 0.7;
      }

      if (p.y - p.radius < topWall) {
        p.y = topWall + p.radius;
        p.vy = Math.abs(p.vy) * 0.7;
      } else if (p.y + p.radius > this.arenaHeight) {
        p.y = this.arenaHeight - p.radius;
        p.vy = -Math.abs(p.vy) * 0.7;
      }
    }

    // Tumbukan antar-pemain (saling dorong memperebutkan zona)
    for (let i = 0; i < entitiesList.length; i++) {
      for (let j = i + 1; j < entitiesList.length; j++) {
        const p1 = entitiesList[i];
        const p2 = entitiesList[j];

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy);
        const minDist = p1.radius + p2.radius;

        if (dist < minDist && dist > 0) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) / 2;

          p1.x -= nx * overlap;
          p1.y -= ny * overlap;
          p2.x += nx * overlap;
          p2.y += ny * overlap;

          const rvx = p2.vx - p1.vx;
          const rvy = p2.vy - p1.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            const restitution = 1.4;
            const impulse = -(1 + restitution) * velAlongNormal / 2;
            p1.vx -= impulse * nx;
            p1.vy -= impulse * ny;
            p2.vx += impulse * nx;
            p2.vy += impulse * ny;

            this.triggerHaptic(p1.socketId, [40]);
            this.triggerHaptic(p2.socketId, [40]);
          }
        }
      }
    }
  }

  getState() {
    return {
      arena: {
        width: this.arenaWidth,
        height: this.arenaHeight
      },
      round: this.currentRound,
      totalRounds: this.totalRounds,
      phase: this.phase,
      timeRemaining: Math.ceil(Math.max(0, this.phaseTimer)),
      question: this.currentQuestion.prompt,
      correctZoneId: this.phase === 'REVEAL' ? this.currentQuestion.correctZoneId : null,
      zones: this.zones,
      players: Array.from(this.entities.values()).map(p => ({
        token: p.token,
        name: p.name,
        color: p.color,
        x: Math.round(p.x * 10) / 10,
        y: Math.round(p.y * 10) / 10,
        vx: p.vx,
        vy: p.vy,
        radius: p.radius,
        score: p.score,
        isDashing: p.dashFlashTimer > 0,
        dashReady: p.dashCooldown <= 0,
        lastRoundResult: p.lastRoundResult
      }))
    };
  }

  endGame() {
    this.isRunning = false;

    const leaderboard = Array.from(this.entities.values())
      .map(p => ({
        token: p.token,
        name: p.name,
        color: p.color,
        score: p.score
      }))
      .sort((a, b) => b.score - a.score);

    if (this.onFinishCallback) {
      this.onFinishCallback(leaderboard);
    }
  }
}

module.exports = MathRushServer;