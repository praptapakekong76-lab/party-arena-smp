const socket = io();

// ==========================================
// 1. REFERENSI ELEMEN DOM
// ==========================================
const screens = {
  lobby: document.getElementById('screen-lobby'),
  game: document.getElementById('screen-game'),
  leaderboard: document.getElementById('screen-leaderboard')
};

const roomCodeDisplay = document.getElementById('room-code-display');
const joinUrlDisplay = document.getElementById('join-url-display');
const qrImage = document.getElementById('qr-image');
const qrLoading = document.getElementById('qr-loading');
const playerCountEl = document.getElementById('player-count');
const playerListEl = document.getElementById('player-list');
const btnStartGame = document.getElementById('btn-start-game');
const btnStartTournament = document.getElementById('btn-start-tournament');
const gameCards = document.querySelectorAll('.game-card');

const hudTournamentBadge = document.getElementById('hud-tournament-badge');
const hudGameTitle = document.getElementById('hud-game-title');
const hudScoreboard = document.getElementById('hud-scoreboard');
const hudTimerValue = document.getElementById('hud-timer-value');
const gameCanvas = document.getElementById('game-canvas');

const lbMainTitle = document.getElementById('lb-main-title');
const podiumWinner = document.getElementById('podium-winner');
const nextRoundBanner = document.getElementById('next-round-banner');
const leaderboardList = document.getElementById('leaderboard-list');
const lbActionsBar = document.getElementById('lb-actions-bar');
const btnPlayAgain = document.getElementById('btn-play-again');
const btnBackLobby = document.getElementById('btn-back-lobby');

// ==========================================
// 2. STATE & REGISTRASI RENDERER LANGSUNG
// ==========================================
let currentRoomCode = null;
let selectedGameId = 'battle-royale';
let isLastModeTournament = false;
let intermissionInterval = null;
let activeRenderer = null;

const renderers = {
  'battle-royale': typeof BattleRoyaleRenderer !== 'undefined' ? new BattleRoyaleRenderer(gameCanvas) : null,
  'arena-bump': typeof ArenaBumpRenderer !== 'undefined' ? new ArenaBumpRenderer(gameCanvas) : null,
  'math-rush': typeof MathRushRenderer !== 'undefined' ? new MathRushRenderer(gameCanvas) : null,
  'chem-lab': typeof ChemLabRenderer !== 'undefined' ? new ChemLabRenderer(gameCanvas) : null,
  'quiz-battle': typeof QuizBattleRenderer !== 'undefined' ? new QuizBattleRenderer(gameCanvas) : null,
  'nusantara-quest': typeof NusantaraQuestRenderer !== 'undefined' ? new NusantaraQuestRenderer(gameCanvas) : null,
  'word-scramble': typeof WordScrambleRenderer !== 'undefined' ? new WordScrambleRenderer(gameCanvas) : null,
  'binary-gate': typeof BinaryGateRenderer !== 'undefined' ? new BinaryGateRenderer(gameCanvas) : null,
  'food-chain': typeof FoodChainRenderer !== 'undefined' ? new FoodChainRenderer(gameCanvas) : null
};

const gameTitles = {
  'battle-royale': 'BATTLE ROYALE SMP (KLS 7–9)',
  'arena-bump': 'ARENA BUMP',
  'math-rush': 'MATH RUSH (SMP)',
  'chem-lab': 'LAB KIMIA (IPA)',
  'quiz-battle': 'CERDAS CERMAT SMP',
  'nusantara-quest': 'JELAJAH NUSANTARA (IPS)',
  'word-scramble': 'SUSUN KATA KILAT (BHS)',
  'binary-gate': 'GERBANG BINER (TIK)',
  'food-chain': 'RANTAI MAKANAN (IPA)'
};

function stopAllRenderers() {
  Object.values(renderers).forEach(r => {
    if (r && typeof r.stop === 'function') {
      r.stop();
    }
  });
  activeRenderer = null;
}

function clearIntermissionTimer() {
  if (intermissionInterval) {
    clearInterval(intermissionInterval);
    intermissionInterval = null;
  }
}

function showScreen(screenName) {
  Object.values(screens).forEach(s => {
    if (s) s.classList.remove('active');
  });
  if (screens[screenName]) {
    screens[screenName].classList.add('active');
  }
}

// ==========================================
// 3. INTERAKSI LOBBY & TOMBOL KONTROL HOST
// ==========================================
gameCards.forEach(card => {
  card.addEventListener('click', () => {
    gameCards.forEach(c => c.classList.remove('active'));
    card.classList.add('active');
    selectedGameId = card.dataset.game;
  });
});

if (btnStartGame) {
  btnStartGame.addEventListener('click', () => {
    if (!currentRoomCode) return;
    isLastModeTournament = false;
    socket.emit('host_start_game', {
      roomCode: currentRoomCode,
      gameId: selectedGameId
    });
  });
}

if (btnStartTournament) {
  btnStartTournament.addEventListener('click', () => {
    if (!currentRoomCode) return;
    isLastModeTournament = true;
    socket.emit('host_start_tournament', {
      roomCode: currentRoomCode
    });
  });
}

if (btnPlayAgain) {
  btnPlayAgain.addEventListener('click', () => {
    if (!currentRoomCode) return;
    if (isLastModeTournament) {
      socket.emit('host_start_tournament', {
        roomCode: currentRoomCode
      });
    } else {
      socket.emit('host_start_game', {
        roomCode: currentRoomCode,
        gameId: selectedGameId
      });
    }
  });
}

if (btnBackLobby) {
  btnBackLobby.addEventListener('click', () => {
    if (!currentRoomCode) return;
    socket.emit('host_return_lobby', {
      roomCode: currentRoomCode
    });
  });
}

// ==========================================
// 4. EVENT SOCKET.IO DARI SERVER
// ==========================================
socket.on('connect', () => {
  socket.emit('host_create_room');
});

socket.on('room_created', async ({ code }) => {
  currentRoomCode = code;
  if (roomCodeDisplay) roomCodeDisplay.textContent = code;

  try {
    const res = await fetch(`/api/qrcode?room=${code}`);
    const data = await res.json();
    if (data.qrDataUrl && qrImage) {
      qrImage.src = data.qrDataUrl;
      if (qrLoading) qrLoading.style.display = 'none';
      if (joinUrlDisplay) joinUrlDisplay.textContent = data.joinUrl;
    }
  } catch (err) {
    if (joinUrlDisplay) {
      joinUrlDisplay.textContent = `Buka /play dan masukkan kode ${code}`;
    }
  }
});

socket.on('lobby_updated', ({ players }) => {
  if (playerCountEl) playerCountEl.textContent = players.length;

  if (!players || players.length === 0) {
    if (playerListEl) {
      playerListEl.innerHTML = `<div class="empty-state">Menunggu pemain scan QR Code atau memasukkan kode...</div>`;
    }
    if (btnStartGame) {
      btnStartGame.disabled = true;
      btnStartGame.textContent = 'MENUNGGU PEMAIN (MIN. 1)';
    }
    if (btnStartTournament) {
      btnStartTournament.disabled = true;
    }
    return;
  }

  if (btnStartGame) {
    btnStartGame.disabled = false;
    btnStartGame.textContent = `MAIN GAME PILIHAN (${players.length} PEMAIN)`;
  }
  if (btnStartTournament) {
    btnStartTournament.disabled = false;
  }

  if (playerListEl) {
    playerListEl.innerHTML = players.map(p => `
      <div class="player-card ${p.connected ? '' : 'disconnected'}">
        <div class="player-avatar" style="background-color: ${p.color}">
          ${escapeHtml(p.name.charAt(0).toUpperCase())}
        </div>
        <div class="player-meta">
          <div class="player-name">${escapeHtml(p.name)}</div>
          <div class="player-status">${p.connected ? '● Siap Bermain' : '○ Terputus'}</div>
        </div>
      </div>
    `).join('');
  }
});

socket.on('state_changed', ({ state, gameId, leaderboard, tournament }) => {
  clearIntermissionTimer();

  if (state === 'PLAYING') {
    stopAllRenderers();
    const targetGame = gameId || selectedGameId;
    activeRenderer = renderers[targetGame];

    if (hudTournamentBadge) {
      if (tournament && tournament.active) {
        isLastModeTournament = true;
        hudTournamentBadge.style.display = 'inline-block';
        hudTournamentBadge.textContent = `TURNAMEN BABAK ${tournament.round}/${tournament.totalRounds}`;
      } else {
        isLastModeTournament = false;
        hudTournamentBadge.style.display = 'none';
      }
    }

    if (hudGameTitle) {
      hudGameTitle.textContent = gameTitles[targetGame] || 'PARTY ARENA';
    }

    showScreen('game');
    if (activeRenderer && typeof activeRenderer.start === 'function') {
      activeRenderer.start();
    }
  } else if (state === 'TOURNAMENT_INTERMISSION') {
    stopAllRenderers();
    renderLeaderboard(leaderboard || [], tournament, true);
    showScreen('leaderboard');
  } else if (state === 'LEADERBOARD') {
    stopAllRenderers();
    renderLeaderboard(leaderboard || [], tournament, false);
    showScreen('leaderboard');
  } else if (state === 'LOBBY') {
    stopAllRenderers();
    showScreen('lobby');
  }
});

socket.on('game_state', ({ gameId, state }) => {
  const renderer = renderers[gameId];
  if (renderer && typeof renderer.updateState === 'function') {
    renderer.updateState(state);
  }

  if (hudTimerValue && state && typeof state.timeRemaining !== 'undefined') {
    hudTimerValue.textContent = state.timeRemaining;
  }

  if (hudScoreboard && state && Array.isArray(state.players)) {
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    const topPlayers = sorted.slice(0, 5);
    const extraCount = sorted.length - topPlayers.length;

    hudScoreboard.innerHTML = topPlayers.map((p, idx) => `
      <div class="hud-score-pill">
        <span style="color:#fbbf24; font-size:0.8rem;">#${idx + 1}</span>
        <span class="hud-dot" style="background-color: ${p.color}"></span>
        <span>${escapeHtml(p.name)}: ${p.score}</span>
      </div>
    `).join('') + (extraCount > 0 ? `<div class="hud-score-pill" style="color:#94a3b8;">+${extraCount} siswa</div>` : '');
  }
});

// ==========================================
// 5. RENDER LEADERBOARD & JEDA TURNAMEN
// ==========================================
function renderLeaderboard(leaderboard, tournament, isIntermission) {
  const isTournament = tournament && tournament.active;

  if (isIntermission) {
    if (lbMainTitle) {
      lbMainTitle.textContent = `KLASEMEN BABAK ${tournament.round} / ${tournament.totalRounds}`;
    }
    if (podiumWinner) {
      podiumWinner.textContent = leaderboard.length > 0
        ? `🔥 PEMIMPIN SEMENTARA: ${leaderboard[0].name.toUpperCase()} (${leaderboard[0].score} TOTAL POIN)`
        : 'PERSIAPAN BABAK BERIKUTNYA';
    }

    if (lbActionsBar) lbActionsBar.style.display = 'none';
    if (nextRoundBanner) {
      nextRoundBanner.style.display = 'block';
      const nextTitle = gameTitles[tournament.nextGameId] || 'GAME BERIKUTNYA';
      let secs = tournament.countdownSeconds || 6;
      nextRoundBanner.textContent = `⏭️ Babak ${tournament.round + 1}: ${nextTitle} dimulai dalam ${secs} detik...`;

      intermissionInterval = setInterval(() => {
        secs -= 1;
        if (secs > 0) {
          nextRoundBanner.textContent = `⏭️ Babak ${tournament.round + 1}: ${nextTitle} dimulai dalam ${secs} detik...`;
        } else {
          clearIntermissionTimer();
        }
      }, 1000);
    }
  } else {
    if (nextRoundBanner) nextRoundBanner.style.display = 'none';
    if (lbActionsBar) lbActionsBar.style.display = 'flex';

    if (isTournament) {
      if (lbMainTitle) lbMainTitle.textContent = '🏆 JUARA UMUM TURNAMEN';
      if (btnPlayAgain) btnPlayAgain.textContent = 'TURNAMEN LAGI';
    } else {
      if (lbMainTitle) lbMainTitle.textContent = 'HASIL PERTANDINGAN';
      if (btnPlayAgain) btnPlayAgain.textContent = 'MAIN LAGI';
    }

    if (podiumWinner) {
      if (leaderboard.length > 0) {
        const winner = leaderboard[0];
        podiumWinner.textContent = `👑 PEMENANG: ${winner.name.toUpperCase()} (${winner.score} POIN)`;
      } else {
        podiumWinner.textContent = 'PERMAINAN SELESAI';
      }
    }
  }

  if (leaderboardList) {
    leaderboardList.innerHTML = leaderboard.map((p, index) => `
      <div class="lb-row ${index === 0 ? 'rank-1' : ''}">
        <div class="lb-left">
          <div class="lb-rank">#${index + 1}</div>
          <span class="hud-dot" style="background-color: ${p.color}; width: 20px; height: 20px;"></span>
          <span>${escapeHtml(p.name)}</span>
        </div>
        <div class="lb-right-scores">
          ${typeof p.roundScore === 'number' ? `<span class="lb-round-delta">+${p.roundScore} babak ini</span>` : ''}
          <div class="lb-score">${p.score} PTS</div>
        </div>
      </div>
    `).join('');
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}