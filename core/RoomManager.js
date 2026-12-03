const crypto = require('crypto');

// Menghasilkan 30 warna kontras berbeda menggunakan spektrum HSL
function generatePlayerColors(count = 30) {
  const colors = [];
  for (let i = 0; i < count; i++) {
    const hue = Math.round((i * (360 / count)) % 360);
    const lightness = i % 2 === 0 ? 52 : 62;
    colors.push(`hsl(${hue}, 85%, ${lightness}%)`);
  }
  return colors;
}

const PLAYER_COLORS = generatePlayerColors(30);

class RoomManager {
  constructor(io, gameRegistry) {
    this.io = io;
    this.gameRegistry = gameRegistry;
    this.rooms = new Map();
    this.MAX_PLAYERS = 30;
  }

  generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    do {
      code = '';
      for (let i = 0; i < 4; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    } while (this.rooms.has(code));
    return code;
  }

  createRoom(hostSocketId) {
    const code = this.generateRoomCode();
    const room = {
      code,
      hostSocketId,
      state: 'LOBBY',
      currentGameId: null,
      activeGameInstance: null,
      players: new Map(),
      leaderboard: [],
      tournament: null
    };
    this.rooms.set(code, room);
    return room;
  }

  getRoom(code) {
    if (!code) return null;
    return this.rooms.get(code.toUpperCase());
  }

  getPlayerBySocket(socketId) {
    for (const room of this.rooms.values()) {
      for (const player of room.players.values()) {
        if (player.socketId === socketId) {
          return { room, player };
        }
      }
    }
    return null;
  }

  joinPlayer(roomCode, playerName, socketId, existingToken = null) {
    const room = this.getRoom(roomCode);
    if (!room) {
      return { error: 'Kode ruangan tidak ditemukan!' };
    }

    const cleanName = (playerName || 'Siswa').trim().substring(0, 14);

    // 1. Reconnection Check
    if (existingToken && room.players.has(existingToken)) {
      const existingPlayer = room.players.get(existingToken);
      existingPlayer.socketId = socketId;
      existingPlayer.connected = true;
      if (cleanName) existingPlayer.name = cleanName;

      this.broadcastLobbyUpdate(room);

      if (room.state === 'PLAYING' && room.activeGameInstance) {
        room.activeGameInstance.onPlayerReconnect(existingPlayer);
      }

      return { room, player: existingPlayer, isReconnect: true };
    }

    // 2. Cek batas 30 pemain
    if (room.state !== 'LOBBY') {
      return { error: 'Permainan sudah dimulai! Tunggu ronde berikutnya.' };
    }

    if (room.players.size >= this.MAX_PLAYERS) {
      return { error: `Ruangan sudah penuh (maksimal ${this.MAX_PLAYERS} pemain).` };
    }

    const usedColors = new Set(Array.from(room.players.values()).map(p => p.color));
    const availableColor = PLAYER_COLORS.find(c => !usedColors.has(c)) || PLAYER_COLORS[room.players.size % PLAYER_COLORS.length];

    const playerToken = crypto.randomUUID();
    const newPlayer = {
      token: playerToken,
      socketId,
      name: cleanName,
      color: availableColor,
      score: 0,
      connected: true
    };

    room.players.set(playerToken, newPlayer);
    this.broadcastLobbyUpdate(room);

    return { room, player: newPlayer, isReconnect: false };
  }

  handleDisconnect(socketId) {
    for (const [code, room] of this.rooms.entries()) {
      if (room.hostSocketId === socketId) {
        if (room.activeGameInstance) {
          room.activeGameInstance.stopLoop();
        }
        if (room.tournament && room.tournament.nextTimer) {
          clearTimeout(room.tournament.nextTimer);
        }
        this.io.to(code).emit('room_closed', { reason: 'Host menutup ruangan.' });
        this.rooms.delete(code);
        return;
      }
    }

    const found = this.getPlayerBySocket(socketId);
    if (found) {
      const { room, player } = found;
      player.connected = false;
      this.broadcastLobbyUpdate(room);
    }
  }

  broadcastLobbyUpdate(room) {
    const playerList = Array.from(room.players.values()).map(p => ({
      token: p.token,
      name: p.name,
      color: p.color,
      score: p.score,
      connected: p.connected
    }));

    this.io.to(room.code).emit('lobby_updated', {
      players: playerList,
      maxPlayers: this.MAX_PLAYERS,
      state: room.state
    });
  }

  startTournament(roomCode, totalRounds = 3) {
    const room = this.getRoom(roomCode);
    if (!room || room.players.size === 0) return;

    if (room.tournament && room.tournament.nextTimer) {
      clearTimeout(room.tournament.nextTimer);
    }

    const allGameIds = Object.keys(this.gameRegistry);
    const shuffled = [...allGameIds].sort(() => Math.random() - 0.5);
    const selectedQueue = shuffled.slice(0, Math.min(totalRounds, shuffled.length));

    const totalScores = new Map();
    for (const p of room.players.values()) {
      totalScores.set(p.token, 0);
      p.score = 0;
    }

    room.tournament = {
      active: true,
      currentIndex: 0,
      totalRounds: selectedQueue.length,
      gameQueue: selectedQueue,
      totalScores,
      nextTimer: null,
      isFinishingStage: false
    };

    this.launchTournamentStage(room);
  }

  launchTournamentStage(room) {
    if (!room || !room.tournament || !room.tournament.active) return;

    room.tournament.isFinishingStage = false;
    const idx = room.tournament.currentIndex;
    const gameId = room.tournament.gameQueue[idx];

    if (!gameId) {
      this.finishGame(room.code, []);
      return;
    }

    this.startGame(room.code, gameId, true);
  }

  startGame(roomCode, gameId, isTournamentStage = false) {
    const room = this.getRoom(roomCode);
    if (!room) return;

    if (!isTournamentStage) {
      if (room.tournament && room.tournament.nextTimer) {
        clearTimeout(room.tournament.nextTimer);
      }
      room.tournament = null;
    }

    const GameClass = this.gameRegistry[gameId];
    if (!GameClass) return;

    if (room.activeGameInstance) {
      room.activeGameInstance.stopLoop();
    }

    for (const player of room.players.values()) {
      player.score = 0;
    }

    room.state = 'PLAYING';
    room.currentGameId = gameId;

    const tournamentInfo = room.tournament
      ? {
          active: true,
          round: room.tournament.currentIndex + 1,
          totalRounds: room.tournament.totalRounds,
          gameQueue: room.tournament.gameQueue
        }
      : { active: false };

    let stageCompleted = false;
    const gameInstance = new GameClass(room, this.io, (roundLeaderboard) => {
      if (stageCompleted) return; // Cegah pemanggilan ganda
      stageCompleted = true;
      this.finishGame(room.code, roundLeaderboard || []);
    });

    room.activeGameInstance = gameInstance;
    gameInstance.startLoop();

    this.io.to(room.code).emit('state_changed', {
      state: 'PLAYING',
      gameId,
      tournament: tournamentInfo
    });
  }

  finishGame(roomCode, roundLeaderboard) {
    const room = this.getRoom(roomCode);
    if (!room) return;

    if (room.activeGameInstance) {
      room.activeGameInstance.stopLoop();
      room.activeGameInstance = null;
    }

    // Mode Turnamen
    if (room.tournament && room.tournament.active) {
      const t = room.tournament;
      if (t.isFinishingStage) return;
      t.isFinishingStage = true;

      for (const entry of roundLeaderboard) {
        const prevTotal = t.totalScores.get(entry.token) || 0;
        t.totalScores.set(entry.token, prevTotal + (entry.score || 0));
      }

      const cumulativeLeaderboard = Array.from(room.players.values())
        .map(p => {
          const roundEntry = roundLeaderboard.find(r => r.token === p.token);
          const roundScore = roundEntry ? roundEntry.score : 0;
          const totalScore = t.totalScores.get(p.token) || 0;
          return {
            token: p.token,
            name: p.name,
            color: p.color,
            roundScore,
            score: totalScore
          };
        })
        .sort((a, b) => b.score - a.score);

      room.leaderboard = cumulativeLeaderboard;

      const isLastRound = t.currentIndex + 1 >= t.totalRounds;

      if (!isLastRound) {
        const nextGameId = t.gameQueue[t.currentIndex + 1];
        room.state = 'TOURNAMENT_INTERMISSION';

        this.io.to(room.code).emit('state_changed', {
          state: 'TOURNAMENT_INTERMISSION',
          leaderboard: cumulativeLeaderboard,
          tournament: {
            active: true,
            round: t.currentIndex + 1,
            totalRounds: t.totalRounds,
            nextGameId,
            countdownSeconds: 6
          }
        });

        t.nextTimer = setTimeout(() => {
          if (this.rooms.has(room.code) && room.tournament && room.tournament.active) {
            t.currentIndex += 1;
            this.launchTournamentStage(room);
          }
        }, 6000);
        return;
      }

      // Babak terakhir selesai -> Pastikan state berubah ke LEADERBOARD (Peringkat 1)
      room.state = 'LEADERBOARD';
      this.io.to(room.code).emit('state_changed', {
        state: 'LEADERBOARD',
        leaderboard: cumulativeLeaderboard,
        tournament: {
          active: true,
          finished: true,
          totalRounds: t.totalRounds
        }
      });
      return;
    }

    // Mode Game Tunggal
    room.state = 'LEADERBOARD';
    room.leaderboard = roundLeaderboard;

    this.io.to(room.code).emit('state_changed', {
      state: 'LEADERBOARD',
      leaderboard: roundLeaderboard,
      tournament: { active: false }
    });
  }

  returnToLobby(roomCode) {
    const room = this.getRoom(roomCode);
    if (!room) return;

    if (room.activeGameInstance) {
      room.activeGameInstance.stopLoop();
      room.activeGameInstance = null;
    }

    if (room.tournament && room.tournament.nextTimer) {
      clearTimeout(room.tournament.nextTimer);
    }
    room.tournament = null;

    room.state = 'LOBBY';
    room.currentGameId = null;
    this.broadcastLobbyUpdate(room);

    this.io.to(room.code).emit('state_changed', {
      state: 'LOBBY'
    });
  }
}

module.exports = RoomManager;