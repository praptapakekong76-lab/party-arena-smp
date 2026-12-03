const GameInterface = require('../../core/GameInterface');

// Bank Soal Cerdas Cermat Kurikulum SMP (45 Soal dari 7 Mata Pelajaran Inti)
const SMP_QUESTION_BANK = [
  // ================= IPA (BIOLOGI, FISIKA, KIMIA) =================
  {
    subject: 'IPA - BIOLOGI',
    question: 'Organel sel tumbuhan yang berfungsi sebagai tempat berlangsungnya fotosintesis adalah...',
    options: ['Mitokondria', 'Kloroplas', 'Ribosom', 'Lisosom'],
    correctIndex: 1
  },
  {
    subject: 'IPA - BIOLOGI',
    question: 'Bagian darah manusia yang berperan utama dalam proses pembekuan darah saat terluka adalah...',
    options: ['Eritrosit', 'Leukosit', 'Trombosit', 'Plasma Darah'],
    correctIndex: 2
  },
  {
    subject: 'IPA - BIOLOGI',
    question: 'Enzim yang terdapat di dalam air liur (saliva) untuk mengubah amilum menjadi maltosa adalah...',
    options: ['Pepsin', 'Ptialin (Amilase)', 'Lipase', 'Tripsin'],
    correctIndex: 1
  },
  {
    subject: 'IPA - BIOLOGI',
    question: 'Hubungan simbiosis antara tanaman anggrek yang menempel pada pohon mangga disebut...',
    options: ['Mutualisme', 'Komensalisme', 'Parasitisme', 'Amensalisme'],
    correctIndex: 1
  },
  {
    subject: 'IPA - BIOLOGI',
    question: 'Bagian mata yang berfungsi mengatur banyak sedikitnya cahaya yang masuk ke dalam mata adalah...',
    options: ['Kornea', 'Retina', 'Iris (Selaput Pelangi)', 'Lensa Mata'],
    correctIndex: 2
  },
  {
    subject: 'IPA - FISIKA',
    question: 'Perubahan wujud benda dari gas langsung menjadi padat disebut...',
    options: ['Menyublim', 'Mengembun', 'Mengkristal (Deposisi)', 'Membeku'],
    correctIndex: 2
  },
  {
    subject: 'IPA - FISIKA',
    question: 'Satuan Sistem Internasional (SI) untuk besaran gaya adalah...',
    options: ['Joule', 'Watt', 'Newton', 'Pascal'],
    correctIndex: 2
  },
  {
    subject: 'IPA - FISIKA',
    question: 'Perpindahan kalor yang terjadi tanpa memerlukan zat perantara (medium) disebut...',
    options: ['Konduksi', 'Konveksi', 'Radiasi', 'Isolasi'],
    correctIndex: 2
  },
  {
    subject: 'IPA - FISIKA',
    question: 'Alat yang digunakan untuk mengukur kuat arus listrik dalam suatu rangkaian adalah...',
    options: ['Voltmeter', 'Amperemeter', 'Ohmmeter', 'Barometer'],
    correctIndex: 1
  },
  {
    subject: 'IPA - KIMIA',
    question: 'Zat tunggal yang tidak dapat diuraikan lagi menjadi zat lain yang lebih sederhana disebut...',
    options: ['Senyawa', 'Campuran', 'Larutan', 'Unsur'],
    correctIndex: 3
  },
  {
    subject: 'IPA - KIMIA',
    question: 'Ciri larutan yang bersifat asam jika diuji menggunakan kertas lakmus adalah...',
    options: [
      'Mengubah lakmus merah menjadi biru',
      'Mengubah lakmus biru menjadi merah',
      'Tidak mengubah warna lakmus merah maupun biru',
      'Menghilangkan warna kedua kertas lakmus'
    ],
    correctIndex: 1
  },

  // ================= IPS (SEJARAH, GEOGRAFI, EKONOMI, SOSIOLOGI) =================
  {
    subject: 'IPS - SEJARAH',
    question: 'Kerajaan Hindu tertua di Indonesia yang terletak di Kalimantan Timur adalah...',
    options: ['Tarumanegara', 'Majapahit', 'Kutai', 'Sriwijaya'],
    correctIndex: 2
  },
  {
    subject: 'IPS - SEJARAH',
    question: 'Organisasi pergerakan nasional pertama di Indonesia yang didirikan pada tanggal 20 Mei 1908 adalah...',
    options: ['Sarekat Islam', 'Budi Utomo', 'Indische Partij', 'Perhimpunan Indonesia'],
    correctIndex: 1
  },
  {
    subject: 'IPS - SEJARAH',
    question: 'Peristiwa penculikan Soekarno dan Hatta oleh golongan muda sebelum Proklamasi disebut peristiwa...',
    options: ['Bandung Lautan Api', 'Rengasdengklok', 'Palagan Ambarawa', 'Puputan Margarana'],
    correctIndex: 1
  },
  {
    subject: 'IPS - GEOGRAFI',
    question: 'Garis khayal yang membagi Bumi menjadi belahan Bumi Utara dan Selatan adalah...',
    options: ['Garis Khatulistiwa', 'Garis Bujur 0°', 'Garis Wallace', 'Garis Weber'],
    correctIndex: 0
  },
  {
    subject: 'IPS - GEOGRAFI',
    question: 'Selat yang memisahkan Pulau Jawa dan Pulau Sumatra adalah...',
    options: ['Selat Bali', 'Selat Sunda', 'Selat Malaka', 'Selat Makassar'],
    correctIndex: 1
  },
  {
    subject: 'IPS - GEOGRAFI',
    question: 'Angin muson yang bertiup dari Benua Asia menuju Benua Australia pada bulan Oktober–April menyebabkan Indonesia mengalami musim...',
    options: ['Kemarau', 'Hujan', 'Semi', 'Gugur'],
    correctIndex: 1
  },
  {
    subject: 'IPS - EKONOMI',
    question: 'Kegiatan menyalurkan barang dari produsen kepada konsumen disebut...',
    options: ['Produksi', 'Distribusi', 'Konsumsi', 'Investasi'],
    correctIndex: 1
  },
  {
    subject: 'IPS - EKONOMI',
    question: 'Hukum permintaan menyatakan bahwa jika harga suatu barang naik, maka jumlah barang yang diminta akan...',
    options: ['Turun', 'Naik', 'Tetap sama', 'Menghilang'],
    correctIndex: 0
  },
  {
    subject: 'IPS - SOSIOLOGI',
    question: 'Proses penyesuaian diri individu atau kelompok yang semula bertentangan untuk meredakan konflik disebut...',
    options: ['Asimilasi', 'Akomodasi', 'Akulturasi', 'Kontravensi'],
    correctIndex: 1
  },

  // ================= MATEMATIKA =================
  {
    subject: 'MATEMATIKA',
    question: 'Jumlah besar sudut dalam pada sebuah bangun datar segitiga adalah...',
    options: ['90°', '180°', '270°', '360°'],
    correctIndex: 1
  },
  {
    subject: 'MATEMATIKA',
    question: 'Pada segitiga siku-siku dengan panjang sisi siku-siku 6 cm dan 8 cm, panjang sisi miringnya (hipotenusa) adalah...',
    options: ['10 cm', '12 cm', '14 cm', '48 cm'],
    correctIndex: 0
  },
  {
    subject: 'MATEMATIKA',
    question: 'Jika sebuah dadu bersisi enam dilempar satu kali, peluang munculnya mata dadu bilangan prima adalah...',
    options: ['1/6', '1/3', '1/2', '2/3'],
    correctIndex: 2
  },
  {
    subject: 'MATEMATIKA',
    question: 'Nilai median (nilai tengah) dari data: 7, 5, 8, 6, 9, 5, 8 adalah...',
    options: ['6', '7', '8', '5'],
    correctIndex: 1
  },
  {
    subject: 'MATEMATIKA',
    question: 'Hasil dari (-12) : 3 + (-5) × (-2) adalah...',
    options: ['-14', '6', '-6', '14'],
    correctIndex: 1
  },
  {
    subject: 'MATEMATIKA',
    question: 'Sebuah lingkaran memiliki jari-jari 7 cm. Jika π = 22/7, maka keliling lingkaran tersebut adalah...',
    options: ['22 cm', '44 cm', '154 cm', '308 cm'],
    correctIndex: 1
  },

  // ================= BAHASA INDONESIA =================
  {
    subject: 'BAHASA INDONESIA',
    question: 'Majas yang membandingkan benda mati seolah-olah memiliki sifat seperti manusia disebut...',
    options: ['Hiperbola', 'Metafora', 'Personifikasi', 'Simile'],
    correctIndex: 2
  },
  {
    subject: 'BAHASA INDONESIA',
    question: 'Struktur teks eksplanasi yang berisi gambaran umum tentang fenomena yang akan dibahas adalah...',
    options: ['Deretan penjelas', 'Pernyataan umum', 'Interpretasi', 'Orientasi'],
    correctIndex: 1
  },
  {
    subject: 'BAHASA INDONESIA',
    question: 'Penulisan kata baku yang tepat menurut Kamus Besar Bahasa Indonesia (KBBI) adalah...',
    options: ['Apotik', 'Praktek', 'Risiko', 'Nafas'],
    correctIndex: 2
  },
  {
    subject: 'BAHASA INDONESIA',
    question: 'Kalimat yang di dalamnya memerlukan objek untuk melengkapi maknanya disebut kalimat...',
    options: ['Intransitif', 'Transitif', 'Pasif', 'Imperatif'],
    correctIndex: 1
  },
  {
    subject: 'BAHASA INDONESIA',
    question: 'Bagian akhir dalam teks fabel atau cerita pendek yang berisi amanat atau perubahan watak tokoh disebut...',
    options: ['Orientasi', 'Komplikasi', 'Resolusi', 'Koda'],
    correctIndex: 3
  },

  // ================= BAHASA INGGRIS =================
  {
    subject: 'BAHASA INGGRIS',
    question: 'Choose the correct verb: "She _____ to school by bicycle every morning."',
    options: ['go', 'goes', 'going', 'gone'],
    correctIndex: 1
  },
  {
    subject: 'BAHASA INGGRIS',
    question: 'What is the past tense (Verb 2) of the word "buy"?',
    options: ['Buyed', 'Brought', 'Bought', 'Buying'],
    correctIndex: 2
  },
  {
    subject: 'BAHASA INGGRIS',
    question: 'Complete the sentence: "Mount Everest is the _____ mountain in the world."',
    options: ['high', 'higher', 'highest', 'more high'],
    correctIndex: 2
  },
  {
    subject: 'BAHASA INGGRIS',
    question: 'What is the antonym (opposite meaning) of the word "generous"?',
    options: ['Kind', 'Stingy', 'Brave', 'Polite'],
    correctIndex: 1
  },
  {
    subject: 'BAHASA INGGRIS',
    question: '"Don\'t make a noise! The baby _____ right now."',
    options: ['sleeps', 'slept', 'is sleeping', 'was sleeping'],
    correctIndex: 2
  },

  // ================= PPKn (PENDIDIKAN PANCASILA) =================
  {
    subject: 'PPKn',
    question: 'Sidang pertama BPUPKI yang membahas tentang rumusan dasar negara dilaksanakan pada tanggal...',
    options: ['29 Mei – 1 Juni 1945', '10 – 17 Juli 1945', '17 Agustus 1945', '18 Agustus 1945'],
    correctIndex: 0
  },
  {
    subject: 'PPKn',
    question: 'Lembaga negara yang berwenang mengubah dan menetapkan Undang-Undang Dasar Negara Republik Indonesia Tahun 1945 adalah...',
    options: ['DPR', 'MPR', 'Mahkamah Agung', 'Presiden'],
    correctIndex: 1
  },
  {
    subject: 'PPKn',
    question: 'Semboyan "Bhinneka Tunggal Ika" diambil dari kitab Sutasoma karangan...',
    options: ['Mpu Prapanca', 'Mpu Tantular', 'Mpu Sedah', 'Mpu Gandring'],
    correctIndex: 1
  },
  {
    subject: 'PPKn',
    question: 'Norma yang bersumber dari hati nurani manusia tentang baik dan buruknya suatu perbuatan disebut norma...',
    options: ['Agama', 'Kesusilaan', 'Kesopanan', 'Hukum'],
    correctIndex: 1
  },
  {
    subject: 'PPKn',
    question: 'Asas pemilihan umum di Indonesia disingkat menjadi LUBER JURDIL. Huruf "R" pada kata LUBER berarti...',
    options: ['Rapi', 'Rahasia', 'Resmi', 'Rakyat'],
    correctIndex: 1
  },

  // ================= INFORMATIKA / TIK =================
  {
    subject: 'INFORMATIKA',
    question: 'Komponen utama komputer yang berfungsi sebagai otak pemroses seluruh instruksi dan perhitungan adalah...',
    options: ['RAM', 'Hard Disk', 'CPU (Processor)', 'Monitor'],
    correctIndex: 2
  },
  {
    subject: 'INFORMATIKA',
    question: 'Sistem bilangan yang hanya menggunakan dua angka, yaitu 0 dan 1, dalam komputasi disebut sistem bilangan...',
    options: ['Desimal', 'Biner', 'Oktal', 'Heksadesimal'],
    correctIndex: 1
  },
  {
    subject: 'INFORMATIKA',
    question: 'Perangkat keras yang berfungsi untuk memindai dokumen fisik menjadi file digital adalah...',
    options: ['Printer', 'Plotter', 'Scanner', 'Projector'],
    correctIndex: 2
  },
  {
    subject: 'INFORMATIKA',
    question: 'Jenis memori komputer yang bersifat sementara (volatile) dan datanya akan hilang saat komputer dimatikan adalah...',
    options: ['SSD', 'RAM', 'Flashdisk', 'ROM'],
    correctIndex: 1
  }
];

class QuizBattleServer extends GameInterface {
  constructor(room, io, onFinishCallback) {
    super(room, io);
    this.onFinishCallback = onFinishCallback;

    this.arenaWidth = 1200;
    this.arenaHeight = 700;

    // Konfigurasi Kuis (10 soal acak per sesi permainan)
    this.totalRounds = 10;
    this.currentRound = 0;
    this.questionDuration = 12; // 12 detik untuk menjawab
    this.revealDuration = 3.5; // 3.5 detik melihat pembahasan/jawaban benar
    this.phase = 'QUESTION'; // 'QUESTION' | 'REVEAL'
    this.phaseTimer = this.questionDuration;

    this.questionsPool = [];
    this.currentQuestion = null;
    this.playersData = new Map(); // key: playerToken
  }

  // Mengacak soal dan mengacak posisi opsi A/B/C/D pada setiap soal
  prepareShuffledQuestions(count) {
    const shuffledBank = [...SMP_QUESTION_BANK].sort(() => Math.random() - 0.5);
    return shuffledBank.slice(0, count).map((q) => {
      const correctAnswerText = q.options[q.correctIndex];
      const shuffledOptions = [...q.options].sort(() => Math.random() - 0.5);
      return {
        subject: q.subject,
        question: q.question,
        options: shuffledOptions,
        correctIndex: shuffledOptions.indexOf(correctAnswerText)
      };
    });
  }

  onInit() {
    this.currentRound = 0;
    this.playersData.clear();

    this.questionsPool = this.prepareShuffledQuestions(this.totalRounds);

    for (const player of this.room.players.values()) {
      this.playersData.set(player.token, {
        token: player.token,
        socketId: player.socketId,
        name: player.name,
        color: player.color,
        score: 0,
        selectedOption: null, // 0, 1, 2, 3 atau null
        answerTimeRemaining: 0,
        lastPointsEarned: 0
      });
    }

    this.startNextRound();
  }

  startNextRound() {
    this.currentRound++;
    if (this.currentRound > this.totalRounds || this.questionsPool.length === 0) {
      this.endGame();
      return;
    }

    this.currentQuestion = this.questionsPool[this.currentRound - 1];
    this.phase = 'QUESTION';
    this.phaseTimer = this.questionDuration;

    for (const p of this.playersData.values()) {
      p.selectedOption = null;
      p.answerTimeRemaining = 0;
      p.lastPointsEarned = 0;
    }

    // Kirim sinyal ke semua HP untuk membuka kunci 4 tombol pilihan A/B/C/D
    this.io.to(this.room.code).emit('quiz_round_start', {
      round: this.currentRound,
      totalRounds: this.totalRounds,
      options: this.currentQuestion.options
    });
  }

  onPlayerReconnect(player) {
    const pData = this.playersData.get(player.token);
    if (pData) {
      pData.socketId = player.socketId;
      if (player.socketId && this.currentQuestion) {
        this.io.to(player.socketId).emit('quiz_sync_controller', {
          phase: this.phase,
          options: this.currentQuestion.options,
          selectedOption: pData.selectedOption
        });
      }
    }
  }

  onPlayerInput(playerToken, inputData) {
    if (this.phase !== 'QUESTION') return;

    const pData = this.playersData.get(playerToken);
    if (!pData) return;

    if (typeof inputData.choice === 'number' && inputData.choice >= 0 && inputData.choice <= 3) {
      if (pData.selectedOption !== null) return; // Jawaban sudah terkunci

      pData.selectedOption = inputData.choice;
      pData.answerTimeRemaining = Math.max(0, this.phaseTimer);

      this.triggerHaptic(pData.socketId, [40]);

      if (pData.socketId) {
        this.io.to(pData.socketId).emit('quiz_answer_locked', {
          choice: pData.selectedOption
        });
      }

      // Percepat waktu ke 1 detik jika semua pemain aktif sudah mengunci jawaban
      const connectedPlayers = Array.from(this.playersData.values()).filter(p => {
        const roomP = this.room.players.get(p.token);
        return roomP && roomP.connected;
      });

      const allAnswered = connectedPlayers.length > 0 && connectedPlayers.every(p => p.selectedOption !== null);
      if (allAnswered && this.phaseTimer > 1.0) {
        this.phaseTimer = 1.0;
      }
    }
  }

  evaluateAnswers() {
    this.phase = 'REVEAL';
    this.phaseTimer = this.revealDuration;

    const correctIdx = this.currentQuestion.correctIndex;

    for (const p of this.playersData.values()) {
      if (p.selectedOption === correctIdx) {
        const speedBonus = Math.round((p.answerTimeRemaining / this.questionDuration) * 50);
        const earned = 100 + speedBonus;
        p.score += earned;
        p.lastPointsEarned = earned;
        this.triggerHaptic(p.socketId, [40, 30, 90]);
      } else {
        p.lastPointsEarned = 0;
        this.triggerHaptic(p.socketId, [160]);
      }

      const roomPlayer = this.room.players.get(p.token);
      if (roomPlayer) {
        roomPlayer.score = p.score;
      }

      if (p.socketId) {
        this.io.to(p.socketId).emit('quiz_round_result', {
          isCorrect: p.selectedOption === correctIdx,
          earned: p.lastPointsEarned,
          correctIndex: correctIdx
        });
      }
    }
  }

  onUpdate(dt) {
    this.phaseTimer -= dt;

    if (this.phase === 'QUESTION' && this.phaseTimer <= 0) {
      this.evaluateAnswers();
    } else if (this.phase === 'REVEAL' && this.phaseTimer <= 0) {
      this.startNextRound();
    }
  }

  getState() {
    return {
      arena: {
        width: this.arenaWidth,
        height: this.arenaHeight
      },
      round: this.currentRound,
      totalRounds: this.totalRounds,
      phase: this.phase,
      timeRemaining: Math.ceil(Math.max(0, this.phaseTimer)),
      subject: this.currentQuestion ? this.currentQuestion.subject : '',
      question: this.currentQuestion ? this.currentQuestion.question : '',
      options: this.currentQuestion ? this.currentQuestion.options : [],
      correctIndex: this.phase === 'REVEAL' && this.currentQuestion ? this.currentQuestion.correctIndex : null,
      players: Array.from(this.playersData.values()).map(p => ({
        token: p.token,
        name: p.name,
        color: p.color,
        score: p.score,
        hasAnswered: p.selectedOption !== null,
        selectedOption: this.phase === 'REVEAL' ? p.selectedOption : null,
        lastPointsEarned: p.lastPointsEarned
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

module.exports = QuizBattleServer;