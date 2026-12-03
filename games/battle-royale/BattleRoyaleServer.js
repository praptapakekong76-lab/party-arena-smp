const GameInterface = require('../../core/GameInterface');

// Bank 60 Soal Lintas Mata Pelajaran SMP Kelas 7, 8, dan 9
const SMP_QUESTION_BANK = [
  // === MATEMATIKA (KELAS 7 - 9) ===
  { subject: 'MTK • KLS 7', q: 'Hasil dari -15 + 8 × (-3) adalah...', options: ['-39', '21', '-9', '39'], answer: 0 },
  { subject: 'MTK • KLS 7', q: 'Bentuk sederhana dari 3(2x - 4) + 5x adalah...', options: ['11x - 12', '11x - 4', '6x - 12', '8x - 12'], answer: 0 },
  { subject: 'MTK • KLS 7', q: 'Jika 4x - 7 = 13, maka nilai dari x + 3 adalah...', options: ['8', '5', '6', '9'], answer: 0 },
  { subject: 'MTK • KLS 7', q: 'Sebuah toko memberi diskon 20% untuk baju seharga Rp150.000. Harga bayarnya adalah...', options: ['Rp120.000', 'Rp130.000', 'Rp115.000', 'Rp125.000'], answer: 0 },
  { subject: 'MTK • KLS 8', q: 'Sisi siku-siku segitiga adalah 6 cm dan 8 cm. Panjang sisi miringnya adalah...', options: ['10 cm', '12 cm', '14 cm', '9 cm'], answer: 0 },
  { subject: 'MTK • KLS 8', q: 'Gradien garis yang melalui titik (0, 0) dan (4, 12) adalah...', options: ['3', '4', '1/3', '8'], answer: 0 },
  { subject: 'MTK • KLS 8', q: 'Suku ke-10 dari barisan aritmetika 2, 5, 8, 11, ... adalah...', options: ['29', '26', '32', '27'], answer: 0 },
  { subject: 'MTK • KLS 9', q: 'Nilai dari 2³ × 2⁴ adalah...', options: ['128', '64', '32', '256'], answer: 0 },
  { subject: 'MTK • KLS 9', q: 'Akar-akar persamaan kuadrat x² - 5x + 6 = 0 adalah...', options: ['2 dan 3', '-2 dan -3', '1 dan 6', '-1 dan 6'], answer: 0 },
  { subject: 'MTK • KLS 9', q: 'Volume tabung dengan jari-jari 7 cm dan tinggi 10 cm (π = 22/7) adalah...', options: ['1.540 cm³', '440 cm³', '770 cm³', '1.450 cm³'], answer: 0 },

  // === IPA - FISIKA & KIMIA (KELAS 7 - 9) ===
  { subject: 'IPA • KLS 7', q: 'Satuan Internasional (SI) untuk suhu adalah...', options: ['Kelvin', 'Celcius', 'Fahrenheit', 'Reamur'], answer: 0 },
  { subject: 'IPA • KLS 7', q: 'Perubahan wujud zat dari gas langsung menjadi padat disebut...', options: ['Deposisi / Mengkristal', 'Menyublim', 'Mengembun', 'Membeku'], answer: 0 },
  { subject: 'IPA • KLS 7', q: 'Larutan yang mengubah kertas lakmus biru menjadi merah bersifat...', options: ['Asam', 'Basa', 'Netral', 'Garam'], answer: 0 },
  { subject: 'IPA • KLS 8', q: 'Gaya sebesar 60 N bekerja pada benda bermassa 15 kg. Percepatan benda adalah...', options: ['4 m/s²', '900 m/s²', '45 m/s²', '0,25 m/s²'], answer: 0 },
  { subject: 'IPA • KLS 8', q: 'Tuas golongan pertama memiliki titik tumpu yang berada di...', options: ['Antara beban dan kuasa', 'Ujung dekat beban', 'Ujung dekat kuasa', 'Luar lengan kuasa'], answer: 0 },
  { subject: 'IPA • KLS 8', q: 'Bunyi dengan frekuensi di atas 20.000 Hz yang dapat didengar kelelawar disebut...', options: ['Ultrasonik', 'Infrasonik', 'Audiosonik', 'Supersonik'], answer: 0 },
  { subject: 'IPA • KLS 9', q: 'Hambatan 12 Ohm dialiri arus 2 Ampere. Besar tegangan listriknya adalah...', options: ['24 Volt', '6 Volt', '14 Volt', '10 Volt'], answer: 0 },
  { subject: 'IPA • KLS 9', q: 'Partikel atom yang bermuatan listrik negatif disebut...', options: ['Elektron', 'Proton', 'Neutron', 'Positron'], answer: 0 },
  { subject: 'IPA • KLS 9', q: 'Kutub magnet senama jika didekatkan akan saling...', options: ['Tolak-menolak', 'Tarik-menarik', 'Menempel kuat', 'Netral'], answer: 0 },

  // === IPA - BIOLOGI (KELAS 7 - 9) ===
  { subject: 'BIOLOGI • KLS 7', q: 'Organel sel tumbuhan yang berfungsi sebagai tempat fotosintesis adalah...', options: ['Kloroplas', 'Mitokondria', 'Ribosom', 'Vakuola'], answer: 0 },
  { subject: 'BIOLOGI • KLS 7', q: 'Simbiosis antara ikan badut dan anemon laut merupakan contoh simbiosis...', options: ['Mutualisme', 'Parasitisme', 'Komensalisme', 'Amensalisme'], answer: 0 },
  { subject: 'BIOLOGI • KLS 8', q: 'Enzim amilase pada air liur berfungsi mengubah amilum menjadi...', options: ['Gula / Maltosa', 'Asam amino', 'Asam lemak', 'Pepton'], answer: 0 },
  { subject: 'BIOLOGI • KLS 8', q: 'Bagian darah yang berfungsi mengangkut oksigen ke seluruh tubuh adalah...', options: ['Eritrosit (Sel darah merah)', 'Leukosit', 'Trombosit', 'Plasma darah'], answer: 0 },
  { subject: 'BIOLOGI • KLS 8', q: 'Pertukaran gas oksigen dan karbon dioksida di paru-paru terjadi pada...', options: ['Alveolus', 'Bronkus', 'Trakea', 'Laring'], answer: 0 },
  { subject: 'BIOLOGI • KLS 9', q: 'Persilangan monohibrid dominan penuh menghasilkan rasio fenotipe F2 sebesar...', options: ['3 : 1', '1 : 2 : 1', '9 : 3 : 3 : 1', '1 : 1'], answer: 0 },
  { subject: 'BIOLOGI • KLS 9', q: 'Mikroorganisme yang berperan dalam pembuatan tempe adalah...', options: ['Rhizopus oryzae', 'Saccharomyces cerevisiae', 'Lactobacillus bulgaricus', 'Aspergillus wentii'], answer: 0 },

  // === IPS (KELAS 7 - 9) ===
  { subject: 'IPS • KLS 7', q: 'Letak geografis Indonesia berada di antara dua benua, yaitu...', options: ['Asia dan Australia', 'Asia dan Eropa', 'Amerika dan Australia', 'Asia dan Afrika'], answer: 0 },
  { subject: 'IPS • KLS 7', q: 'Kerajaan Hindu tertua di Indonesia yang terletak di Kalimantan Timur adalah...', options: ['Kutai', 'Tarumanegara', 'Majapahit', 'Sriwijaya'], answer: 0 },
  { subject: 'IPS • KLS 7', q: 'Tindakan manusia untuk memenuhi kebutuhan hidup dengan pengorbanan sekecil-kecilnya disebut...', options: ['Prinsip ekonomi', 'Motif ekonomi', 'Hukum permintaan', 'Konsumsi'], answer: 0 },
  { subject: 'IPS • KLS 8', q: 'Organisasi pergerakan nasional pertama di Indonesia yang berdiri pada 20 Mei 1908 adalah...', options: ['Budi Utomo', 'Sarekat Islam', 'Indische Partij', 'Perhimpunan Indonesia'], answer: 0 },
  { subject: 'IPS • KLS 8', q: 'Satu-satunya negara anggota ASEAN yang tidak pernah dijajah bangsa Eropa adalah...', options: ['Thailand', 'Malaysia', 'Singapura', 'Brunei Darussalam'], answer: 0 },
  { subject: 'IPS • KLS 8', q: 'Perpindahan penduduk dari desa ke kota untuk mencari pekerjaan disebut...', options: ['Urbanisasi', 'Transmigrasi', 'Imigrasi', 'Emigrasi'], answer: 0 },
  { subject: 'IPS • KLS 9', q: 'Benua terluas di permukaan bumi adalah Benua...', options: ['Asia', 'Afrika', 'Amerika', 'Eropa'], answer: 0 },
  { subject: 'IPS • KLS 9', q: 'Peristiwa Rengasdengklok bertujuan untuk...', options: ['Menjauhkan Soekarno-Hatta dari pengaruh Jepang', 'Menyusun naskah UUD 1945', 'Membentuk BPUPKI', 'Menyerah kepada Sekutu'], answer: 0 },
  { subject: 'IPS • KLS 9', q: 'Perdagangan yang dilakukan antarnegara melewati batas negara disebut perdagangan...', options: ['Internasional', 'Bilateral', 'Lokal', 'Domestik'], answer: 0 },

  // === BAHASA INDONESIA (KELAS 7 - 9) ===
  { subject: 'B. INDO • KLS 7', q: 'Majas yang melukiskan benda mati seolah-olah hidup seperti manusia disebut...', options: ['Personifikasi', 'Hiperbola', 'Metafora', 'Simile'], answer: 0 },
  { subject: 'B. INDO • KLS 7', q: 'Struktur teks deskripsi yang berisi gambaran umum objek disebut...', options: ['Identifikasi', 'Deskripsi bagian', 'Simpulan', 'Orientasi'], answer: 0 },
  { subject: 'B. INDO • KLS 8', q: 'Unsur berita yang menanyakan alasan terjadinya suatu peristiwa adalah...', options: ['Why (Mengapa)', 'What (Apa)', 'Where (Di mana)', 'When (Kapan)'], answer: 0 },
  { subject: 'B. INDO • KLS 8', q: 'Penulisan kata baku yang tepat menurut KBBI adalah...', options: ['Apotek', 'Apotik', 'Aktifitas', 'Praktek'], answer: 0 },
  { subject: 'B. INDO • KLS 9', q: 'Bagian awal struktur teks cerita pendek (cerpen) yang mengenalkan tokoh dan latar adalah...', options: ['Orientasi', 'Komplikasi', 'Resolusi', 'Koda'], answer: 0 },
  { subject: 'B. INDO • KLS 9', q: 'Kalimat yang bertujuan meyakinkan pembaca dalam teks pidato persuasif bersifat...', options: ['Mengajak / Memengaruhi', 'Memerintah keras', 'Menyindir', 'Menceritakan masa lalu'], answer: 0 },

  // === BAHASA INGGRIS (KELAS 7 - 9) ===
  { subject: 'B. ING • KLS 7', q: 'She ___ to school by bicycle every morning.', options: ['goes', 'go', 'going', 'went'], answer: 0 },
  { subject: 'B. ING • KLS 7', q: 'What is the opposite (lawan kata) of "Expensive"?', options: ['Cheap', 'Big', 'Heavy', 'Fast'], answer: 0 },
  { subject: 'B. ING • KLS 8', q: 'They ___ football in the yard yesterday afternoon.', options: ['played', 'play', 'plays', 'playing'], answer: 0 },
  { subject: 'B. ING • KLS 8', q: 'Mount Everest is the ___ mountain in the world.', options: ['highest', 'higher', 'high', 'most high'], answer: 0 },
  { subject: 'B. ING • KLS 9', q: 'The letter ___ by Rina two days ago. (Passive Voice)', options: ['was written', 'is written', 'wrote', 'writes'], answer: 0 },
  { subject: 'B. ING • KLS 9', q: 'A text that tells how to make or operate something step by step is called...', options: ['Procedure Text', 'Narrative Text', 'Recount Text', 'Report Text'], answer: 0 },

  // === PPKn (KELAS 7 - 9) ===
  { subject: 'PPKn • KLS 7', q: 'Ketua Badan Penyelidik Usaha-usaha Persiapan Kemerdekaan Indonesia (BPUPKI) adalah...', options: ['Dr. K.R.T. Radjiman Wedyodiningrat', 'Ir. Soekarno', 'Drs. Moh. Hatta', 'Mr. Soepomo'], answer: 0 },
  { subject: 'PPKn • KLS 7', q: 'Semboyan "Bhinneka Tunggal Ika" diambil dari kitab Sutasoma karangan...', options: ['Mpu Tantular', 'Mpu Prapanca', 'Mpu Sedah', 'Mpu Gandring'], answer: 0 },
  { subject: 'PPKn • KLS 8', q: 'Kedudukan Pancasila sebagai sumber dari segala sumber hukum negara disebut...', options: ['Dasar Negara', 'Pandangan Hidup', 'Perjanjian Luhur', 'Ideologi Terbuka'], answer: 0 },
  { subject: 'PPKn • KLS 8', q: 'Sumpah Pemuda diikrarkan pada tanggal...', options: ['28 Oktober 1928', '20 Mei 1908', '17 Agustus 1945', '10 November 1945'], answer: 0 },
  { subject: 'PPKn • KLS 9', q: 'Bentuk pemerintahan negara Republik Indonesia menurut Pasal 1 Ayat 1 UUD 1945 adalah...', options: ['Negara Kesatuan berbentuk Republik', 'Negara Serikat', 'Monarki Konstitusional', 'Federasi'], answer: 0 },
  { subject: 'PPKn • KLS 9', q: 'Lembaga negara yang berwenang menguji undang-undang terhadap UUD 1945 adalah...', options: ['Mahkamah Konstitusi (MK)', 'Mahkamah Agung (MA)', 'Komisi Yudisial (KY)', 'DPR'], answer: 0 },

  // === INFORMATIKA / TIK (KELAS 7 - 9) ===
  { subject: 'TIK • KLS 7', q: 'Perangkat keras komputer yang berfungsi sebagai otak pemroses data adalah...', options: ['CPU / Processor', 'Monitor', 'Keyboard', 'Printer'], answer: 0 },
  { subject: 'TIK • KLS 7', q: 'Tombol pintasan (shortcut) untuk menyalin teks atau file adalah...', options: ['Ctrl + C', 'Ctrl + V', 'Ctrl + X', 'Ctrl + Z'], answer: 0 },
  { subject: 'TIK • KLS 8', q: 'Bilangan desimal 10 jika diubah ke dalam sistem bilangan biner menjadi...', options: ['1010', '1100', '1001', '1110'], answer: 0 },
  { subject: 'TIK • KLS 8', q: 'Jaringan komputer yang mencakup area lokal seperti satu gedung sekolah disebut...', options: ['LAN (Local Area Network)', 'WAN', 'MAN', 'PAN'], answer: 0 },
  { subject: 'TIK • KLS 9', q: 'Perangkat lunak pengolah angka seperti Microsoft Excel menyimpan file dengan ekstensi standar...', options: ['.xlsx', '.docx', '.pptx', '.mp4'], answer: 0 },
  { subject: 'TIK • KLS 9', q: 'Langkah-langkah logis dan sistematis untuk menyelesaikan masalah dalam pemrograman disebut...', options: ['Algoritma', 'Hardware', 'Browser', 'Bandwidth'], answer: 0 },
  { subject: 'IPA • KLS 9', q: 'Bagian mata manusia yang berfungsi mengatur banyak sedikitnya cahaya yang masuk adalah...', options: ['Pupil / Iris', 'Retina', 'Kornea', 'Saraf optik'], answer: 0 }
];

class BattleRoyaleServer extends GameInterface {
  constructor(room, io, onFinishCallback) {
    super(room, io);
    this.onFinishCallback = onFinishCallback;

    this.arenaWidth = 1200;
    this.arenaHeight = 700;

    // Konfigurasi Battle Royale
    this.questionDuration = 12; // 12 detik per soal
    this.revealDuration = 3.5;  // 3,5 detik tampilkan kunci jawaban
    this.elimDuration = 5.5;    // 5,5 detik pengumuman eliminasi setiap 3 soal
    this.questionsPerElimination = 3;
    this.maxQuestions = 18;     // Maksimal 18 soal (6 gelombang eliminasi)

    this.phase = 'QUESTION';    // QUESTION | REVEAL | ELIMINATION
    this.phaseTimer = this.questionDuration;
    this.questionNumber = 0;

    this.questionPool = [];
    this.currentQuestion = null;
    this.shuffledOptions = [];
    this.correctOptionIndex = 0;
    this.recentEliminated = [];

    this.playersData = new Map();
  }

  // Acak urutan soal dan acak posisi pilihan A/B/C/D
  prepareQuestionPool() {
    const cloned = [...SMP_QUESTION_BANK].sort(() => Math.random() - 0.5);
    this.questionPool = cloned.slice(0, this.maxQuestions);
  }

  onInit() {
    this.playersData.clear();
    this.questionNumber = 0;
    this.recentEliminated = [];
    this.prepareQuestionPool();

    for (const player of this.room.players.values()) {
      this.playersData.set(player.token, {
        token: player.token,
        socketId: player.socketId,
        name: player.name,
        color: player.color,
        score: 0,
        eliminated: false,
        eliminatedAtQuestion: null,
        selectedOption: null,
        answerTimeLeft: 0,
        lastRoundCorrect: false,
        lastEarned: 0
      });
    }

    this.startNextQuestion();
  }

  getActivePlayers() {
    return Array.from(this.playersData.values()).filter(p => !p.eliminated);
  }

  startNextQuestion() {
    const activePlayers = this.getActivePlayers();

    // Berhenti jika tinggal 1 juara bertahan atau bank soal sesi ini habis
    if ((this.playersData.size > 1 && activePlayers.length <= 1) || this.questionNumber >= this.questionPool.length) {
      this.endGame();
      return;
    }

    const qObj = this.questionPool[this.questionNumber];
    this.questionNumber += 1;
    this.currentQuestion = qObj;

    // Acak urutan pilihan A, B, C, D
    const indexedOpts = qObj.options.map((text, idx) => ({
      text,
      isCorrect: idx === qObj.answer
    })).sort(() => Math.random() - 0.5);

    this.shuffledOptions = indexedOpts.map(o => o.text);
    this.correctOptionIndex = indexedOpts.findIndex(o => o.isCorrect);

    this.phase = 'QUESTION';
    this.phaseTimer = this.questionDuration;
    this.recentEliminated = [];

    for (const p of this.playersData.values()) {
      p.selectedOption = null;
      p.answerTimeLeft = 0;
      p.lastRoundCorrect = false;
      p.lastEarned = 0;
    }

    // Kirim tampilan tombol A/B/C/D ke HP peserta yang masih bertahan
    for (const p of this.playersData.values()) {
      if (!p.socketId) continue;

      if (p.eliminated) {
        this.io.to(p.socketId).emit('br_eliminated_status', {
          eliminated: true,
          eliminatedAtQuestion: p.eliminatedAtQuestion,
          score: p.score
        });
      } else {
        this.io.to(p.socketId).emit('quiz_round_start', {
          round: this.questionNumber,
          totalRounds: this.questionPool.length,
          options: this.shuffledOptions
        });
      }
    }
  }

  onPlayerReconnect(player) {
    const pData = this.playersData.get(player.token);
    if (!pData) return;

    pData.socketId = player.socketId;
    if (pData.eliminated) {
      this.io.to(pData.socketId).emit('br_eliminated_status', {
        eliminated: true,
        eliminatedAtQuestion: pData.eliminatedAtQuestion,
        score: pData.score
      });
    } else {
      this.io.to(pData.socketId).emit('quiz_sync_controller', {
        options: this.shuffledOptions,
        selectedOption: pData.selectedOption
      });
    }
  }

  onPlayerInput(playerToken, inputData) {
    if (this.phase !== 'QUESTION') return;

    const pData = this.playersData.get(playerToken);
    if (!pData || pData.eliminated || pData.selectedOption !== null) return;

    const choice = inputData.choice;
    if (typeof choice === 'number' && choice >= 0 && choice <= 3) {
      pData.selectedOption = choice;
      pData.answerTimeLeft = Math.max(0, this.phaseTimer);

      this.triggerHaptic(pData.socketId, [35]);
      if (pData.socketId) {
        this.io.to(pData.socketId).emit('quiz_answer_locked', { choice });
      }
    }
  }

  revealQuestionAnswer() {
    this.phase = 'REVEAL';
    this.phaseTimer = this.revealDuration;

    for (const p of this.playersData.values()) {
      if (p.eliminated) continue;

      if (p.selectedOption === this.correctOptionIndex) {
        const speedBonus = Math.round((p.answerTimeLeft / this.questionDuration) * 50);
        const earned = 100 + speedBonus;
        p.score += earned;
        p.lastRoundCorrect = true;
        p.lastEarned = earned;

        const roomPlayer = this.room.players.get(p.token);
        if (roomPlayer) roomPlayer.score = p.score;

        this.triggerHaptic(p.socketId, [40, 30, 80]);
      } else {
        p.lastRoundCorrect = false;
        p.lastEarned = 0;
        this.triggerHaptic(p.socketId, [120]);
      }

      if (p.socketId) {
        this.io.to(p.socketId).emit('quiz_round_result', {
          isCorrect: p.lastRoundCorrect,
          earned: p.lastEarned
        });
      }
    }
  }

  runEliminationPhase() {
    const activePlayers = this.getActivePlayers();

    // Jika hanya 1 pemain (uji coba solo) atau sudah tinggal 1 orang, lewati eliminasi
    if (activePlayers.length <= 1) {
      this.startNextQuestion();
      return;
    }

    this.phase = 'ELIMINATION';
    this.phaseTimer = this.elimDuration;

    // Urutkan pemain aktif dari skor TERENDAH ke tertinggi
    const sortedAsc = [...activePlayers].sort((a, b) => a.score - b.score);

    // Hitung jumlah yang dieliminasi: ~25% terbawah (minimal 1 orang, sisakan minimal 1 pemenang)
    const maxCanEliminate = activePlayers.length - 1;
    const rawCut = Math.max(1, Math.floor(activePlayers.length * 0.25));
    const eliminateCount = Math.min(rawCut, maxCanEliminate);

    const victims = sortedAsc.slice(0, eliminateCount);
    this.recentEliminated = [];

    for (const v of victims) {
      v.eliminated = true;
      v.eliminatedAtQuestion = this.questionNumber;
      this.recentEliminated.push({
        token: v.token,
        name: v.name,
        color: v.color,
        score: v.score
      });

      this.triggerHaptic(v.socketId, [200, 80, 200]);
      if (v.socketId) {
        this.io.to(v.socketId).emit('br_eliminated_status', {
          eliminated: true,
          eliminatedAtQuestion: this.questionNumber,
          score: v.score
        });
      }
    }
  }

  onUpdate(dt) {
    this.phaseTimer -= dt;

    if (this.phase === 'QUESTION') {
      const activePlayers = this.getActivePlayers();
      const allAnswered = activePlayers.length > 0 && activePlayers.every(p => p.selectedOption !== null);

      if (allAnswered || this.phaseTimer <= 0) {
        this.revealQuestionAnswer();
      }
    } else if (this.phase === 'REVEAL') {
      if (this.phaseTimer <= 0) {
        // Setiap kelipatan 3 pertanyaan -> Lakukan Eliminasi Skor Terbawah!
        if (this.questionNumber % this.questionsPerElimination === 0) {
          this.runEliminationPhase();
        } else {
          this.startNextQuestion();
        }
      }
    } else if (this.phase === 'ELIMINATION') {
      if (this.phaseTimer <= 0) {
        const remaining = this.getActivePlayers();
        if (this.playersData.size > 1 && remaining.length <= 1) {
          this.endGame();
        } else {
          this.startNextQuestion();
        }
      }
    }
  }

  getState() {
    const activeCount = this.getActivePlayers().length;
    const questionsUntilElim = this.questionsPerElimination - ((this.questionNumber - 1) % this.questionsPerElimination) - 1;

    return {
      arena: {
        width: this.arenaWidth,
        height: this.arenaHeight
      },
      timeRemaining: Math.max(0, Math.ceil(this.phaseTimer)),
      phase: this.phase,
      questionNumber: this.questionNumber,
      maxQuestions: this.questionPool.length,
      questionsUntilElim,
      activeCount,
      totalCount: this.playersData.size,
      subject: this.currentQuestion ? this.currentQuestion.subject : '',
      questionText: this.currentQuestion ? this.currentQuestion.q : '',
      options: this.shuffledOptions,
      correctOptionIndex: this.phase === 'REVEAL' ? this.correctOptionIndex : null,
      recentEliminated: this.recentEliminated,
      players: Array.from(this.playersData.values()).map(p => ({
        token: p.token,
        name: p.name,
        color: p.color,
        score: p.score,
        eliminated: p.eliminated,
        eliminatedAtQuestion: p.eliminatedAtQuestion,
        hasAnswered: p.selectedOption !== null,
        selectedOption: this.phase === 'REVEAL' ? p.selectedOption : null,
        lastRoundCorrect: p.lastRoundCorrect
      }))
    };
  }

  endGame() {
    this.isRunning = false;

    // Peringkat akhir: yang bertahan paling lama + skor tertinggi berada di posisi teratas
    const leaderboard = Array.from(this.playersData.values())
      .map(p => ({
        token: p.token,
        name: p.name,
        color: p.color,
        score: p.score,
        survived: !p.eliminated,
        eliminatedAtQuestion: p.eliminatedAtQuestion || 999
      }))
      .sort((a, b) => {
        if (a.survived !== b.survived) return a.survived ? -1 : 1;
        if (a.eliminatedAtQuestion !== b.eliminatedAtQuestion) return b.eliminatedAtQuestion - a.eliminatedAtQuestion;
        return b.score - a.score;
      });

    if (this.onFinishCallback) {
      this.onFinishCallback(leaderboard);
    }
  }
}

module.exports = BattleRoyaleServer;