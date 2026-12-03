const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const os = require('os');
const QRCode = require('qrcode');

const RoomManager = require('./core/RoomManager');
const ArenaBumpServer = require('./games/arena-bump/ArenaBumpServer');
const MathRushServer = require('./games/math-rush/MathRushServer');
const ChemLabServer = require('./games/chem-lab/ChemLabServer');
const QuizBattleServer = require('./games/quiz-battle/QuizBattleServer');
const NusantaraQuestServer = require('./games/nusantara-quest/NusantaraQuestServer');
const WordScrambleServer = require('./games/word-scramble/WordScrambleServer');
const BinaryGateServer = require('./games/binary-gate/BinaryGateServer');
const FoodChainServer = require('./games/food-chain/FoodChainServer');
const BattleRoyaleServer = require('./games/battle-royale/BattleRoyaleServer');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;

// Registrasi daftar 9 mini-game
const gameRegistry = {
  'battle-royale': BattleRoyaleServer,
  'arena-bump': ArenaBumpServer,
  'math-rush': MathRushServer,
  'chem-lab': ChemLabServer,
  'quiz-battle': QuizBattleServer,
  'nusantara-quest': NusantaraQuestServer,
  'word-scramble': WordScrambleServer,
  'binary-gate': BinaryGateServer,
  'food-chain': FoodChainServer
};

const roomManager = new RoomManager(io, gameRegistry);

function getLocalIPAddress() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

app.use('/host', express.static(path.join(__dirname, 'public/host')));
app.use('/play', express.static(path.join(__dirname, 'public/play')));

app.get('/', (req, res) => {
  res.redirect('/host');
});

app.get('/api/qrcode', async (req, res) => {
  const { room } = req.query;
  if (!room) return res.status(400).json({ error: 'Room code wajib diisi' });

  const hostHeader = req.get('host') || `localhost:${PORT}`;
  const isLocal = hostHeader.includes('localhost') || hostHeader.includes('127.0.0.1');
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const baseUrl = isLocal ? `http://${getLocalIPAddress()}:${PORT}` : `${protocol}://${hostHeader}`;

  const joinUrl = `${baseUrl}/play?room=${room.toUpperCase()}`;

  try {
    const qrDataUrl = await QRCode.toDataURL(joinUrl, {
      width: 300,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    });
    res.json({ qrDataUrl, joinUrl });
  } catch (err) {
    res.status(500).json({ error: 'Gagal membuat QR Code' });
  }
});

io.on('connection', (socket) => {
  socket.on('host_create_room', () => {
    const room = roomManager.createRoom(socket.id);
    socket.join(room.code);
    socket.emit('room_created', {
      code: room.code
    });
  });

  socket.on('host_start_game', ({ roomCode, gameId }) => {
    const room = roomManager.getRoom(roomCode);
    if (room && room.hostSocketId === socket.id) {
      roomManager.startGame(roomCode, gameId || 'battle-royale', false);
    }
  });

  socket.on('host_start_tournament', ({ roomCode }) => {
    const room = roomManager.getRoom(roomCode);
    if (room && room.hostSocketId === socket.id) {
      roomManager.startTournament(roomCode, 3);
    }
  });

  socket.on('host_return_lobby', ({ roomCode }) => {
    const room = roomManager.getRoom(roomCode);
    if (room && room.hostSocketId === socket.id) {
      roomManager.returnToLobby(roomCode);
    }
  });

  socket.on('player_join', ({ roomCode, playerName, playerToken }) => {
    const result = roomManager.joinPlayer(roomCode, playerName, socket.id, playerToken);

    if (result.error) {
      socket.emit('join_error', { message: result.error });
      return;
    }

    const { room, player, isReconnect } = result;
    socket.join(room.code);

    socket.emit('join_success', {
      roomCode: room.code,
      playerToken: player.token,
      player: {
        name: player.name,
        color: player.color,
        score: player.score
      },
      roomState: room.state,
      gameId: room.currentGameId,
      leaderboard: room.leaderboard,
      isReconnect
    });
  });

  socket.on('player_input', (inputData) => {
    const found = roomManager.getPlayerBySocket(socket.id);
    if (!found) return;

    const { room, player } = found;
    if (room.state === 'PLAYING' && room.activeGameInstance) {
      room.activeGameInstance.onPlayerInput(player.token, inputData);
    }
  });

  socket.on('disconnect', () => {
    roomManager.handleDisconnect(socket.id);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const localIp = getLocalIPAddress();
  console.log('==================================================');
  console.log(`🎮 Party Game Server berjalan (30 Pemain + Battle Royale)!`);
  console.log(`📺 Layar Host (TV) : http://localhost:${PORT}/host`);
  console.log(`📱 Controller (HP) : http://${localIp}:${PORT}/play`);
  console.log('==================================================');
});