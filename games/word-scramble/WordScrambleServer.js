const GameInterface = require('../../core/GameInterface');

// Bank Kosakata Bahasa Indonesia & Bahasa Inggris Kurikulum SMP
const WORD_BANK = [
  // BAHASA INDONESIA (Kata Baku, Sinonim, Istilah Sastra)
  {
    lang: 'BAHASA INDONESIA',
    clue: 'Penulisan kata baku yang benar untuk tempat membeli obat (bukan apotik)',
    word: 'APOTEK'
  },
  {
    lang: 'BAHASA INDONESIA',
    clue: 'Majas yang melebih-lebihkan suatu kenyataan secara dramatis',
    word: 'HIPERBOLA'
  },
  {
    lang: 'BAHASA INDONESIA',
    clue: 'Karangan singkat yang berisi fakta dan opini penulis tentang suatu masalah',
    word: 'ARTIKEL'
  },
  {
    lang: 'BAHASA INDONESIA',
    clue: 'Kata baku untuk aktivitas berolahraga fisik atau latihan (bukan praktek)',
    word: 'PRAKTIK'
  },
  {
    lang: 'BAHASA INDONESIA',
    clue: 'Bagian awal cerita yang memperkenalkan tokoh dan latar suasana',
    word: 'ORIENTASI'
  },
  {
    lang: 'BAHASA INDONESIA',
    clue: 'Persamaan makna antara dua kata atau lebih disebut...',
    word: 'SINONIM'
  },
  {
    lang: 'BAHASA INDONESIA',
    clue: 'Pesan moral yang ingin disampaikan pengarang kepada pembaca',
    word: 'AMANAT'
  },
  {
    lang: 'BAHASA INDONESIA',
    clue: 'Kalimat utama yang terletak di akhir paragraf disebut paragraf...',
    word: 'INDUKTIF'
  },

  // BAHASA INGGRIS (Vocabulary SMP)
  {
    lang: 'BAHASA INGGRIS',
    clue: 'Bahasa Inggris dari "Perpustakaan" tempat meminjam buku di sekolah',
    word: 'LIBRARY'
  },
  {
    lang: 'BAHASA INGGRIS',
    clue: 'Bahasa Inggris dari "Lingkungan" (contoh: Clean _____)',
    word: 'ENVIRONMENT'
  },
  {
    lang: 'BAHASA INGGRIS',
    clue: 'Bahasa Inggris dari "Pengetahuan" (contoh: General _____)',
    word: 'KNOWLEDGE'
  },
  {
    lang: 'BAHASA INGGRIS',
    clue: 'Kata sifat (Adjective) bahasa Inggris yang berarti "Bertanggung jawab"',
    word: 'RESPONSIBLE'
  },
  {
    lang: 'BAHASA INGGRIS',
    clue: 'Bahasa Inggris dari "Petualangan" (contoh: Jungle _____)',
    word: 'ADVENTURE'
  },
  {
    lang: 'BAHASA INGGRIS',
    clue: 'Bahasa Inggris dari "Jadwal Pelajaran" di sekolah',
    word: 'SCHEDULE'
  },
  {
    lang: 'BAHASA INGGRIS',
    clue: 'Kata kerja bahasa Inggris bentuk pertama dari "Mencapai / Meraih"',
    word: 'ACHIEVE'
  },
  {
    lang: 'BAHASA INGGRIS',
    clue: 'Bahasa Inggris dari "Pengalaman" (contoh: Unforgettable _____)',
    word: 'EXPERIENCE'
  }
];

class WordScrambleServer extends GameInterface {
  constructor(room, io, onFinishCallback) {
    super(room, io);
    this.onFinishCallback = onFinishCallback;

    this.arenaWidth = 1200;
    this.arenaHeight = 700;

    // Konfigurasi Permainan
    this.duration = 75; // 75 detik adu cepat menyusun kata
    this.timeRemaining = this.duration;

    this.playersData = new Map(); // key: playerToken
  }

  // Mengacak huruf dari sebuah kata (memastikan urutannya tidak sama persis dengan kata asli)
  scrambleWord(word) {
    const letters = word.split('');
    if (letters.length <= 1) return letters;

    let scrambled = [...letters];
    let attempts = 0;
    while (scrambled.join('') === word && attempts < 10) {
      scrambled = scrambled.sort(() => Math.random() - 0.5);
      attempts++;
    }
    return scrambled;
  }

  assignNextWord(pData) {
    // Pilih kata acak yang belum pernah dikerjakan pemain ini jika memungkinkan
    let candidates = WORD_BANK.filter(item => !pData.usedWords.has(item.word));
    if (candidates.length === 0) {
      pData.usedWords.clear();
      candidates = WORD_BANK;
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    pData.usedWords.add(chosen.word);

    pData.currentItem = chosen;
    pData.scrambledLetters = this.scrambleWord(chosen.word);
    pData.selectedIndices = []; // Menyimpan indeks huruf dari scrambledLetters yang sudah diklik
    pData.statusEffect = null; // 'CORRECT' | 'WRONG' | null
    pData.statusTimer = 0;

    this.syncPlayerController(pData);
  }

  syncPlayerController(pData) {
    if (!pData.socketId || !pData.currentItem) return;

    const currentTyped = pData.selectedIndices
      .map(idx => pData.scrambledLetters[idx])
      .join('');

    this.io.to(pData.socketId).emit('word_sync_controller', {
      lang: pData.currentItem.lang,
      clue: pData.currentItem.clue,
      wordLength: pData.currentItem.word.length,
      scrambledLetters: pData.scrambledLetters,
      selectedIndices: pData.selectedIndices,
      currentTyped,
      wordsSolved: pData.wordsSolved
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
        wordsSolved: 0,
        usedWords: new Set(),
        currentItem: null,
        scrambledLetters: [],
        selectedIndices: [],
        statusEffect: null,
        statusTimer: 0
      };

      this.playersData.set(player.token, pData);
      this.assignNextWord(pData);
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
    if (!pData || !pData.currentItem) return;

    // Aksi 1: Pemain menekan salah satu tombol huruf acak
    if (typeof inputData.pickIndex === 'number') {
      const idx = inputData.pickIndex;
      if (
        idx >= 0 &&
        idx < pData.scrambledLetters.length &&
        !pData.selectedIndices.includes(idx)
      ) {
        pData.selectedIndices.push(idx);
        this.triggerHaptic(pData.socketId, [25]);

        // Cek apakah panjang huruf sudah mencapai panjang kata target
        if (pData.selectedIndices.length === pData.currentItem.word.length) {
          const assembled = pData.selectedIndices
            .map(i => pData.scrambledLetters[i])
            .join('');

          if (assembled === pData.currentItem.word) {
            // BENAR!
            pData.score += 100;
            pData.wordsSolved += 1;
            pData.statusEffect = 'CORRECT';
            pData.statusTimer = 1.2;

            const roomPlayer = this.room.players.get(pData.token);
            if (roomPlayer) {
              roomPlayer.score = pData.score;
            }

            this.triggerHaptic(pData.socketId, [40, 30, 90]);
            if (pData.socketId) {
              this.io.to(pData.socketId).emit('word_result', {
                isCorrect: true,
                word: pData.currentItem.word
              });
            }

            // Langsung beri kata berikutnya
            this.assignNextWord(pData);
            return;
          } else {
            // SALAH SUSUNAN! Reset pilihan huruf agar bisa mencoba lagi
            pData.statusEffect = 'WRONG';
            pData.statusTimer = 1.0;
            pData.selectedIndices = [];
            this.triggerHaptic(pData.socketId, [140]);

            if (pData.socketId) {
              this.io.to(pData.socketId).emit('word_result', {
                isCorrect: false
              });
            }
          }
        }

        this.syncPlayerController(pData);
      }
    }

    // Aksi 2: Pemain menekan tombol Backspace (Hapus 1 huruf terakhir)
    if (inputData.backspace) {
      if (pData.selectedIndices.length > 0) {
        pData.selectedIndices.pop();
        this.triggerHaptic(pData.socketId, [20]);
        this.syncPlayerController(pData);
      }
    }

    // Aksi 3: Pemain menekan tombol Clear (Ulangi dari awal)
    if (inputData.clear) {
      if (pData.selectedIndices.length > 0) {
        pData.selectedIndices = [];
        this.triggerHaptic(pData.socketId, [20]);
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
      if (p.statusTimer > 0) {
        p.statusTimer = Math.max(0, p.statusTimer - dt);
        if (p.statusTimer === 0) {
          p.statusEffect = null;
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
      players: Array.from(this.playersData.values()).map(p => ({
        token: p.token,
        name: p.name,
        color: p.color,
        score: p.score,
        wordsSolved: p.wordsSolved,
        lang: p.currentItem ? p.currentItem.lang : '',
        clue: p.currentItem ? p.currentItem.clue : '',
        wordLength: p.currentItem ? p.currentItem.word.length : 0,
        currentTyped: p.selectedIndices.map(idx => p.scrambledLetters[idx]).join(''),
        statusEffect: p.statusEffect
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

module.exports = WordScrambleServer;