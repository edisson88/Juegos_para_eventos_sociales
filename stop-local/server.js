const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const os = require('os');
const path = require('path');
const {
  initSpellchecker,
  isReady: isDictionaryReady,
  isProperNounCategory,
  validateProperNoun,
  validateAnswer,
  addCustomWord
} = require('./spellchecker');

const PORT = Number(process.env.PORT) || 3000;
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

function normalizeText(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function attachStop(app, io, options = {}) {
  const { mountPath = '/stop', namespace = '/stop', onStatusChange } = options;
  const nsp = io.of(namespace);

  app.use(mountPath, express.static(path.join(__dirname, 'public')));

  const socketToPlayerId = new Map();
  const disconnectTimers = new Map();
  const RECONNECT_GRACE_MS = 5 * 60 * 1000; // 5 minutos de margen si se bloquea el celular

  // Estado del juego en memoria
  let state = {
    phase: 'lobby', // 'lobby' | 'playing' | 'review'
    categories: [...DEFAULT_CATEGORIES],
    players: [], // { id, name, score, connected }
    usedLetters: [],
    currentLetter: null,
    roundNumber: 0,
    stoppedBy: null,
    roundParticipants: [], // { id, name } snapshot al momento del STOP
    answers: {}, // { [playerId]: { [catIndex]: string } }
    overrides: {}, // { [playerId]: { [catIndex]: boolean } }
    pointsApplied: false,
    settings: {
      dictionaryCheck: true,
      strictAccents: false
    }
  };

  function getSummary() {
    const activeCount = state.players.filter((p) => p.connected).length;
    const phaseLabels = {
      lobby: activeCount > 0 ? 'En sala de espera' : 'Disponible',
      playing: `Ronda ${state.roundNumber} (Letra ${state.currentLetter || '?'})`,
      review: `Revisando ronda ${state.roundNumber}`
    };
    return {
      playersCount: activeCount,
      phase: state.phase,
      phaseLabel: phaseLabels[state.phase] || 'Disponible'
    };
  }

  function getHostId() {
    const firstConnected = state.players.find((p) => p.connected);
    if (firstConnected) return firstConnected.id;
    return state.players.length > 0 ? state.players[0].id : null;
  }

  function removePlayerPermanently(playerId) {
    const timer = disconnectTimers.get(playerId);
    if (timer) {
      clearTimeout(timer);
      disconnectTimers.delete(playerId);
    }
    const idx = state.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;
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
  const useDictionary = state.settings.dictionaryCheck && isDictionaryReady();

  // Paso 1: evaluar validez de cada celda (letra inicial + diccionario español)
  const cells = {};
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

      let spellResult = null;
      if (!isEmpty && useDictionary) {
        if (isProperNounCategory(state.categories[c])) {
          spellResult = validateProperNoun(raw);
        } else {
          spellResult = validateAnswer(raw, {
            strictAccents: state.settings.strictAccents
          });
        }
      }

      const spellValid = spellResult ? spellResult.valid : true;
      const autoValid = !isEmpty && startsWithLetter && spellValid;
      const hasOverride = Object.prototype.hasOwnProperty.call(pOverrides, c);
      const valid = isEmpty ? false : hasOverride ? Boolean(pOverrides[c]) : autoValid;

      let invalidReason = null;
      if (!isEmpty && !valid) {
        if (hasOverride && !pOverrides[c] && autoValid) {
          invalidReason = 'manual';
        } else if (!startsWithLetter) {
          invalidReason = 'letter';
        } else if (spellResult && !spellResult.valid) {
          if (spellResult.dictStatus === 'accent') invalidReason = 'accent';
          else if (spellResult.dictStatus === 'too_short') invalidReason = 'too_short';
          else if (spellResult.dictStatus === 'invalid_chars') invalidReason = 'invalid_chars';
          else if (spellResult.dictStatus === 'gibberish') invalidReason = 'gibberish';
          else invalidReason = 'spelling';
        } else {
          invalidReason = 'manual';
        }
      }

      if (valid) {
        validCountsByCat[c][norm] = (validCountsByCat[c][norm] || 0) + 1;
      }

      cells[p.id].push({
        raw,
        norm,
        isEmpty,
        valid,
        autoValid,
        overridden: !isEmpty && hasOverride,
        dictStatus: isEmpty ? 'empty' : spellResult ? spellResult.dictStatus : 'skipped',
        suggestion: spellResult ? spellResult.suggestion : null,
        invalidReason,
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
      connected: p.connected !== false,
      isHost: p.id === hostId
    })),
    usedLetters: state.usedLetters,
    currentLetter: state.currentLetter,
    roundNumber: state.roundNumber,
    stoppedBy: state.stoppedBy,
    settings: state.settings,
    dictionaryReady: isDictionaryReady(),
    review: state.phase === 'review' ? computeReview() : null
  };
}

  function broadcastState() {
    nsp.emit('state-update', getPublicState());
    if (typeof onStatusChange === 'function') {
      onStatusChange(getSummary());
    }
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

  nsp.on('connection', (socket) => {
  socket.on('join-game', (payload, callback) => {
    const rawName = typeof payload === 'string' ? payload : payload && payload.name;
    const rawClientId = typeof payload === 'object' && payload ? payload.clientId : null;
    const name = typeof rawName === 'string' ? rawName.trim().slice(0, 20) : '';
    const clientId =
      typeof rawClientId === 'string' && rawClientId.trim()
        ? rawClientId.trim().slice(0, 64)
        : socket.id;

    if (!name) {
      if (typeof callback === 'function') {
        callback({ ok: false, error: 'Escribe un apodo válido.' });
      }
      return;
    }

    let player = state.players.find((p) => p.id === clientId);
    const sameNamePlayer = state.players.find(
      (p) => p.id !== clientId && normalizeText(p.name) === normalizeText(name)
    );

    if (!player && sameNamePlayer) {
      if (!sameNamePlayer.connected) {
        player = sameNamePlayer;
      } else {
        if (typeof callback === 'function') {
          callback({ ok: false, error: 'Ese apodo ya está en uso. Agrega tu inicial (ej: Ana M).' });
        }
        return;
      }
    } else if (player && sameNamePlayer) {
      if (typeof callback === 'function') {
        callback({ ok: false, error: 'Ese apodo ya está en uso por otro jugador.' });
      }
      return;
    }

    if (!player) {
      player = {
        id: clientId,
        name,
        score: 0,
        connected: true
      };
      state.players.push(player);
    } else {
      player.name = name;
      player.connected = true;
      const timer = disconnectTimers.get(player.id);
      if (timer) {
        clearTimeout(timer);
        disconnectTimers.delete(player.id);
      }
    }

    socketToPlayerId.set(socket.id, player.id);

    if (typeof callback === 'function') {
      callback({ ok: true, id: player.id });
    }
    broadcastState();
  });

  socket.on('leave-game', () => {
    const playerId = socketToPlayerId.get(socket.id);
    socketToPlayerId.delete(socket.id);
    if (playerId) {
      removePlayerPermanently(playerId);
    }
  });

  socket.on('update-categories', (newCategories) => {
    const playerId = socketToPlayerId.get(socket.id);
    if (playerId !== getHostId() || state.phase !== 'lobby') return;
    if (!Array.isArray(newCategories)) return;

    const cleaned = newCategories
      .map((c) => (typeof c === 'string' ? c.trim().slice(0, 28) : ''))
      .filter((c) => c.length > 0);

    if (cleaned.length > 0 && cleaned.length <= 15) {
      state.categories = cleaned;
      broadcastState();
    }
  });

  socket.on('update-settings', (nextSettings) => {
    const playerId = socketToPlayerId.get(socket.id);
    if (playerId !== getHostId()) return;
    if (state.phase !== 'lobby' && state.phase !== 'review') return;
    if (!nextSettings || typeof nextSettings !== 'object') return;

    if (typeof nextSettings.dictionaryCheck === 'boolean') {
      state.settings.dictionaryCheck = nextSettings.dictionaryCheck;
    }
    if (typeof nextSettings.strictAccents === 'boolean') {
      state.settings.strictAccents = nextSettings.strictAccents;
    }
    broadcastState();
  });

  socket.on('add-dictionary-word', ({ word, playerId: targetPlayerId, catIndex }) => {
    const playerId = socketToPlayerId.get(socket.id);
    if (playerId !== getHostId() || state.phase !== 'review') return;
    if (typeof word !== 'string' || !word.trim()) return;

    const added = addCustomWord(word);
    // Si había un override manual en esa celda, quitarlo para que tome la nueva validación automática
    if (targetPlayerId && typeof catIndex === 'number' && state.overrides[targetPlayerId]) {
      delete state.overrides[targetPlayerId][catIndex];
    }
    if (added || (targetPlayerId && typeof catIndex === 'number')) {
      broadcastState();
    }
  });

  socket.on('start-round', () => {
    const playerId = socketToPlayerId.get(socket.id);
    if (playerId !== getHostId() || state.phase !== 'lobby') return;
    if (state.players.length === 0) return;
    startNewRound();
  });

  socket.on('press-stop', (myAnswers) => {
    if (state.phase !== 'playing') return;
    const playerId = socketToPlayerId.get(socket.id);
    const stopper = state.players.find((p) => p.id === playerId);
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
      state.answers[stopper.id] = myAnswers;
    }

    // Ordenar a todos los clientes bloquear campos y enviar lo que alcanzaron a escribir
    nsp.emit('force-stop', { stoppedBy: stopper.name });
    broadcastState();
  });

  socket.on('submit-answers', (playerAnswers) => {
    if (state.phase !== 'review') return;
    const playerId = socketToPlayerId.get(socket.id);
    const isParticipant = state.roundParticipants.some((p) => p.id === playerId);
    if (!isParticipant) return;

    if (playerAnswers && typeof playerAnswers === 'object') {
      state.answers[playerId] = playerAnswers;
      broadcastState();
    }
  });

  socket.on('toggle-cell', ({ playerId: targetPlayerId, catIndex }) => {
    const playerId = socketToPlayerId.get(socket.id);
    if (playerId !== getHostId() || state.phase !== 'review') return;
    if (typeof catIndex !== 'number' || catIndex < 0 || catIndex >= state.categories.length) return;

    const review = computeReview();
    const playerCells = review.cells[targetPlayerId];
    if (!playerCells || !playerCells[catIndex]) return;

    const cell = playerCells[catIndex];
    if (cell.isEmpty) return; // Celdas vacías siempre valen 0

    if (!state.overrides[targetPlayerId]) {
      state.overrides[targetPlayerId] = {};
    }
    state.overrides[targetPlayerId][catIndex] = !cell.valid;
    broadcastState();
  });

  socket.on('next-round', () => {
    const playerId = socketToPlayerId.get(socket.id);
    if (playerId !== getHostId() || state.phase !== 'review') return;
    applyRoundPoints();
    startNewRound();
  });

  socket.on('back-to-lobby', () => {
    const playerId = socketToPlayerId.get(socket.id);
    if (playerId !== getHostId() || state.phase !== 'review') return;
    applyRoundPoints();
    state.phase = 'lobby';
    state.stoppedBy = null;
    broadcastState();
  });

  socket.on('reset-game', () => {
    const playerId = socketToPlayerId.get(socket.id);
    if (playerId !== getHostId()) return;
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
    const playerId = socketToPlayerId.get(socket.id);
    socketToPlayerId.delete(socket.id);
    if (!playerId) return;

    // Verificar si el jugador tiene otro socket activo (ej. recargó antes de cerrar el anterior)
    for (const pid of socketToPlayerId.values()) {
      if (pid === playerId) return;
    }

    const player = state.players.find((p) => p.id === playerId);
    if (!player) return;

    player.connected = false;
    broadcastState();

    const prevTimer = disconnectTimers.get(playerId);
    if (prevTimer) clearTimeout(prevTimer);
    disconnectTimers.set(
      playerId,
      setTimeout(() => {
        removePlayerPermanently(playerId);
      }, RECONNECT_GRACE_MS)
    );
  });
  });

  return {
    init: initSpellchecker,
    getSummary
  };
}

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

async function startStandalone() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    pingInterval: 10000,
    pingTimeout: 25000
  });

  const stopGame = attachStop(app, io, { mountPath: '/', namespace: '/stop' });

  try {
    await stopGame.init();
    console.log('  📚 Diccionario ortográfico en español cargado correctamente.');
  } catch (err) {
    console.error('  ⚠️ No se pudo cargar el diccionario ortográfico:', err.message);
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
}

if (require.main === module) {
  startStandalone();
}

module.exports = { attachStop };
