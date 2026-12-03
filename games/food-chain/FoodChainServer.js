const GameInterface = require('../../core/GameInterface');

// Bank Rantai Makanan Ekosistem Kurikulum IPA SMP
const FOOD_CHAINS = [
  {
    ecosystem: 'EKOSISTEM SAWAH',
    chain: ['🌾 Padi', '???', '🐍 Ular', '🦅 Elang'],
    correct: { icon: '🐀', name: 'Tikus' },
    distractors: [
      { icon: '🐟', name: 'Ikan Hiu' },
      { icon: '🦁', name: 'Singa' },
      { icon: '🌵', name: 'Kaktus' }
    ]
  },
  {
    ecosystem: 'EKOSISTEM SAWAH',
    chain: ['🌾 Padi', '🦗 Belalang', '???', '🐍 Ular'],
    correct: { icon: '🐸', name: 'Katak' },
    distractors: [
      { icon: '🐇', name: 'Kelinci' },
      { icon: '🦈', name: 'Hiu' },
      { icon: '🍄', name: 'Jamur' }
    ]
  },
  {
    ecosystem: 'EKOSISTEM LAUT',
    chain: ['🦠 Fitoplankton', '🦐 Udang Kecil', '???', '🦈 Hiu'],
    correct: { icon: '🐟', name: 'Ikan Tongkol' },
    distractors: [
      { icon: '🦗', name: 'Belalang' },
      { icon: '🐐', name: 'Kambing' },
      { icon: '🦅', name: 'Elang' }
    ]
  },
  {
    ecosystem: 'EKOSISTEM HUTAN',
    chain: ['🌿 Rumput', '🐇 Kelinci', '???', '🐅 Harimau'],
    correct: { icon: '🦊', name: 'Rubah / Serigala' },
    distractors: [
      { icon: '🐌', name: 'Siput' },
      { icon: '🐳', name: 'Paus' },
      { icon: '🌾', name: 'Padi' }
    ]
  },
  {
    ecosystem: 'EKOSISTEM KEBUN',
    chain: ['🥬 Sawi', '🐛 Ulat', '???', '🦉 Burung Hantu'],
    correct: { icon: '🐦', name: 'Burung Pipit' },
    distractors: [
      { icon: '🐊', name: 'Buaya' },
      { icon: '🦓', name: 'Zebra' },
      { icon: '🦐', name: 'Udang' }
    ]
  },
  {
    ecosystem: 'EKOSISTEM SAVANA',
    chain: ['🌱 Rumput Savana', '???', '🦁 Singa', '🦠 Bakteri Pengurai'],
    correct: { icon: '🦓', name: 'Zebra' },
    distractors: [
      { icon: '🐸', name: 'Katak' },
      { icon: '🐟', name: 'Ikan' },
      { icon: '🦉', name: 'Burung Hantu' }
    ]
  },
  {
    ecosystem: 'EKOSISTEM SUNGAI',
    chain: ['🌿 Lumut', '???', '🐟 Ikan Gabus', '🐊 Buaya'],
    correct: { icon: '🐟', name: 'Ikan Kecil' },
    distractors: [
      { icon: '🦅', name: 'Elang' },
      { icon: '🐀', name: 'Tikus' },
      { icon: '🐅', name: 'Harimau' }
    ]
  }
];

class FoodChainServer extends GameInterface {
  constructor(room, io, onFinishCallback) {
    super(room, io);
    this.onFinishCallback = onFinishCallback;

    this.arenaWidth = 1200;
    this.arenaHeight = 700;

    // Konfigurasi Ronde
    this.totalRounds = 7;
    this.currentRound = 0;
    this.roundDuration = 13;
    this.roundTimer = this.roundDuration;

    // Fisika Pemain (Ramping untuk kapasitas hingga 30 siswa)
    this.playerRadius = 18;
    this.moveSpeed = 330;
    this.dashSpeed = 760;
    this.dashDuration = 0.16;
    this.dashCooldown = 1.1;

    this.playersData = new Map();
    this.organisms = [];
    this.currentQuestion = null;
    this.usedIndices = new Set();
  }

  onInit() {
    this.currentRound = 0;
    this.playersData.clear();
    this.usedIndices.clear();

    const playersArray = Array.from(this.room.players.values());
    const count = playersArray.length;

    playersArray.forEach((player, index) => {
      const angle = (index / Math.max(1, count)) * Math.PI * 2;
      const spawnDist = count > 12 ? 210 : 140;

      this.playersData.set(player.token, {
        token: player.token,
        socketId: player.socketId,
        name: player.name,
        color: player.color,
        score: 0,
        x: this.arenaWidth / 2 + Math.cos(angle) * spawnDist,
        y: this.arenaHeight / 2 + 40 + Math.sin(angle) * spawnDist,
        vx: 0,
        vy: 0,
        inputDx: 0,
        inputDy: 0,
        dashTimer: 0,
        cooldownTimer: 0,
        stunTimer: 0,
        solvedThisRound: false
      });
    });

    this.startNextRound();
  }

  startNextRound() {
    this.currentRound += 1;
    if (this.currentRound > this.totalRounds) {
      this.endGame();
      return;
    }

    this.roundTimer = this.roundDuration;

    for (const p of this.playersData.values()) {
      p.solvedThisRound = false;
      p.stunTimer = 0;
    }

    let candidates = FOOD_CHAINS.map((_, idx) => idx).filter(i => !this.usedIndices.has(i));
    if (candidates.length === 0) {
      this.usedIndices.clear();
      candidates = FOOD_CHAINS.map((_, idx) => idx);
    }
    const chosenIdx = candidates[Math.floor(Math.random() * candidates.length)];
    this.usedIndices.add(chosenIdx);
    this.currentQuestion = FOOD_CHAINS[chosenIdx];

    const pool = [
      { ...this.currentQuestion.correct, isCorrect: true },
      { ...this.currentQuestion.correct, isCorrect: true },
      ...this.currentQuestion.distractors.map(d => ({ ...d, isCorrect: false })),
      { ...this.currentQuestion.distractors[0], isCorrect: false }
    ].sort(() => Math.random() - 0.5);

    this.organisms = pool.map((item, idx) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 75 + Math.random() * 55;
      return {
        id: `org_${this.currentRound}_${idx}`,
        icon: item.icon,
        name: item.name,
        isCorrect: item.isCorrect,
        radius: 34,
        x: 160 + Math.random() * (this.arenaWidth - 320),
        y: 190 + Math.random() * (this.arenaHeight - 270),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed
      };
    });
  }

  onPlayerInput(playerToken, inputData) {
    const pData = this.playersData.get(playerToken);
    if (!pData) return;

    if (typeof inputData.dx === 'number' && typeof inputData.dy === 'number') {
      const mag = Math.hypot(inputData.dx, inputData.dy);
      if (mag > 1) {
        pData.inputDx = inputData.dx / mag;
        pData.inputDy = inputData.dy / mag;
      } else {
        pData.inputDx = inputData.dx;
        pData.inputDy = inputData.dy;
      }
    }

    if (inputData.dash && pData.cooldownTimer <= 0 && pData.dashTimer <= 0 && pData.stunTimer <= 0) {
      pData.dashTimer = this.dashDuration;
      pData.cooldownTimer = this.dashCooldown;

      let dirX = pData.inputDx;
      let dirY = pData.inputDy;
      const mag = Math.hypot(dirX, dirY);
      if (mag < 0.1) {
        dirX = 0;
        dirY = -1;
      } else {
        dirX /= mag;
        dirY /= mag;
      }

      pData.vx = dirX * this.dashSpeed;
      pData.vy = dirY * this.dashSpeed;
      this.triggerHaptic(pData.socketId, [30]);
    }
  }

  onUpdate(dt) {
    this.roundTimer -= dt;
    if (this.roundTimer <= 0) {
      this.startNextRound();
      return;
    }

    const players = Array.from(this.playersData.values());

    const minY = 155;
    const maxY = this.arenaHeight - 45;
    const minX = 50;
    const maxX = this.arenaWidth - 50;

    for (const org of this.organisms) {
      org.x += org.vx * dt;
      org.y += org.vy * dt;

      if (org.x - org.radius < minX) {
        org.x = minX + org.radius;
        org.vx = Math.abs(org.vx);
      } else if (org.x + org.radius > maxX) {
        org.x = maxX - org.radius;
        org.vx = -Math.abs(org.vx);
      }

      if (org.y - org.radius < minY) {
        org.y = minY + org.radius;
        org.vy = Math.abs(org.vy);
      } else if (org.y + org.radius > maxY) {
        org.y = maxY - org.radius;
        org.vy = -Math.abs(org.vy);
      }
    }

    for (const p of players) {
      if (p.cooldownTimer > 0) p.cooldownTimer = Math.max(0, p.cooldownTimer - dt);
      if (p.stunTimer > 0) p.stunTimer = Math.max(0, p.stunTimer - dt);

      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
      } else if (p.stunTimer <= 0) {
        p.vx = p.inputDx * this.moveSpeed;
        p.vy = p.inputDy * this.moveSpeed;
      } else {
        p.vx *= 0.9;
        p.vy *= 0.9;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.x = Math.max(this.playerRadius + 16, Math.min(this.arenaWidth - this.playerRadius - 16, p.x));
      p.y = Math.max(145 + this.playerRadius, Math.min(this.arenaHeight - this.playerRadius - 16, p.y));

      if (!p.solvedThisRound && p.stunTimer <= 0) {
        for (const org of this.organisms) {
          const dist = Math.hypot(p.x - org.x, p.y - org.y);
          if (dist < this.playerRadius + org.radius) {
            if (org.isCorrect) {
              p.solvedThisRound = true;
              p.score += 100;
              const roomPlayer = this.room.players.get(p.token);
              if (roomPlayer) roomPlayer.score = p.score;

              this.triggerHaptic(p.socketId, [40, 30, 80]);
            } else {
              p.stunTimer = 0.85;
              p.score = Math.max(0, p.score - 25);
              const roomPlayer = this.room.players.get(p.token);
              if (roomPlayer) roomPlayer.score = p.score;

              const angle = Math.atan2(p.y - org.y, p.x - org.x);
              p.vx = Math.cos(angle) * 420;
              p.vy = Math.sin(angle) * 420;
              this.triggerHaptic(p.socketId, [140]);
            }
            break;
          }
        }
      }
    }

    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const p1 = players[i];
        const p2 = players[j];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy);
        const minDist = this.playerRadius * 2;

        if (dist > 0 && dist < minDist) {
          const overlap = (minDist - dist) / 2;
          const nx = dx / dist;
          const ny = dy / dist;

          p1.x -= nx * overlap;
          p1.y -= ny * overlap;
          p2.x += nx * overlap;
          p2.y += ny * overlap;
        }
      }
    }

    if (players.length > 0 && players.every(p => p.solvedThisRound) && this.roundTimer > 1.5) {
      this.roundTimer = 1.5;
    }
  }

  getState() {
    const totalSecondsLeft = Math.max(
      0,
      Math.ceil((this.totalRounds - this.currentRound) * this.roundDuration + this.roundTimer)
    );

    return {
      arena: {
        width: this.arenaWidth,
        height: this.arenaHeight
      },
      timeRemaining: totalSecondsLeft,
      round: this.currentRound,
      totalRounds: this.totalRounds,
      roundTimer: Math.ceil(this.roundTimer),
      ecosystem: this.currentQuestion ? this.currentQuestion.ecosystem : '',
      chain: this.currentQuestion ? this.currentQuestion.chain : [],
      organisms: this.organisms.map(o => ({
        id: o.id,
        icon: o.icon,
        name: o.name,
        radius: o.radius,
        x: Math.round(o.x),
        y: Math.round(o.y)
      })),
      players: Array.from(this.playersData.values()).map(p => ({
        token: p.token,
        name: p.name,
        color: p.color,
        score: p.score,
        x: Math.round(p.x),
        y: Math.round(p.y),
        radius: this.playerRadius,
        isDashing: p.dashTimer > 0,
        isStunned: p.stunTimer > 0,
        solvedThisRound: p.solvedThisRound
      }))
    };
  }

  endGame() {
    this.isRunning = false;

    const leaderboard = Array.from(this.playersData.values())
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

module.exports = FoodChainServer;