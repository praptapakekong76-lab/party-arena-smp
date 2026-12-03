const GameInterface = require('../../core/GameInterface');

// 8 Titik Koordinat Wilayah Utama Nusantara pada Canvas (1200x700)
const NUSANTARA_REGIONS = [
  { id: 'sumatra', name: 'SUMATRA', x: 175, y: 315, radius: 68, color: '#ef4444' },
  { id: 'jawa', name: 'JAWA', x: 375, y: 545, radius: 65, color: '#3b82f6' },
  { id: 'kalimantan', name: 'KALIMANTAN', x: 475, y: 310, radius: 75, color: '#10b981' },
  { id: 'sulawesi', name: 'SULAWESI', x: 685, y: 365, radius: 65, color: '#f59e0b' },
  { id: 'bali_nusa', name: 'BALI & NUSA TENGGARA', x: 605, y: 575, radius: 65, color: '#ec4899' },
  { id: 'maluku', name: 'MALUKU', x: 865, y: 390, radius: 62, color: '#8b5cf6' },
  { id: 'papua', name: 'PAPUA', x: 1055, y: 455, radius: 78, color: '#06b6d4' },
  { id: 'selat_sunda', name: 'SELAT SUNDA', x: 255, y: 485, radius: 52, color: '#eab308' }
];

// Bank Soal IPS SMP (Geografi & Sejarah Nusantara)
const IPS_QUEST_BANK = [
  {
    category: 'SEJARAH NUSANTARA',
    clue: 'Pusat Kerajaan Sriwijaya sebagai kerajaan maritim terbesar di Nusantara berada di pulau...',
    targetRegionId: 'sumatra'
  },
  {
    category: 'GEOGRAFI INDONESIA',
    clue: 'Danau vulkanik terbesar di Indonesia (Danau Toba) terletak di pulau...',
    targetRegionId: 'sumatra'
  },
  {
    category: 'SEJARAH NUSANTARA',
    clue: 'Kerajaan Majapahit mencapai puncak kejayaan di bawah Raja Hayam Wuruk dan Patih Gajah Mada di pulau...',
    targetRegionId: 'jawa'
  },
  {
    category: 'SEJARAH KEMERDEKAAN',
    clue: 'Peristiwa Rengasdengklok dan pembacaan teks Proklamasi Kemerdekaan RI terjadi di pulau...',
    targetRegionId: 'jawa'
  },
  {
    category: 'SEJARAH NUSANTARA',
    clue: 'Kerajaan Hindu tertua di Indonesia (Kerajaan Kutai) dengan peninggalan prasasti Yupa berada di...',
    targetRegionId: 'kalimantan'
  },
  {
    category: 'GEOGRAFI EKONOMI',
    clue: 'Pulau terluas ketiga di dunia yang menjadi lokasi Ibu Kota Nusantara (IKN) adalah...',
    targetRegionId: 'kalimantan'
  },
  {
    category: 'SEJARAH NUSANTARA',
    clue: 'Kerajaan Gowa-Tallo yang dipimpin oleh Sultan Hasanuddin ("Ayam Jantan dari Timur") berpusat di...',
    targetRegionId: 'sulawesi'
  },
  {
    category: 'GEOGRAFI INDONESIA',
    clue: 'Pulau berbentuk huruf "K" yang termasuk dalam wilayah fauna peralihan (Garis Wallace–Weber) adalah...',
    targetRegionId: 'sulawesi'
  },
  {
    category: 'GEOGRAFI & BUDAYA',
    clue: 'Habitat asli hewan purba Komodo serta lokasi Gunung Rinjani berada di gugusan kepulauan...',
    targetRegionId: 'bali_nusa'
  },
  {
    category: 'SEJARAH KOLONIAL',
    clue: 'Kepulauan penghasil rempah-rempah (cengkih dan pala) yang menjadi pusat perlawanan Pattimura adalah...',
    targetRegionId: 'maluku'
  },
  {
    category: 'GEOGRAFI INDONESIA',
    clue: 'Puncak tertinggi di Indonesia (Puncak Jaya) yang memiliki salju abadi berada di pulau...',
    targetRegionId: 'papua'
  },
  {
    category: 'GEOGRAFI MARITIM',
    clue: 'Perairan sempit yang memisahkan Pulau Jawa dan Pulau Sumatra serta menjadi lokasi Gunung Anak Krakatau adalah...',
    targetRegionId: 'selat_sunda'
  }
];

class NusantaraQuestServer extends GameInterface {
  constructor(room, io, onFinishCallback) {
    super(room, io);
    this.onFinishCallback = onFinishCallback;

    this.arenaWidth = 1200;
    this.arenaHeight = 700;
    this.topHUDHeight = 115;

    // Konfigurasi Ronde
    this.totalRounds = 7;
    this.currentRound = 0;
    this.questionDuration = 11; // 11 detik menuju pulau target
    this.revealDuration = 3.5;  // 3.5 detik pengumuman wilayah
    this.phase = 'QUESTION';    // 'QUESTION' | 'REVEAL'
    this.phaseTimer = this.questionDuration;

    // Fisika Karakter
    this.playerRadius = 24;
    this.moveAcceleration = 1850;
    this.friction = 0.87;
    this.dashImpulse = 850;
    this.dashCooldownDuration = 1.4;

    this.questsPool = [];
    this.currentQuest = null;
    this.entities = new Map();
  }

  onInit() {
    this.currentRound = 0;
    this.entities.clear();

    // Acak 7 soal dari bank IPS
    this.questsPool = [...IPS_QUEST_BANK]
      .sort(() => Math.random() - 0.5)
      .slice(0, this.totalRounds);

    const playersArray = Array.from(this.room.players.values());
    const count = playersArray.length;
    const centerX = this.arenaWidth / 2;
    const centerY = this.topHUDHeight + (this.arenaHeight - this.topHUDHeight) / 2;

    playersArray.forEach((player, index) => {
      const angle = (index / count) * Math.PI * 2;
      const offset = count === 1 ? 0 : 75;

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

  startNextRound() {
    this.currentRound++;
    if (this.currentRound > this.totalRounds || this.questsPool.length === 0) {
      this.endGame();
      return;
    }

    this.currentQuest = this.questsPool[this.currentRound - 1];
    this.phase = 'QUESTION';
    this.phaseTimer = this.questionDuration;

    for (const p of this.entities.values()) {
      p.lastRoundResult = null;
    }
  }

  evaluatePositions() {
    this.phase = 'REVEAL';
    this.phaseTimer = this.revealDuration;

    const targetRegion = NUSANTARA_REGIONS.find(r => r.id === this.currentQuest.targetRegionId);
    if (!targetRegion) return;

    for (const p of this.entities.values()) {
      const distToTarget = Math.hypot(p.x - targetRegion.x, p.y - targetRegion.y);

      // Pemain dianggap berada di wilayah jika pusat tubuhnya masuk ke dalam radius wilayah (+ toleransi 12px)
      if (distToTarget <= targetRegion.radius + 12) {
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
      this.evaluatePositions();
    } else if (this.phase === 'REVEAL' && this.phaseTimer <= 0) {
      this.startNextRound();
      return;
    }

    const entitiesList = Array.from(this.entities.values());
    const topWall = this.topHUDHeight;

    for (const p of entitiesList) {
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.dashFlashTimer > 0) p.dashFlashTimer = Math.max(0, p.dashFlashTimer - dt);

      p.vx += p.input.dx * this.moveAcceleration * dt;
      p.vy += p.input.dy * this.moveAcceleration * dt;

      p.vx *= this.friction;
      p.vy *= this.friction;

      p.x += p.vx * dt;
      p.y += p.vy * dt;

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

    // Tumbukan antar-pemain (rebutan posisi pulau)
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
        height: this.arenaHeight,
        topHUDHeight: this.topHUDHeight
      },
      round: this.currentRound,
      totalRounds: this.totalRounds,
      phase: this.phase,
      timeRemaining: Math.ceil(Math.max(0, this.phaseTimer)),
      category: this.currentQuest ? this.currentQuest.category : '',
      clue: this.currentQuest ? this.currentQuest.clue : '',
      targetRegionId: this.phase === 'REVEAL' && this.currentQuest ? this.currentQuest.targetRegionId : null,
      regions: NUSANTARA_REGIONS,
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

module.exports = NusantaraQuestServer;