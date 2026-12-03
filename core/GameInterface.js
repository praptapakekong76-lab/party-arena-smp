class GameInterface {
  constructor(room, io) {
    this.room = room;
    this.io = io;
    this.isRunning = false;
    this.loopInterval = null;
    this.tickRate = 60; // 60 FPS
    this.lastTickTime = Date.now();
  }

  startLoop() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTickTime = Date.now();

    if (typeof this.onInit === 'function') {
      this.onInit();
    }

    const intervalMs = Math.floor(1000 / this.tickRate);
    this.loopInterval = setInterval(() => {
      if (!this.isRunning) return;

      const now = Date.now();
      const dt = Math.min((now - this.lastTickTime) / 1000, 0.1);
      this.lastTickTime = now;

      if (typeof this.onUpdate === 'function') {
        this.onUpdate(dt);
      }

      if (this.isRunning && typeof this.getState === 'function') {
        this.io.to(this.room.code).emit('game_state', {
          gameId: this.room.currentGameId,
          state: this.getState()
        });
      }
    }, intervalMs);
  }

  stopLoop() {
    this.isRunning = false;
    if (this.loopInterval) {
      clearInterval(this.loopInterval);
      this.loopInterval = null;
    }
  }

  triggerHaptic(socketId, pattern = [40]) {
    if (socketId && this.io) {
      this.io.to(socketId).emit('haptic_feedback', { pattern });
    }
  }

  onInit() {}
  onUpdate(dt) {}
  onPlayerInput(playerToken, inputData) {}
  onPlayerReconnect(player) {}
  getState() {
    return {};
  }
}

module.exports = GameInterface;