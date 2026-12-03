const GameInterface = require('../../core/GameInterface');

// Bank Resep Senyawa Kimia Kurikulum IPA SMP
const MOLECULE_RECIPES = [
  {
    name: 'Air',
    formula: 'H₂O',
    requirements: { H: 2, O: 1 }
  },
  {
    name: 'Karbon Dioksida',
    formula: 'CO₂',
    requirements: { C: 1, O: 2 }
  },
  {
    name: 'Garam Dapur',
    formula: 'NaCl',
    requirements: { Na: 1, Cl: 1 }
  },
  {
    name: 'Metana (Gas Alam)',
    formula: 'CH₄',
    requirements: { C: 1, H: 4 }
  },
  {
    name: 'Amonia',
    formula: 'NH₃',
    requirements: { N: 1, H: 3 }
  },
  {
    name: 'Asam Klorida',
    formula: 'HCl',
    requirements: { H: 1, Cl: 1 }
  },
  {
    name: 'Oksigen Murni',
    formula: 'O₂',
    requirements: { O: 2 }
  }
];

const ATOM_STYLES = {
  H: { color: '#38bdf8', textColor: '#0f172a' },  // Biru Muda
  O: { color: '#ef4444', textColor: '#ffffff' },  // Merah
  C: { color: '#64748b', textColor: '#ffffff' },  // Abu Gelap
  Na: { color: '#a855f7', textColor: '#ffffff' }, // Ungu
  Cl: { color: '#22c55e', textColor: '#0f172a' }, // Hijau
  N: { color: '#f59e0b', textColor: '#0f172a' }   // Oranye/Kuning
};

class ChemLabServer extends GameInterface {
  constructor(room, io, onFinishCallback) {
    super(room, io);
    this.onFinishCallback = onFinishCallback;

    this.arenaWidth = 1200;
    this.arenaHeight = 700;
    this.topHUDHeight = 100;

    // Konfigurasi Gameplay
    this.duration = 75; // 75 detik eksperimen lab
    this.timeRemaining = this.duration;
    this.playerRadius = 26;
    this.atomRadius = 20;
    this.maxAtoms = 14;

    // Fisika
    this.moveAcceleration = 1800;
    this.friction = 0.88;
    this.dashImpulse = 850;
    this.dashCooldownDuration = 1.5;

    this.entities = new Map();
    this.atoms = [];
    this.atomIdCounter = 0;
  }

  onInit() {
    this.timeRemaining = this.duration;
    this.entities.clear();
    this.atoms = [];

    const playersArray = Array.from(this.room.players.values());
    const count = playersArray.length;
    const centerX = this.arenaWidth / 2;
    const centerY = this.topHUDHeight + (this.arenaHeight - this.topHUDHeight) / 2;
    const spawnRadius = Math.min(this.arenaWidth, this.arenaHeight - this.topHUDHeight) * 0.25;

    playersArray.forEach((player, index) => {
      const angle = (index / count) * Math.PI * 2;
      const startX = count === 1 ? centerX : centerX + Math.cos(angle) * spawnRadius;
      const startY = count === 1 ? centerY : centerY + Math.sin(angle) * spawnRadius;

      const entity = {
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
        dashFlashTimer: 0,
        stunTimer: 0,
        feedbackText: '',
        feedbackColor: '#ffffff',
        feedbackTimer: 0,
        currentRecipe: null,
        collected: {}
      };

      this.assignNewRecipe(entity);
      this.entities.set(player.token, entity);
    });

    // Munculkan atom-atom awal di laboratorium
    for (let i = 0; i < this.maxAtoms; i++) {
      this.spawnAtom();
    }
  }

  assignNewRecipe(entity) {
    // Pilih resep acak yang berbeda dari resep sebelumnya jika memungkinkan
    let candidates = MOLECULE_RECIPES;
    if (entity.currentRecipe) {
      candidates = MOLECULE_RECIPES.filter(r => r.formula !== entity.currentRecipe.formula);
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    entity.currentRecipe = chosen;
    entity.collected = {};
    for (const symbol of Object.keys(chosen.requirements)) {
      entity.collected[symbol] = 0;
    }
  }

  spawnAtom() {
    // Prioritaskan memunculkan unsur yang sedang dibutuhkan oleh pemain di arena
    const neededSymbols = [];
    for (const p of this.entities.values()) {
      if (!p.currentRecipe) continue;
      for (const [sym, reqCount] of Object.entries(p.currentRecipe.requirements)) {
        const have = p.collected[sym] || 0;
        if (have < reqCount) {
          neededSymbols.push(sym);
        }
      }
    }

    const allSymbols = Object.keys(ATOM_STYLES);
    let chosenSymbol;
    if (neededSymbols.length > 0 && Math.random() < 0.7) {
      chosenSymbol = neededSymbols[Math.floor(Math.random() * neededSymbols.length)];
    } else {
      chosenSymbol = allSymbols[Math.floor(Math.random() * allSymbols.length)];
    }

    const margin = 50;
    const speed = 45 + Math.random() * 45;
    const angle = Math.random() * Math.PI * 2;

    this.atoms.push({
      id: ++this.atomIdCounter,
      symbol: chosenSymbol,
      color: ATOM_STYLES[chosenSymbol].color,
      textColor: ATOM_STYLES[chosenSymbol].textColor,
      x: margin + Math.random() * (this.arenaWidth - margin * 2),
      y: this.topHUDHeight + margin + Math.random() * (this.arenaHeight - this.topHUDHeight - margin * 2),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: this.atomRadius
    });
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

    if (typeof inputData.dx === 'number' && typeof inputData.dy === 'number') {
      const mag = Math.hypot(inputData.dx, inputData.dy);
      if (mag > 1) {
        entity.input.dx = inputData.dx / mag;
        entity.input.dy = inputData.dy / mag;
      } else {
        entity.input.dx = inputData.dx;
        entity.input.dy = inputData.dy;
      }

      if (mag > 0.15) {
        entity.lastDir.dx = entity.input.dx / mag;
        entity.lastDir.dy = entity.input.dy / mag;
      }
    }

    if (inputData.dash && entity.dashCooldown <= 0 && entity.stunTimer <= 0) {
      entity.vx += entity.lastDir.dx * this.dashImpulse;
      entity.vy += entity.lastDir.dy * this.dashImpulse;
      entity.dashCooldown = this.dashCooldownDuration;
      entity.dashFlashTimer = 0.25;
      this.triggerHaptic(entity.socketId, [30]);
    }
  }

  onUpdate(dt) {
    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.endRound();
      return;
    }

    const entitiesList = Array.from(this.entities.values());

    // 1. Update Gerakan Atom Mengapung
    for (const atom of this.atoms) {
      atom.x += atom.vx * dt;
      atom.y += atom.vy * dt;

      if (atom.x - atom.radius < 0) {
        atom.x = atom.radius;
        atom.vx = Math.abs(atom.vx);
      } else if (atom.x + atom.radius > this.arenaWidth) {
        atom.x = this.arenaWidth - atom.radius;
        atom.vx = -Math.abs(atom.vx);
      }

      if (atom.y - atom.radius < this.topHUDHeight) {
        atom.y = this.topHUDHeight + atom.radius;
        atom.vy = Math.abs(atom.vy);
      } else if (atom.y + atom.radius > this.arenaHeight) {
        atom.y = this.arenaHeight - atom.radius;
        atom.vy = -Math.abs(atom.vy);
      }
    }

    // 2. Update Gerakan Pemain
    for (const p of entitiesList) {
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.dashFlashTimer > 0) p.dashFlashTimer = Math.max(0, p.dashFlashTimer - dt);
      if (p.stunTimer > 0) p.stunTimer = Math.max(0, p.stunTimer - dt);
      if (p.feedbackTimer > 0) p.feedbackTimer = Math.max(0, p.feedbackTimer - dt);

      // Jika sedang terkena stun (salah ambil atom), kecepatan berkurang 65%
      const speedMultiplier = p.stunTimer > 0 ? 0.35 : 1.0;

      p.vx += p.input.dx * this.moveAcceleration * speedMultiplier * dt;
      p.vy += p.input.dy * this.moveAcceleration * speedMultiplier * dt;

      p.vx *= this.friction;
      p.vy *= this.friction;

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x - p.radius < 0) {
        p.x = p.radius;
        p.vx = Math.abs(p.vx) * 0.7;
      } else if (p.x + p.radius > this.arenaWidth) {
        p.x = this.arenaWidth - p.radius;
        p.vx = -Math.abs(p.vx) * 0.7;
      }

      if (p.y - p.radius < this.topHUDHeight) {
        p.y = this.topHUDHeight + p.radius;
        p.vy = Math.abs(p.vy) * 0.7;
      } else if (p.y + p.radius > this.arenaHeight) {
        p.y = this.arenaHeight - p.radius;
        p.vy = -Math.abs(p.vy) * 0.7;
      }
    }

    // 3. Tumbukan Antar-Pemain
    for (let i = 0; i < entitiesList.length; i++) {
      for (let j = i + 1; j < entitiesList.length; j++) {
        const p1 = entitiesList[i];
        const p2 = entitiesList[j];

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy);
        const minDist = p1.radius + p2.radius;

        if (dist < minDist && dist > 0) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) / 2;

          p1.x -= nx * overlap;
          p1.y -= ny * overlap;
          p2.x += nx * overlap;
          p2.y += ny * overlap;

          const rvx = p2.vx - p1.vx;
          const rvy = p2.vy - p1.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            const restitution = 1.35;
            const impulse = -(1 + restitution) * velAlongNormal / 2;
            p1.vx -= impulse * nx;
            p1.vy -= impulse * ny;
            p2.vx += impulse * nx;
            p2.vy += impulse * ny;

            this.triggerHaptic(p1.socketId, [40]);
            this.triggerHaptic(p2.socketId, [40]);
          }
        }
      }
    }

    // 4. Deteksi Pengambilan Atom oleh Pemain
    for (const p of entitiesList) {
      for (let i = this.atoms.length - 1; i >= 0; i--) {
        const atom = this.atoms[i];
        const dist = Math.hypot(p.x - atom.x, p.y - atom.y);

        if (dist < p.radius + atom.radius) {
          const reqCount = p.currentRecipe.requirements[atom.symbol] || 0;
          const currentCount = p.collected[atom.symbol] || 0;

          if (reqCount > 0 && currentCount < reqCount) {
            // ATOM BENAR!
            p.collected[atom.symbol] = currentCount + 1;
            p.score += 25;
            p.feedbackText = `+${atom.symbol} (+25)`;
            p.feedbackColor = '#4ade80';
            p.feedbackTimer = 1.0;

            // Cek apakah seluruh atom senyawa sudah lengkap
            const isComplete = Object.entries(p.currentRecipe.requirements).every(
              ([sym, needed]) => (p.collected[sym] || 0) >= needed
            );

            if (isComplete) {
              p.score += 100;
              p.feedbackText = `${p.currentRecipe.formula} SELESAI! +100`;
              p.feedbackColor = '#fbbf24';
              p.feedbackTimer = 1.6;
              this.triggerHaptic(p.socketId, [50, 40, 100]);
              this.assignNewRecipe(p);
            } else {
              this.triggerHaptic(p.socketId, [35]);
            }
          } else {
            // ATOM SALAH! Efek reaksi kimia melambat (stun 1.5 detik)
            p.stunTimer = 1.5;
            p.feedbackText = `SALAH UNSUR! (${atom.symbol})`;
            p.feedbackColor = '#f87171';
            p.feedbackTimer = 1.2;
            this.triggerHaptic(p.socketId, [160]);
          }

          // Sinkronkan skor ke RoomManager
          const roomPlayer = this.room.players.get(p.token);
          if (roomPlayer) {
            roomPlayer.score = p.score;
          }

          // Hapus atom yang tersentuh & munculkan atom baru
          this.atoms.splice(i, 1);
          this.spawnAtom();
          break;
        }
      }
    }
  }

  getState() {
    return {
      arena: {
        width: this.arenaWidth,
        height: this.arenaHeight,
        topHUDHeight: this.topHUDHeight
      },
      timeRemaining: Math.ceil(this.timeRemaining),
      atoms: this.atoms,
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
        dashReady: p.dashCooldown <= 0,
        isStunned: p.stunTimer > 0,
        feedbackText: p.feedbackTimer > 0 ? p.feedbackText : '',
        feedbackColor: p.feedbackColor,
        recipe: {
          name: p.currentRecipe.name,
          formula: p.currentRecipe.formula,
          requirements: p.currentRecipe.requirements,
          collected: p.collected
        }
      }))
    };
  }

  endRound() {
    this.isRunning = false;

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

module.exports = ChemLabServer;