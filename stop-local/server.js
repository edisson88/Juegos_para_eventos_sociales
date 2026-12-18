const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const os = require('os');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;
const HOST = '0.0.0.0';
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const DEFAULT_CATEGORIES = [
  'Nombre',
  'Apellido',
  'Ciudad/País',
  'Animal',
  'Fruta',
  'Color',
  'Cosa'
];

app.use(express.static(path.join(__dirname, 'public')));

// Estado del juego en memoria
let state = {
  phase: 'lobby', // 'lobby' | 'playing' | 'review'
  categories: [...DEFAULT_CATEGORIES],
  players: [], // { id, name, score }
  usedLetters: [],
  currentLetter: null,
  roundNumber: 0,
  stoppedBy: null,
  roundParticipants: [], // { id, name } snapshot al momento del STOP
  answers: {}, // { [playerId]: { [catIndex]: string } }
  overrides: {}, // { [playerId]: { [catIndex]: boolean } }
  pointsApplied: false
};

function normalizeText(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function getHostId() {
  return state.players.length > 0 ? state.players[0].id : null;
}

function pickRandomLetter() {
  let available = ALPHABET.filter((l) => !state.usedLetters.includes(l));
  if (available.length === 0) {
    state.usedLetters = [];
    available = [...ALPHABET];
  }
  const letter = available[Math.floor(Math.random() * available.length)];
  state.usedLetters.push(letter);
  return letter;
}

function computeReview() {
  const letterNorm = normalizeText(state.currentLetter);
  const participants = state.roundParticipants;
  const numCats = state.categories.length;

  // Paso 1: evaluar validez de cada celda
  const cells = {}; // { [playerId]: Array<{ raw, norm, valid, points, status, overridden }> }
  const validCountsByCat = Array.from({ length: numCats }, () => ({}));

  for (const p of participants) {
    cells[p.id] = [];
    const pAnswers = state.answers[p.id] || {};
    const pOverrides = state.overrides[p.id] || {};

    for (let c = 0; c < numCats; c++) {
      const raw = (pAnswers[c] || '').trim();
      const norm = normalizeText(raw);
      const isEmpty = norm.length === 0;
      const startsWithLetter = !isEmpty && norm.startsWith(letterNorm);
      const hasOverride = Object.prototype.hasOwnProperty.call(pOverrides, c);
      const valid = isEmpty ? false : hasOverride ? Boolean(pOverrides[c]) : startsWithLetter;

      if (valid) {
        validCountsByCat[c][norm] = (validCountsByCat[c][norm] || 0) + 1;
      }

      cells[p.id].push({
        raw,
        norm,
        isEmpty,
        valid,
        overridden: !isEmpty && hasOverride,
        points: 0,
        status: isEmpty ? 'empty' : valid ? 'unique' : 'invalid'
      });
    }
  }

  // Paso 2: asignar puntajes (100 única, 50 repetida, 0 inválida/vacía)
  const roundTotals = {};
  for (const p of participants) {
    let total = 0;
    for (let c = 0; c < numCats; c++) {
      const cell = cells[p.id][c];
      if (!cell.valid) {
        cell.points = 0;
        cell.status = cell.isEmpty ? 'empty' : 'invalid';
      } else if (validCountsByCat[c][cell.norm] > 1) {
        cell.points = 50;
        cell.status = 'duplicate';
      } else {
        cell.points = 100;
        cell.status = 'unique';
      }
      total += cell.points;
    }
    roundTotals[p.id] = total;
  }

  return {
    participants,
    cells,
    roundTotals
  };
}

function getPublicState() {
  const hostId = getHostId();
  return {
    phase: state.phase,
    categories: state.categories,
    hostId,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      score: p.score,
      isHost: p.id === hostId
    })),
    usedLetters: state.usedLetters,
    currentLetter: state.currentLetter,
    roundNumber: state.roundNumber,
    stoppedBy: state.stoppedBy,
    review: state.phase === 'review' ? computeReview() : null
  };
}

function broadcastState() {
  io.emit('state-update', getPublicState());
}

function startNewRound() {
  state.currentLetter = pickRandomLetter();
  state.roundNumber += 1;
  state.phase = 'playing';
  state.stoppedBy = null;
  state.roundParticipants = [];
  state.answers = {};
  state.overrides = {};
  state.pointsApplied = false;
  broadcastState();
}

function applyRoundPoints() {
  if (state.phase !== 'review' || state.pointsApplied) return;
  const review = computeReview();
  for (const player of state.players) {
    const pts = review.roundTotals[player.id] || 0;
    player.score += pts;
  }
  state.pointsApplied = true;
}

io.on('connection', (socket) => {
  // Enviar estado actual si alguien quiere ver (opcional)
  socket.on('join-game', (rawName, callback) => {
    const name = typeof rawName === 'string' ? rawName.trim().slice(0, 20) : '';
    if (!name) {
      if (typeof callback === 'function') {
        callback({ ok: false, error: 'Escribe un apodo válido.' });
      }
      return;
    }

    const existing = state.players.find((p) => p.id === socket.id);
    if (!existing) {
      state.players.push({
        id: socket.id,
        name,
        score: 0
      });
    } else {
      existing.name = name;
    }

    if (typeof callback === 'function') {
      callback({ ok: true, id: socket.id });
    }
    broadcastState();
  });

  socket.on('update-categories', (newCategories) => {
    if (socket.id !== getHostId() || state.phase !== 'lobby') return;
    if (!Array.isArray(newCategories)) return;

    const cleaned = newCategories
      .map((c) => (typeof c === 'string' ? c.trim().slice(0, 28) : ''))
      .filter((c) => c.length > 0);

    if (cleaned.length > 0 && cleaned.length <= 15) {
      state.categories = cleaned;
      broadcastState();
    }
  });

  socket.on('start-round', () => {
    if (socket.id !== getHostId() || state.phase !== 'lobby') return;
    if (state.players.length === 0) return;
    startNewRound();
  });

  socket.on('press-stop', (myAnswers) => {
    if (state.phase !== 'playing') return;
    const stopper = state.players.find((p) => p.id === socket.id);
    if (!stopper) return;

    state.phase = 'review';
    state.stoppedBy = stopper.name;
    state.roundParticipants = state.players.map((p) => ({
      id: p.id,
      name: p.name
    }));
    state.answers = {};
    state.overrides = {};
    state.pointsApplied = false;

    if (myAnswers && typeof myAnswers === 'object') {
      state.answers[socket.id] = myAnswers;
    }

    // Ordenar a todos los clientes bloquear campos y enviar lo que alcanzaron a escribir
    io.emit('force-stop', { stoppedBy: stopper.name });
    broadcastState();
  });

  socket.on('submit-answers', (playerAnswers) => {
    if (state.phase !== 'review') return;
    const isParticipant = state.roundParticipants.some((p) => p.id === socket.id);
    if (!isParticipant) return;

    if (playerAnswers && typeof playerAnswers === 'object') {
      state.answers[socket.id] = playerAnswers;
      broadcastState();
    }
  });

  socket.on('toggle-cell', ({ playerId, catIndex }) => {
    if (socket.id !== getHostId() || state.phase !== 'review') return;
    if (typeof catIndex !== 'number' || catIndex < 0 || catIndex >= state.categories.length) return;

    const review = computeReview();
    const playerCells = review.cells[playerId];
    if (!playerCells || !playerCells[catIndex]) return;

    const cell = playerCells[catIndex];
    if (cell.isEmpty) return; // Celdas vacías siempre valen 0

    if (!state.overrides[playerId]) {
      state.overrides[playerId] = {};
    }
    state.overrides[playerId][catIndex] = !cell.valid;
    broadcastState();
  });

  socket.on('next-round', () => {
    if (socket.id !== getHostId() || state.phase !== 'review') return;
    applyRoundPoints();
    startNewRound();
  });

  socket.on('back-to-lobby', () => {
    if (socket.id !== getHostId() || state.phase !== 'review') return;
    applyRoundPoints();
    state.phase = 'lobby';
    state.stoppedBy = null;
    broadcastState();
  });

  socket.on('reset-game', () => {
    if (socket.id !== getHostId()) return;
    state.phase = 'lobby';
    state.usedLetters = [];
    state.currentLetter = null;
    state.roundNumber = 0;
    state.stoppedBy = null;
    state.roundParticipants = [];
    state.answers = {};
    state.overrides = {};
    state.pointsApplied = false;
    for (const p of state.players) {
      p.score = 0;
    }
    broadcastState();
  });

  socket.on('disconnect', () => {
    const idx = state.players.findIndex((p) => p.id === socket.id);
    if (idx !== -1) {
      state.players.splice(idx, 1);
      if (state.players.length === 0) {
        state.phase = 'lobby';
        state.usedLetters = [];
        state.currentLetter = null;
        state.roundNumber = 0;
        state.stoppedBy = null;
        state.roundParticipants = [];
        state.answers = {};
        state.overrides = {};
        state.pointsApplied = false;
      }
      broadcastState();
    }
  });
});

function getLocalIPv4Addresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push({ name, address: iface.address });
      }
    }
  }
  return addresses;
}

server.listen(PORT, HOST, () => {
  const ips = getLocalIPv4Addresses();
  const line = '═'.repeat(58);
  console.log('\n' + line);
  console.log('  🎮  SERVIDOR DE STOP MULTIJUGADOR LOCAL ACTIVO');
  console.log(line);
  console.log(`  Local:    http://localhost:${PORT}`);
  if (ips.length > 0) {
    ips.forEach(({ name, address }) => {
      console.log(`  Red Wi-Fi (${name}):  http://${address}:${PORT}`);
    });
  } else {
    console.log('  No se detectó una dirección IPv4 de red local.');
  }
  console.log(line + '\n');
});
