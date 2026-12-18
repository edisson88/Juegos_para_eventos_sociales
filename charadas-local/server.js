const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const os = require('os');
const path = require('path');
const { getCategoryList, drawCard } = require('./wordbank');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ALL_CATEGORY_IDS = getCategoryList().map((c) => c.id);

function attachCharadas(app, io, options = {}) {
  const { mountPath = '/charadas', namespace = '/charadas', onStatusChange } = options;
  const nsp = io.of(namespace);

  app.use(mountPath, express.static(path.join(__dirname, 'public')));

  let turnTimer = null;
  let usedCardKeys = new Set();
  let logSeq = 1;

  const state = {
    phase: 'lobby', // 'lobby' | 'ready' | 'acting' | 'turn_summary' | 'gameover'
    players: [], // { id, name, team: 'A' | 'B' | null }
    teams: {
      A: { name: 'Grupo A', score: 0 },
      B: { name: 'Grupo B', score: 0 }
    },
    settings: {
      mode: 'mixed', // 'combo' | 'categories' | 'mixed'
      selectedCategories: [...ALL_CATEGORY_IDS],
      customPhrases: [],
      turnDurationSec: 60,
      maxSkips: 2, // -1 = ilimitados
      targetScore: 15 // 0 = libre
    },
    turnNumber: 0,
    activeTeam: 'A',
    actorId: null,
    actorName: null,
    actorCursors: { A: 0, B: 0 },
    turnEndsAt: null,
    currentCard: null, // { key, text, badge, source, parts? }
    skipsUsed: 0,
    turnLog: [] // { id, text, badge, status: 'guessed'|'skipped'|'timeout', valid: boolean }
  };

  function getSummary() {
    const teamName = state.teams[state.activeTeam]?.name || `Grupo ${state.activeTeam}`;
    const phaseLabels = {
      lobby: state.players.length > 0 ? 'En sala de espera' : 'Disponible',
      ready: `Preparando turno (${teamName})`,
      acting: `Turno ${state.turnNumber} · ${teamName}`,
      turn_summary: `Resumen turno ${state.turnNumber}`,
      gameover: 'Partida finalizada'
    };
    return {
      playersCount: state.players.length,
      phase: state.phase,
      phaseLabel: phaseLabels[state.phase] || 'Disponible'
    };
  }

  function getHostId() {
    return state.players.length > 0 ? state.players[0].id : null;
  }

function getTeamPlayers(team) {
  return state.players.filter((p) => p.team === team);
}

function clearTurnTimer() {
  if (turnTimer) {
    clearTimeout(turnTimer);
    turnTimer = null;
  }
}

function pickNextActor(team) {
  const members = getTeamPlayers(team);
  if (members.length === 0) return null;
  const cursor = state.actorCursors[team] || 0;
  const actor = members[cursor % members.length];
  state.actorCursors[team] = cursor + 1;
  return actor;
}

function prepareTurn(team) {
  clearTurnTimer();
  const actor = pickNextActor(team);
  if (!actor) {
    state.phase = 'lobby';
    state.actorId = null;
    state.actorName = null;
    state.currentCard = null;
    state.turnEndsAt = null;
    return false;
  }

  state.turnNumber += 1;
  state.activeTeam = team;
  state.actorId = actor.id;
  state.actorName = actor.name;
  state.turnEndsAt = null;
  state.currentCard = null;
  state.skipsUsed = 0;
  state.turnLog = [];
  state.phase = 'ready';
  return true;
}

function drawNextCardForTurn() {
  return drawCard({
    mode: state.settings.mode,
    selectedCategories: state.settings.selectedCategories,
    customPhrases: state.settings.customPhrases,
    usedKeys: usedCardKeys
  });
}

function endCurrentTurn(reason = 'timeout') {
  if (state.phase !== 'acting') return;
  clearTurnTimer();

  if (state.currentCard) {
    state.turnLog.push({
      id: logSeq++,
      text: state.currentCard.text,
      badge: state.currentCard.badge,
      status: reason === 'timeout' ? 'timeout' : 'skipped',
      valid: false
    });
  }

  state.currentCard = null;
  state.turnEndsAt = null;
  state.phase = 'turn_summary';
  broadcastState();
}

function getViewerRole(socketId) {
  const viewer = state.players.find((p) => p.id === socketId);
  if (!viewer) return 'spectator';

  if (state.phase === 'ready' || state.phase === 'acting') {
    if (viewer.id === state.actorId) return 'actor';
    if (viewer.team === state.activeTeam) return 'guesser';
    if (viewer.team && viewer.team !== state.activeTeam) return 'referee';
  }
  return 'spectator';
}

function getStateForSocket(socketId) {
  const hostId = getHostId();
  const role = getViewerRole(socketId);
  const canSeeSecret = state.phase === 'acting' && (role === 'actor' || role === 'referee');

  const guessedCount = state.turnLog.filter((item) => item.valid).length;
  const skippedCount = state.turnLog.filter((item) => item.status === 'skipped').length;

  let publicCard = null;
  if (state.phase === 'acting' && state.currentCard) {
    publicCard = {
      badge: state.currentCard.badge,
      source: state.currentCard.source,
      text: canSeeSecret ? state.currentCard.text : null,
      parts: canSeeSecret && state.currentCard.parts ? state.currentCard.parts : null
    };
  }

  const target = state.settings.targetScore;
  let leaderOrWinner = null;
  if (target > 0) {
    const aReached = state.teams.A.score >= target;
    const bReached = state.teams.B.score >= target;
    if (aReached || bReached) {
      if (state.teams.A.score > state.teams.B.score) leaderOrWinner = 'A';
      else if (state.teams.B.score > state.teams.A.score) leaderOrWinner = 'B';
      else leaderOrWinner = 'TIE';
    }
  } else if (state.phase === 'gameover') {
    if (state.teams.A.score > state.teams.B.score) leaderOrWinner = 'A';
    else if (state.teams.B.score > state.teams.A.score) leaderOrWinner = 'B';
    else leaderOrWinner = 'TIE';
  }

  return {
    serverNow: Date.now(),
    phase: state.phase,
    hostId,
    role,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      team: p.team,
      isHost: p.id === hostId
    })),
    teams: {
      A: { name: state.teams.A.name, score: state.teams.A.score },
      B: { name: state.teams.B.name, score: state.teams.B.score }
    },
    availableCategories: getCategoryList(),
    settings: state.settings,
    turnNumber: state.turnNumber,
    activeTeam: state.activeTeam,
    actorId: state.actorId,
    actorName: state.actorName,
    turnEndsAt: state.turnEndsAt,
    currentCard: publicCard,
    skipsUsed: state.skipsUsed,
    turnStats: {
      guessed: guessedCount,
      skipped: skippedCount
    },
    turnLog: state.phase === 'turn_summary' || state.phase === 'gameover' ? state.turnLog : [],
    goalWinner: leaderOrWinner
  };
}

  function broadcastState() {
    for (const [id, sock] of nsp.sockets) {
      sock.emit('state-update', getStateForSocket(id));
    }
    if (typeof onStatusChange === 'function') {
      onStatusChange(getSummary());
    }
  }

function resetMatchState({ keepTeams = true } = {}) {
  clearTurnTimer();
  usedCardKeys = new Set();
  state.phase = 'lobby';
  state.teams.A.score = 0;
  state.teams.B.score = 0;
  state.turnNumber = 0;
  state.activeTeam = 'A';
  state.actorId = null;
  state.actorName = null;
  state.actorCursors = { A: 0, B: 0 };
  state.turnEndsAt = null;
  state.currentCard = null;
  state.skipsUsed = 0;
  state.turnLog = [];
  if (!keepTeams) {
    for (const p of state.players) {
      p.team = null;
    }
  }
}

  nsp.on('connection', (socket) => {
  socket.on('join-game', (payload, callback) => {
    const rawName = typeof payload === 'string' ? payload : payload && payload.name;
    const rawTeam = typeof payload === 'object' && payload ? payload.team : null;
    const name = typeof rawName === 'string' ? rawName.trim().slice(0, 20) : '';
    const validTeam = rawTeam === 'A' || rawTeam === 'B' ? rawTeam : null;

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
        team: validTeam
      });
    } else {
      existing.name = name;
      if (validTeam && (state.phase === 'lobby' || !existing.team)) {
        existing.team = validTeam;
      }
    }

    if (typeof callback === 'function') {
      callback({ ok: true, id: socket.id });
    }
    broadcastState();
  });

  socket.on('select-team', (team) => {
    if (team !== 'A' && team !== 'B') return;
    const player = state.players.find((p) => p.id === socket.id);
    if (!player) return;

    // En lobby cualquiera puede cambiar libremente. En partida, solo si aún no tiene equipo.
    if (state.phase !== 'lobby' && player.team !== null) return;

    player.team = team;
    broadcastState();
  });

  socket.on('randomize-teams', () => {
    if (socket.id !== getHostId() || state.phase !== 'lobby') return;
    if (state.players.length === 0) return;

    const shuffled = [...state.players].sort(() => Math.random() - 0.5);
    shuffled.forEach((p, idx) => {
      p.team = idx % 2 === 0 ? 'A' : 'B';
    });
    broadcastState();
  });

  socket.on('update-team-names', ({ nameA, nameB }) => {
    if (socket.id !== getHostId() || state.phase !== 'lobby') return;
    if (typeof nameA === 'string' && nameA.trim()) {
      state.teams.A.name = nameA.trim().slice(0, 22);
    }
    if (typeof nameB === 'string' && nameB.trim()) {
      state.teams.B.name = nameB.trim().slice(0, 22);
    }
    broadcastState();
  });

  socket.on('update-settings', (next) => {
    if (socket.id !== getHostId() || state.phase !== 'lobby') return;
    if (!next || typeof next !== 'object') return;

    if (['combo', 'categories', 'mixed'].includes(next.mode)) {
      state.settings.mode = next.mode;
    }

    if (Array.isArray(next.selectedCategories)) {
      const cleaned = next.selectedCategories.filter((id) => ALL_CATEGORY_IDS.includes(id));
      state.settings.selectedCategories = cleaned;
    }

    if ([30, 45, 60, 90, 120].includes(Number(next.turnDurationSec))) {
      state.settings.turnDurationSec = Number(next.turnDurationSec);
    }

    if ([-1, 0, 1, 2, 3].includes(Number(next.maxSkips))) {
      state.settings.maxSkips = Number(next.maxSkips);
    }

    if ([0, 10, 15, 20, 30].includes(Number(next.targetScore))) {
      state.settings.targetScore = Number(next.targetScore);
    }

    broadcastState();
  });

  socket.on('add-custom-phrase', (rawPhrase) => {
    if (socket.id !== getHostId() || state.phase !== 'lobby') return;
    const phrase = typeof rawPhrase === 'string' ? rawPhrase.trim().slice(0, 60) : '';
    if (!phrase) return;
    if (state.settings.customPhrases.length >= 60) return;
    const exists = state.settings.customPhrases.some(
      (p) => p.toLowerCase() === phrase.toLowerCase()
    );
    if (!exists) {
      state.settings.customPhrases.push(phrase);
      broadcastState();
    }
  });

  socket.on('remove-custom-phrase', (index) => {
    if (socket.id !== getHostId() || state.phase !== 'lobby') return;
    if (typeof index !== 'number' || index < 0 || index >= state.settings.customPhrases.length) {
      return;
    }
    state.settings.customPhrases.splice(index, 1);
    broadcastState();
  });

  socket.on('start-game', (callback) => {
    if (socket.id !== getHostId() || state.phase !== 'lobby') return;
    const teamA = getTeamPlayers('A');
    const teamB = getTeamPlayers('B');

    if (teamA.length === 0 || teamB.length === 0) {
      if (typeof callback === 'function') {
        callback({
          ok: false,
          error: 'Debe haber al menos 1 jugador en el Grupo A y 1 en el Grupo B.'
        });
      }
      return;
    }

    if (
      state.settings.mode === 'categories' &&
      state.settings.selectedCategories.length === 0 &&
      state.settings.customPhrases.length === 0
    ) {
      if (typeof callback === 'function') {
        callback({
          ok: false,
          error: 'Selecciona al menos una categoría o agrega frases personalizadas.'
        });
      }
      return;
    }

    state.teams.A.score = 0;
    state.teams.B.score = 0;
    state.turnNumber = 0;
    state.actorCursors = { A: 0, B: 0 };
    usedCardKeys = new Set();

    prepareTurn('A');
    if (typeof callback === 'function') {
      callback({ ok: true });
    }
    broadcastState();
  });

  socket.on('begin-turn', () => {
    if (state.phase !== 'ready') return;
    const isActor = socket.id === state.actorId;
    const isHost = socket.id === getHostId();
    if (!isActor && !isHost) return;

    state.phase = 'acting';
    state.skipsUsed = 0;
    state.turnLog = [];
    state.currentCard = drawNextCardForTurn();
    const durationMs = state.settings.turnDurationSec * 1000;
    state.turnEndsAt = Date.now() + durationMs;

    clearTurnTimer();
    turnTimer = setTimeout(() => {
      endCurrentTurn('timeout');
    }, durationMs);

    broadcastState();
  });

  socket.on('mark-guessed', () => {
    if (state.phase !== 'acting' || !state.currentCard) return;
    const isActor = socket.id === state.actorId;
    const isHost = socket.id === getHostId();
    if (!isActor && !isHost) return;

    state.turnLog.push({
      id: logSeq++,
      text: state.currentCard.text,
      badge: state.currentCard.badge,
      status: 'guessed',
      valid: true
    });
    state.teams[state.activeTeam].score += 1;
    state.currentCard = drawNextCardForTurn();
    broadcastState();
  });

  socket.on('skip-card', () => {
    if (state.phase !== 'acting' || !state.currentCard) return;
    const isActor = socket.id === state.actorId;
    const isHost = socket.id === getHostId();
    if (!isActor && !isHost) return;

    const maxSkips = state.settings.maxSkips;
    if (maxSkips !== -1 && state.skipsUsed >= maxSkips) return;

    state.turnLog.push({
      id: logSeq++,
      text: state.currentCard.text,
      badge: state.currentCard.badge,
      status: 'skipped',
      valid: false
    });
    state.skipsUsed += 1;
    state.currentCard = drawNextCardForTurn();
    broadcastState();
  });

  socket.on('end-turn-early', () => {
    if (state.phase !== 'acting') return;
    const isActor = socket.id === state.actorId;
    const isHost = socket.id === getHostId();
    if (!isActor && !isHost) return;

    endCurrentTurn('manual');
  });

  socket.on('toggle-log-item', (itemId) => {
    if (socket.id !== getHostId() || state.phase !== 'turn_summary') return;
    const item = state.turnLog.find((entry) => entry.id === itemId);
    if (!item) return;

    item.valid = !item.valid;
    if (item.valid) {
      state.teams[state.activeTeam].score += 1;
    } else {
      state.teams[state.activeTeam].score = Math.max(0, state.teams[state.activeTeam].score - 1);
    }
    broadcastState();
  });

  socket.on('next-turn', () => {
    if (socket.id !== getHostId() || state.phase !== 'turn_summary') return;

    const target = state.settings.targetScore;
    if (
      target > 0 &&
      (state.teams.A.score >= target || state.teams.B.score >= target) &&
      state.teams.A.score !== state.teams.B.score
    ) {
      state.phase = 'gameover';
      broadcastState();
      return;
    }

    const nextTeam = state.activeTeam === 'A' ? 'B' : 'A';
    const ok = prepareTurn(nextTeam);
    if (!ok) {
      // Si el otro equipo se quedó sin jugadores, intentar con el mismo equipo
      prepareTurn(state.activeTeam);
    }
    broadcastState();
  });

  socket.on('finish-game', () => {
    if (socket.id !== getHostId()) return;
    if (state.phase !== 'turn_summary' && state.phase !== 'ready') return;
    clearTurnTimer();
    state.phase = 'gameover';
    broadcastState();
  });

  socket.on('continue-playing', () => {
    if (socket.id !== getHostId() || state.phase !== 'gameover') return;
    state.settings.targetScore = 0;
    const nextTeam = state.activeTeam === 'A' ? 'B' : 'A';
    prepareTurn(nextTeam);
    broadcastState();
  });

  socket.on('back-to-lobby', () => {
    if (socket.id !== getHostId()) return;
    clearTurnTimer();
    state.phase = 'lobby';
    state.currentCard = null;
    state.turnEndsAt = null;
    broadcastState();
  });

  socket.on('reset-game', () => {
    if (socket.id !== getHostId()) return;
    resetMatchState({ keepTeams: true });
    broadcastState();
  });

  socket.on('disconnect', () => {
    const idx = state.players.findIndex((p) => p.id === socket.id);
    if (idx === -1) return;

    const removed = state.players[idx];
    state.players.splice(idx, 1);

    if (state.players.length === 0) {
      resetMatchState({ keepTeams: false });
      if (typeof onStatusChange === 'function') {
        onStatusChange(getSummary());
      }
      return;
    }

    // Si el actor actual se desconectó
    if (removed.id === state.actorId) {
      if (state.phase === 'acting') {
        endCurrentTurn('manual');
        return;
      }
      if (state.phase === 'ready') {
        const nextActor = pickNextActor(state.activeTeam);
        if (nextActor) {
          state.actorId = nextActor.id;
          state.actorName = nextActor.name;
        } else {
          state.phase = 'lobby';
          state.actorId = null;
          state.actorName = null;
        }
      }
    }

    broadcastState();
  });
  });

  return {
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

function startStandalone() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server);

  attachCharadas(app, io, { mountPath: '/', namespace: '/charadas' });

  server.listen(PORT, HOST, () => {
    const ips = getLocalIPv4Addresses();
    const line = '═'.repeat(58);
    console.log('\n' + line);
    console.log('  🎭  SERVIDOR DE CHARADAS MULTIJUGADOR LOCAL ACTIVO');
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

module.exports = { attachCharadas };
