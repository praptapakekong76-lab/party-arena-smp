const socket = io();

// Elemen Screen
const screens = {
  join: document.getElementById('screen-join'),
  waiting: document.getElementById('screen-waiting'),
  controller: document.getElementById('screen-controller'),
  quizController: document.getElementById('screen-quiz-controller'),
  wordController: document.getElementById('screen-word-controller'),
  binaryController: document.getElementById('screen-binary-controller'),
  result: document.getElementById('screen-result')
};

// Elemen Form Join
const joinForm = document.getElementById('join-form');
const inputRoom = document.getElementById('input-room');
const inputName = document.getElementById('input-name');
const joinErrorMsg = document.getElementById('join-error-msg');

// Elemen Waiting & Result
const playerBadge = document.getElementById('player-badge');
const waitingPlayerName = document.getElementById('waiting-player-name');
const waitingRoomCode = document.getElementById('waiting-room-code');
const ctrlColorDot = document.getElementById('ctrl-color-dot');
const ctrlPlayerName = document.getElementById('ctrl-player-name');
const resultRank = document.getElementById('result-rank');
const resultName = document.getElementById('result-name');
const resultScore = document.getElementById('result-score');
const resultWaitText = document.querySelector('#screen-result .waiting-text');

// Elemen Kontroler Analog & Dash
const joystickZone = document.getElementById('joystick-zone');
const joystickBase = document.getElementById('joystick-base');
const joystickStick = document.getElementById('joystick-stick');
const btnDash = document.getElementById('btn-dash');

// Elemen Kontroler Quiz / Battle Royale (A/B/C/D)
const quizColorDot = document.getElementById('quiz-color-dot');
const quizPlayerName = document.getElementById('quiz-player-name');
const quizRoundLabel = document.getElementById('quiz-round-label');
const quizStatusBanner = document.getElementById('quiz-status-banner');
const quizButtons = document.querySelectorAll('.quiz-btn');

// Elemen Kontroler Word Scramble (Susun Kata)
const wordColorDot = document.getElementById('word-color-dot');
const wordPlayerName = document.getElementById('word-player-name');
const wordSolvedLabel = document.getElementById('word-solved-label');
const wordLangBadge = document.getElementById('word-lang-badge');
const wordClueText = document.getElementById('word-clue-text');
const wordSlotsContainer = document.getElementById('word-slots-container');
const wordFeedbackMsg = document.getElementById('word-feedback-msg');
const wordLettersGrid = document.getElementById('word-letters-grid');
const btnWordBackspace = document.getElementById('btn-word-backspace');
const btnWordClear = document.getElementById('btn-word-clear');

// Elemen Kontroler Binary Gate (Sakelar Biner)
const binColorDot = document.getElementById('bin-color-dot');
const binPlayerName = document.getElementById('bin-player-name');
const binSolvedLabel = document.getElementById('bin-solved-label');
const binTargetValue = document.getElementById('bin-target-value');
const binCurrentValue = document.getElementById('bin-current-value');
const binFeedbackMsg = document.getElementById('bin-feedback-msg');
const binSwitchesRow = document.getElementById('bin-switches-row');

// State Sesi Lokal (untuk Reconnection)
const STORAGE_KEY = 'party_arena_session';
let currentSession = null;
let quizLocked = false;

function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

function vibrate(pattern) {
  if (navigator.vibrate) {
    navigator.vibrate(pattern);
  }
}

function routeGameController(gameId) {
  if (gameId === 'quiz-battle' || gameId === 'battle-royale') {
    showScreen('quizController');
  } else if (gameId === 'word-scramble') {
    showScreen('wordController');
  } else if (gameId === 'binary-gate') {
    showScreen('binaryController');
  } else {
    showScreen('controller');
  }
}

// 1. Cek URL Query (?room=XXXX) & Session Tersimpan saat halaman dimuat
window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get('room');

  if (urlRoom) {
    inputRoom.value = urlRoom.toUpperCase().substring(0, 4);
  }

  try {
    const savedRaw = localStorage.getItem(STORAGE_KEY);
    if (savedRaw) {
      const saved = JSON.parse(savedRaw);
      if (saved && saved.roomCode && saved.playerToken) {
        if (!urlRoom || urlRoom.toUpperCase() === saved.roomCode) {
          inputRoom.value = saved.roomCode;
          inputName.value = saved.playerName || '';
          socket.emit('player_join', {
            roomCode: saved.roomCode,
            playerName: saved.playerName,
            playerToken: saved.playerToken
          });
        }
      }
    }
  } catch (e) {
    localStorage.removeItem(STORAGE_KEY);
  }
});

// 2. Submit Form Bergabung
joinForm.addEventListener('submit', (e) => {
  e.preventDefault();
  joinErrorMsg.textContent = '';

  const roomCode = inputRoom.value.trim().toUpperCase();
  const playerName = inputName.value.trim();

  if (roomCode.length !== 4 || !playerName) {
    joinErrorMsg.textContent = 'Isi kode 4 huruf dan nama kamu.';
    return;
  }

  let existingToken = null;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.roomCode === roomCode) {
      existingToken = saved.playerToken;
    }
  } catch (err) {}

  socket.emit('player_join', {
    roomCode,
    playerName,
    playerToken: existingToken
  });
});

socket.on('join_error', ({ message }) => {
  joinErrorMsg.textContent = message;
  localStorage.removeItem(STORAGE_KEY);
});

socket.on('join_success', ({ roomCode, playerToken, player, roomState, gameId, leaderboard }) => {
  currentSession = {
    roomCode,
    playerToken,
    playerName: player.name,
    color: player.color
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(currentSession));

  playerBadge.style.backgroundColor = player.color;
  playerBadge.textContent = player.name.charAt(0).toUpperCase();
  waitingPlayerName.textContent = player.name;
  waitingRoomCode.textContent = roomCode;

  ctrlColorDot.style.backgroundColor = player.color;
  ctrlPlayerName.textContent = player.name;
  joystickStick.style.background = player.color;

  quizColorDot.style.backgroundColor = player.color;
  quizPlayerName.textContent = player.name;

  wordColorDot.style.backgroundColor = player.color;
  wordPlayerName.textContent = player.name;

  binColorDot.style.backgroundColor = player.color;
  binPlayerName.textContent = player.name;

  vibrate([40]);

  if (roomState === 'PLAYING') {
    routeGameController(gameId);
  } else if (roomState === 'TOURNAMENT_INTERMISSION') {
    updateResultView(leaderboard || [], true);
    showScreen('result');
  } else if (roomState === 'LEADERBOARD') {
    updateResultView(leaderboard || [], false);
    showScreen('result');
  } else {
    showScreen('waiting');
  }
});

// 3. Sinkronisasi Perubahan State dari Host/Server
socket.on('state_changed', ({ state, gameId, leaderboard }) => {
  if (state === 'PLAYING') {
    resetJoystick();
    routeGameController(gameId);
    vibrate([60, 40, 60]);
  } else if (state === 'TOURNAMENT_INTERMISSION') {
    resetJoystick();
    updateResultView(leaderboard || [], true);
    showScreen('result');
  } else if (state === 'LEADERBOARD') {
    resetJoystick();
    updateResultView(leaderboard || [], false);
    showScreen('result');
  } else if (state === 'LOBBY') {
    resetJoystick();
    showScreen('waiting');
  }
});

socket.on('room_closed', ({ reason }) => {
  localStorage.removeItem(STORAGE_KEY);
  alert(reason || 'Ruangan telah ditutup oleh Host.');
  window.location.reload();
});

// 4. Haptic Feedback dari Server
socket.on('haptic_feedback', ({ pattern }) => {
  vibrate(pattern || [40]);
});

function updateResultView(leaderboard, isIntermission = false) {
  if (!currentSession) return;
  const idx = leaderboard.findIndex(p => p.token === currentSession.playerToken);
  if (idx !== -1) {
    resultRank.textContent = `#${idx + 1}`;
    resultName.textContent = leaderboard[idx].name;
    resultScore.textContent = `${leaderboard[idx].score} TOTAL POIN`;
  }
  if (resultWaitText) {
    resultWaitText.textContent = isIntermission
      ? 'Bersiap! Babak turnamen berikutnya akan segera dimulai...'
      : 'Menunggu Host memilih Main Lagi atau Kembali ke Lobby...';
  }
}

// ==========================================
// 5. EVENT KHUSUS QUIZ & BATTLE ROYALE CONTROLLER (A/B/C/D)
// ==========================================
function setupQuizButtons(options, lockedChoice = null) {
  quizLocked = lockedChoice !== null;
  quizButtons.forEach((btn, idx) => {
    const optTextEl = document.getElementById(`quiz-opt-${idx}`);
    if (optTextEl && options[idx] !== undefined) {
      optTextEl.textContent = options[idx];
    }
    btn.classList.remove('selected', 'dimmed');
    btn.disabled = quizLocked;

    if (lockedChoice !== null) {
      if (idx === lockedChoice) {
        btn.classList.add('selected');
      } else {
        btn.classList.add('dimmed');
      }
    }
  });
}

socket.on('quiz_round_start', ({ round, totalRounds, options }) => {
  showScreen('quizController');
  quizRoundLabel.textContent = `SOAL ${round} / ${totalRounds}`;
  quizStatusBanner.textContent = 'Pilih jawaban yang benar di bawah ini!';
  quizStatusBanner.style.color = '#fbbf24';
  setupQuizButtons(options, null);
});

socket.on('quiz_sync_controller', ({ options, selectedOption }) => {
  showScreen('quizController');
  setupQuizButtons(options, selectedOption);
  if (selectedOption !== null) {
    quizStatusBanner.textContent = 'Jawaban terkunci! Lihat layar TV...';
  }
});

socket.on('quiz_answer_locked', ({ choice }) => {
  quizLocked = true;
  quizStatusBanner.textContent = '✔ Jawaban terkunci! Menunggu pemain lain...';
  quizStatusBanner.style.color = '#38bdf8';
  quizButtons.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === choice) {
      btn.classList.add('selected');
    } else {
      btn.classList.add('dimmed');
    }
  });
});

socket.on('quiz_round_result', ({ isCorrect, earned }) => {
  if (isCorrect) {
    quizStatusBanner.textContent = `🎉 BENAR! +${earned} POIN`;
    quizStatusBanner.style.color = '#4ade80';
  } else {
    quizStatusBanner.textContent = '❌ KURANG TEPAT! (+0 POIN)';
    quizStatusBanner.style.color = '#f87171';
  }
});

// Status Eliminasi Peserta pada Battle Royale SMP
socket.on('br_eliminated_status', ({ eliminatedAtQuestion, score }) => {
  quizLocked = true;
  showScreen('quizController');
  quizRoundLabel.textContent = 'TERELIMINASI';
  quizStatusBanner.textContent = `💀 KAMU TERELIMINASI DI SOAL KE-${eliminatedAtQuestion} (SKOR: ${score})`;
  quizStatusBanner.style.color = '#f87171';

  quizButtons.forEach((btn) => {
    btn.disabled = true;
    btn.classList.remove('selected');
    btn.classList.add('dimmed');
  });
});

quizButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (quizLocked) return;
    const choice = parseInt(btn.dataset.choice, 10);
    socket.emit('player_input', { choice });
  });
});

// ==========================================
// 6. EVENT KHUSUS WORD SCRAMBLE CONTROLLER
// ==========================================
socket.on('word_sync_controller', ({
  lang,
  clue,
  wordLength,
  scrambledLetters,
  selectedIndices,
  currentTyped,
  wordsSolved
}) => {
  showScreen('wordController');
  wordLangBadge.textContent = lang;
  wordClueText.textContent = clue;
  wordSolvedLabel.textContent = `${wordsSolved} KATA`;

  wordSlotsContainer.innerHTML = '';
  for (let i = 0; i < wordLength; i++) {
    const slot = document.createElement('div');
    const char = currentTyped[i] || '';
    slot.className = char ? 'word-slot filled' : 'word-slot';
    slot.textContent = char;
    wordSlotsContainer.appendChild(slot);
  }

  wordLettersGrid.innerHTML = '';
  scrambledLetters.forEach((letter, idx) => {
    const isUsed = selectedIndices.includes(idx);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isUsed ? 'letter-tile-btn used' : 'letter-tile-btn';
    btn.textContent = letter;
    btn.disabled = isUsed;
    btn.addEventListener('click', () => {
      socket.emit('player_input', { pickIndex: idx });
    });
    wordLettersGrid.appendChild(btn);
  });
});

socket.on('word_result', ({ isCorrect, word }) => {
  if (isCorrect) {
    wordFeedbackMsg.textContent = `🎉 TEPAT! "${word}" (+100 POIN)`;
    wordFeedbackMsg.style.color = '#4ade80';
  } else {
    wordFeedbackMsg.textContent = '❌ URUTAN SALAH! Coba susun ulang.';
    wordFeedbackMsg.style.color = '#f87171';
  }
  setTimeout(() => {
    wordFeedbackMsg.textContent = '';
  }, 1500);
});

btnWordBackspace.addEventListener('click', () => {
  socket.emit('player_input', { backspace: true });
});

btnWordClear.addEventListener('click', () => {
  socket.emit('player_input', { clear: true });
});

// ==========================================
// 7. EVENT KHUSUS BINARY GATE CONTROLLER
// ==========================================
socket.on('binary_sync_controller', ({ targetNumber, bits, weights, gatesSolved }) => {
  showScreen('binaryController');
  binTargetValue.textContent = targetNumber;
  binSolvedLabel.textContent = `${gatesSolved} GERBANG`;

  let currentSum = 0;
  binSwitchesRow.innerHTML = '';

  weights.forEach((weight, idx) => {
    const isOn = bits[idx] === 1;
    if (isOn) currentSum += weight;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isOn ? 'bin-switch-btn on' : 'bin-switch-btn';
    btn.innerHTML = `
      <span class="bin-weight">${weight}</span>
      <span class="bin-bit-val">${isOn ? '1' : '0'}</span>
      <span class="bin-state-tag">${isOn ? 'ON' : 'OFF'}</span>
    `;
    btn.addEventListener('click', () => {
      socket.emit('player_input', { toggleBit: idx });
    });
    binSwitchesRow.appendChild(btn);
  });

  binCurrentValue.textContent = currentSum;
});

socket.on('binary_gate_unlocked', ({ solvedNumber }) => {
  binFeedbackMsg.textContent = `🔓 GERBANG ${solvedNumber} TERBUKA! (+100 POIN)`;
  binFeedbackMsg.style.color = '#4ade80';
  setTimeout(() => {
    binFeedbackMsg.textContent = '';
  }, 1400);
});

// ==========================================
// 8. LOGIKA ANALOG VIRTUAL & TOMBOL DASH
// ==========================================
let joystickTouchId = null;
const maxRadius = 52;

function updateJoystickPosition(clientX, clientY) {
  const rect = joystickBase.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const rawDx = clientX - centerX;
  const rawDy = clientY - centerY;

  const isPortrait = window.innerHeight > window.innerWidth;

  let dx = isPortrait ? rawDy : rawDx;
  let dy = isPortrait ? -rawDx : rawDy;

  const distance = Math.hypot(dx, dy);

  if (distance > maxRadius) {
    dx = (dx / distance) * maxRadius;
    dy = (dy / distance) * maxRadius;
  }

  joystickStick.style.transform = `translate(${dx}px, ${dy}px)`;

  const normX = Math.round((dx / maxRadius) * 100) / 100;
  const normY = Math.round((dy / maxRadius) * 100) / 100;

  socket.emit('player_input', { dx: normX, dy: normY });
}

function resetJoystick() {
  joystickTouchId = null;
  joystickStick.style.transform = 'translate(0px, 0px)';
  socket.emit('player_input', { dx: 0, dy: 0 });
}

joystickZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (joystickTouchId !== null) return;
  const touch = e.changedTouches[0];
  joystickTouchId = touch.identifier;
  updateJoystickPosition(touch.clientX, touch.clientY);
}, { passive: false });

joystickZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const touch = e.changedTouches[i];
    if (touch.identifier === joystickTouchId) {
      updateJoystickPosition(touch.clientX, touch.clientY);
      break;
    }
  }
}, { passive: false });

const handleJoystickEnd = (e) => {
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    if (e.changedTouches[i].identifier === joystickTouchId) {
      resetJoystick();
      break;
    }
  }
};

joystickZone.addEventListener('touchend', handleJoystickEnd, { passive: false });
joystickZone.addEventListener('touchcancel', handleJoystickEnd, { passive: false });

btnDash.addEventListener('touchstart', (e) => {
  e.preventDefault();
  btnDash.classList.add('pressed');
  socket.emit('player_input', { dash: true });
}, { passive: false });

btnDash.addEventListener('touchend', (e) => {
  e.preventDefault();
  btnDash.classList.remove('pressed');
}, { passive: false });

btnDash.addEventListener('mousedown', () => {
  btnDash.classList.add('pressed');
  socket.emit('player_input', { dash: true });
});
btnDash.addEventListener('mouseup', () => {
  btnDash.classList.remove('pressed');
});