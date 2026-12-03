const GameInterface = require('../../core/GameInterface');

class ArenaBumpServer extends GameInterface {
  constructor(room, io, onFinishCallback) {
    super(room, io);
    this.onFinishCallback = onFinishCallback;

    // Dimensi virtual arena (akan di-scale otomatis oleh layar Host)
    this.arenaWidth = 1200;
    this.arenaHeight = 700;

    // Konfigurasi Gameplay
    this.duration = 60; // 60 detik
    this.timeRemaining = this.duration;
    this.playerRadius = 28;
    this.coinRadius = 15;
    this.maxCoins = 6;

    // Fisika Gerakan & Dash
    this.moveAcceleration = 1800;
    this.friction = 0.88; // Gesekan agar gerakan terasa mulus (licin terkendali)
    this.dashImpulse = 850;
    this.dashCooldownDuration = 1.5; // 1.5 detik cooldown dash

    // Entitas Game
    this.entities = new Map(); // key: playerToken
    this.coins = [];
    this.coinIdCounter = 0;
  }

  onInit() {
    this.timeRemaining = this.duration;
    this.entities.clear();
    this.coins = [];

    // Tempatkan pemain dalam formasi melingkar di tengah arena
    const playersArray = Array.from(this.room.players.values());
    const count = playersArray.length;
    const centerX = this.arenaWidth / 2;
    const centerY = this.arenaHeight / 2;
    const spawnRadius = Math.min(this.arenaWidth, this.arenaHeight) * 0.28;

    playersArray.forEach((player, index) => {
      const angle = (index / count) * Math.PI * 2;
      const startX = count === 1 ? centerX : centerX + Math.cos(angle) * spawnRadius;
      const startY = count === 1 ? centerY : centerY + Math.sin(angle) * spawnRadius;

      this.entities.set(player.token, {
        token: player.token,
        socketId: player.socketId,
        name: player.name,
        color: player.color,
        x: startX,
        y: startY,
        vx: 0,
        vy: 0,
        radius: this.playerRadius,
        score: 0,
        input: { dx: 0, dy: 0 },
        lastDir: { dx: Math.cos(angle), dy: Math.sin(angle) },
        dashCooldown: 0,
        dashFlashTimer: 0
      });
    });

    // Munculkan koin awal
    for (let i = 0; i < this.maxCoins; i++) {
      this.spawnCoin();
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

    // Update vektor analog (-1.0 sampai 1.0)
    if (typeof inputData.dx === 'number' && typeof inputData.dy === 'number') {
      // Normalisasi jika panjang vektor > 1 (mencegah kecurangan gerak diagonal lebih cepat)
      const mag = Math.hypot(inputData.dx, inputData.dy);
      if (mag > 1) {
        entity.input.dx = inputData.dx / mag;
        entity.input.dy = inputData.dy / mag;
      } else {
        entity.input.dx = inputData.dx;
        entity.input.dy = inputData.dy;
      }

      // Simpan arah terakhir untuk arah Dash saat analog dilepas
      if (mag > 0.15) {
        entity.lastDir.dx = entity.input.dx / mag;
        entity.lastDir.dy = entity.input.dy / mag;
      }
    }

    // Eksekusi Dash jika tombol aksi ditekan dan cooldown sudah 0
    if (inputData.dash && entity.dashCooldown <= 0) {
      entity.vx += entity.lastDir.dx * this.dashImpulse;
      entity.vy += entity.lastDir.dy * this.dashImpulse;
      entity.dashCooldown = this.dashCooldownDuration;
      entity.dashFlashTimer = 0.25; // Efek visual kilau selama 0.25 detik
      this.triggerHaptic(entity.socketId, [30]);
    }
  }

  spawnCoin() {
    const margin = 60;
    const isGolden = Math.random() < 0.2; // 20% peluang bintang emas bernilai 3 poin
    this.coins.push({
      id: ++this.coinIdCounter,
      x: margin + Math.random() * (this.arenaWidth - margin * 2),
      y: margin + Math.random() * (this.arenaHeight - margin * 2),
      radius: isGolden ? this.coinRadius + 4 : this.coinRadius,
      value: isGolden ? 3 : 1,
      type: isGolden ? 'star' : 'coin',
      spawnTime: Date.now()
    });
  }

  onUpdate(dt) {
    // 1. Update Timer
    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.endRound();
      return;
    }

    const entitiesList = Array.from(this.entities.values());

    // 2. Update Fisika & Posisi Setiap Pemain
    for (const p of entitiesList) {
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.dashFlashTimer > 0) p.dashFlashTimer = Math.max(0, p.dashFlashTimer - dt);

      // Terapkan akselerasi dari analog
      p.vx += p.input.dx * this.moveAcceleration * dt;
      p.vy += p.input.dy * this.moveAcceleration * dt;

      // Terapkan gesekan (friction)
      p.vx *= this.friction;
      p.vy *= this.friction;

      // Update koordinat posisi
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Pantulan dinding arena
      if (p.x - p.radius < 0) {
        p.x = p.radius;
        p.vx = Math.abs(p.vx) * 0.7;
      } else if (p.x + p.radius > this.arenaWidth) {
        p.x = this.arenaWidth - p.radius;
        p.vx = -Math.abs(p.vx) * 0.7;
      }

      if (p.y - p.radius < 0) {
        p.y = p.radius;
        p.vy = Math.abs(p.vy) * 0.7;
      } else if (p.y + p.radius > this.arenaHeight) {
        p.y = this.arenaHeight - p.radius;
        p.vy = -Math.abs(p.vy) * 0.7;
      }
    }

    // 3. Deteksi Tumbukan Antar-Pemain (Player vs Player Bump)
    for (let i = 0; i < entitiesList.length; i++) {
      for (let j = i + 1; j < entitiesList.length; j++) {
        const p1 = entitiesList[i];
        const p2 = entitiesList[j];

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy);
        const minDist = p1.radius + p2.radius;

        if (dist < minDist && dist > 0) {
          // Normal vektor tabrakan
          const nx = dx / dist;
          const ny = dy / dist;

          // Pisahkan agar tidak saling menempel
          const overlap = (minDist - dist) / 2;
          p1.x -= nx * overlap;
          p1.y -= ny * overlap;
          p2.x += nx * overlap;
          p2.y += ny * overlap;

          // Transfer momentum elastis (dorongan kuat)
          const rvx = p2.vx - p1.vx;
          const rvy = p2.vy - p1.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          // Hanya pantulkan jika kedua objek saling mendekat
          if (velAlongNormal < 0) {
            const restitution = 1.35; // Efek membal lebih kuat agar seru saling dorong
            const impulse = -(1 + restitution) * velAlongNormal / 2;

            const impulseX = impulse * nx;
            const impulseY = impulse * ny;

            p1.vx -= impulseX;
            p1.vy -= impulseY;
            p2.vx += impulseX;
            p2.vy += impulseY;

            // Getarkan HP kedua pemain saat bertabrakan
            this.triggerHaptic(p1.socketId, [45]);
            this.triggerHaptic(p2.socketId, [45]);
          }
        }
      }
    }

    // 4. Deteksi Pengambilan Koin / Bintang
    for (const p of entitiesList) {
      for (let i = this.coins.length - 1; i >= 0; i--) {
        const coin = this.coins[i];
        const dist = Math.hypot(p.x - coin.x, p.y - coin.y);

        if (dist < p.radius + coin.radius) {
          p.score += coin.value;

          // Sinkronkan skor ke object player di RoomManager
          const roomPlayer = this.room.players.get(p.token);
          if (roomPlayer) {
            roomPlayer.score = p.score;
          }

          // Getaran berbeda untuk koin biasa vs bintang emas
          if (coin.type === 'star') {
            this.triggerHaptic(p.socketId, [40, 30, 80]);
          } else {
            this.triggerHaptic(p.socketId, [35]);
          }

          this.coins.splice(i, 1);
          this.spawnCoin();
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
      timeRemaining: Math.ceil(this.timeRemaining),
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
        dashReady: p.dashCooldown <= 0
      })),
      coins: this.coins
    };
  }

  endRound() {
    this.isRunning = false;

    // Urutkan skor dari tertinggi ke terendah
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

module.exports = ArenaBumpServer;