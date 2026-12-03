const GameInterface = require('../../core/GameInterface');

// Bobot 5-bit biner standar (dari MSB ke LSB)
const BIT_WEIGHTS = [16, 8, 4, 2, 1];

class BinaryGateServer extends GameInterface {
  constructor(room, io, onFinishCallback) {
    super(room, io);
    this.onFinishCallback = onFinishCallback;

    this.arenaWidth = 1200;
    this.arenaHeight = 700;

    // Konfigurasi Permainan
    this.duration = 75; // 75 detik adu cepat konversi biner
    this.timeRemaining = this.duration;

    this.playersData = new Map(); // key: playerToken
  }

  // Menghasilkan angka target desimal (1..31) yang berbeda dari target sebelumnya
  generateTargetNumber(pData) {
    // Jika pemain baru menyelesaikan < 2 gerbang, gunakan angka 4-bit (1..15) dulu sebagai pemanasan
    const maxVal = pData.gatesSolved < 2 ? 15 : 31;
    let nextTarget = Math.floor(Math.random() * maxVal) + 1;

    while (nextTarget === pData.targetNumber) {
      nextTarget = Math.floor(Math.random() * maxVal) + 1;
    }

    pData.targetNumber = nextTarget;
    pData.bits = [0, 0, 0, 0, 0]; // Reset semua sakelar ke 0
    this.syncPlayerController(pData);
  }

  calculateCurrentSum(bits) {
    let total = 0;
    for (let i = 0; i < BIT_WEIGHTS.length; i++) {
      if (bits[i] === 1) {
        total += BIT_WEIGHTS[i];
      }
    }
    return total;
  }

  syncPlayerController(pData) {
    if (!pData.socketId) return;

    this.io.to(pData.socketId).emit('binary_sync_controller', {
      targetNumber: pData.targetNumber,
      bits: pData.bits,
      weights: BIT_WEIGHTS,
      gatesSolved: pData.gatesSolved
    });
  }

  onInit() {
    this.timeRemaining = this.duration;
    this.playersData.clear();

    for (const player of this.room.players.values()) {
      const pData = {
        token: player.token,
        socketId: player.socketId,
        name: player.name,
        color: player.color,
        score: 0,
        gatesSolved: 0,
        targetNumber: 0,
        bits: [0, 0, 0, 0, 0],
        flashTimer: 0
      };

      this.playersData.set(player.token, pData);
      this.generateTargetNumber(pData);
    }
  }

  onPlayerReconnect(player) {
    const pData = this.playersData.get(player.token);
    if (pData) {
      pData.socketId = player.socketId;
      this.syncPlayerController(pData);
    }
  }

  onPlayerInput(playerToken, inputData) {
    const pData = this.playersData.get(playerToken);
    if (!pData) return;

    // Pemain mengetuk salah satu sakelar bit (indeks 0..4)
    if (typeof inputData.toggleBit === 'number') {
      const idx = inputData.toggleBit;
      if (idx >= 0 && idx < BIT_WEIGHTS.length) {
        pData.bits[idx] = pData.bits[idx] === 1 ? 0 : 1;
        this.triggerHaptic(pData.socketId, [25]);

        const currentSum = this.calculateCurrentSum(pData.bits);

        // Cek apakah jumlah biner saat ini sudah sama dengan target desimal
        if (currentSum === pData.targetNumber) {
          pData.score += 100;
          pData.gatesSolved += 1;
          pData.flashTimer = 1.1;

          const roomPlayer = this.room.players.get(pData.token);
          if (roomPlayer) {
            roomPlayer.score = pData.score;
          }

          this.triggerHaptic(pData.socketId, [40, 30, 90]);
          if (pData.socketId) {
            this.io.to(pData.socketId).emit('binary_gate_unlocked', {
              solvedNumber: pData.targetNumber
            });
          }

          // Langsung berikan tantangan angka target baru
          this.generateTargetNumber(pData);
          return;
        }

        this.syncPlayerController(pData);
      }
    }
  }

  onUpdate(dt) {
    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.endGame();
      return;
    }

    for (const p of this.playersData.values()) {
      if (p.flashTimer > 0) {
        p.flashTimer = Math.max(0, p.flashTimer - dt);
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
      weights: BIT_WEIGHTS,
      players: Array.from(this.playersData.values()).map(p => ({
        token: p.token,
        name: p.name,
        color: p.color,
        score: p.score,
        gatesSolved: p.gatesSolved,
        targetNumber: p.targetNumber,
        bits: p.bits,
        isUnlockedFlash: p.flashTimer > 0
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

module.exports = BinaryGateServer;