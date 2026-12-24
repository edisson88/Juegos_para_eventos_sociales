const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const os = require('os');
const path = require('path');
const {
  DEFAULT_GRID_25,
  RESERVE_QUESTIONS,
  cloneList,
  shuffleArray,
  createShuffledPool
} = require('./questions');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const GRID_SIZE = 25;

function attachBingoAmigos(app, io, options = {}) {
  const { mountPath = '/bingo', namespace = '/bingo', onStatusChange } = options;
  const nsp = io.of(namespace);

  app.use(mountPath, express.static(path.join(__dirname, 'public')));

  const socketToPlayerId = new Map();
  const disconnectTimers = new Map();
  const RECONNECT_GRACE_MS = 5 * 60 * 1000;

  const state = {
    phase: 'lobby', // 'lobby' | 'playing' | 'verifying' | 'finished'
    players: [], // { id, name, wins, connected }
    board: cloneList(DEFAULT_GRID_25),
    reserve: cloneList(RESERVE_QUESTIONS),
    settings: {
      allowSelf: false,
      shufflePerPlayer: false
    },
    roundNumber: 0,
    playerOrder: {}, // { [playerId]: number[] } índices 0..24 sobre state.board
    marks: {}, // { [playerId]: { [cellIndex]: { targetId, targetName } } }
    bingoClaim: null, // { playerId, playerName, cells, rejectedCells: number[] }
    winner: null // { playerId, playerName, cells }
  };

  function getHostId() {
    const firstConnected = state.players.find((p) => p.connected);
    if (firstConnected) return firstConnected.id;
    return state.players.length > 0 ? state.players[0].id : null;
  }

  function getSummary() {
    const activeCount = state.players.filter((p) => p.connected).length;
    const phaseLabels = {
      lobby: activeCount > 0 ? 'En sala de espera' : 'Disponible',
      playing: `Ronda ${state.roundNumber} en curso`,
      verifying: `¡BINGO! Verificando a ${state.bingoClaim?.playerName || '...'}`,
      finished: `Ganó ${state.winner?.playerName || 'alguien'}`
    };
    return {
      playersCount: activeCount,
      phase: state.phase,
      phaseLabel: phaseLabels[state.phase] || 'Disponible'
    };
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
      state.roundNumber = 0;
      state.bingoClaim = null;
      state.winner = null;
      state.marks = {};
      state.playerOrder = {};
      if (typeof onStatusChange === 'function') {
        onStatusChange(getSummary());
      }
      return;
    }

    broadcastState();
  }

  function makeOrderForPlayer() {
    const base = Array.from({ length: GRID_SIZE }, (_, i) => i);
    return state.settings.shufflePerPlayer ? shuffleArray(base) : base;
  }

  function ensurePlayerRoundData(playerId) {
    if (!state.playerOrder[playerId]) {
      state.playerOrder[playerId] = makeOrderForPlayer();
    }
    if (!state.marks[playerId]) {
      state.marks[playerId] = {};
    }
  }

  function getFilledCount(playerId) {
    const pMarks = state.marks[playerId];
    if (!pMarks) return 0;
    let count = 0;
    for (let i = 0; i < GRID_SIZE; i++) {
      if (pMarks[i] && pMarks[i].targetName) count += 1;
    }
    return count;
  }

  function buildPlayerBoardSnapshot(playerId) {
    ensurePlayerRoundData(playerId);
    const order = state.playerOrder[playerId];
    const pMarks = state.marks[playerId] || {};

    return order.map((boardIdx, cellIndex) => {
      const q = state.board[boardIdx] || { id: `q-${boardIdx}`, text: '', category: '' };
      const mark = pMarks[cellIndex] || null;
      return {
        cellIndex,
        id: q.id,
        text: q.text,
        category: q.category,
        targetId: mark ? mark.targetId : null,
        targetName: mark ? mark.targetName : null
      };
    });
  }

  function getStateForSocket(socketId) {
    const hostId = getHostId();
    const playerId = socketToPlayerId.get(socketId) || null;
    const isPlayer = Boolean(playerId && state.players.some((p) => p.id === playerId));

    let myBoard = [];
    if (isPlayer && state.phase !== 'lobby') {
      myBoard = buildPlayerBoardSnapshot(playerId);
    }

    return {
      phase: state.phase,
      hostId,
      roundNumber: state.roundNumber,
      settings: state.settings,
      players: state.players.map((p) => ({
        id: p.id,
        name: p.name,
        wins: p.wins,
        connected: p.connected !== false,
        isHost: p.id === hostId,
        filledCount: state.phase === 'lobby' ? 0 : getFilledCount(p.id)
      })),
      board: state.phase === 'lobby' ? state.board : [],
      reserve: state.phase === 'lobby' ? state.reserve : [],
      myBoard,
      myFilledCount: isPlayer && state.phase !== 'lobby' ? getFilledCount(playerId) : 0,
      bingoClaim: state.bingoClaim,
      winner: state.winner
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

  function startRound({ shuffleFromPool = false } = {}) {
    if (shuffleFromPool) {
      const all = [...state.board, ...state.reserve];
      const next = createShuffledPool(all);
      state.board = next.board;
      state.reserve = next.reserve;
    }

    state.roundNumber += 1;
    state.phase = 'playing';
    state.playerOrder = {};
    state.marks = {};
    state.bingoClaim = null;
    state.winner = null;

    for (const p of state.players) {
      state.playerOrder[p.id] = makeOrderForPlayer();
      state.marks[p.id] = {};
    }
    broadcastState();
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
        (p) => p.id !== clientId && p.name.trim().toLowerCase() === name.toLowerCase()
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
          wins: 0,
          connected: true
        };
        state.players.push(player);
        if (state.phase === 'playing' || state.phase === 'verifying') {
          ensurePlayerRoundData(player.id);
        }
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

    socket.on('update-settings', (next) => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId() || state.phase !== 'lobby') return;
      if (!next || typeof next !== 'object') return;

      if (typeof next.allowSelf === 'boolean') {
        state.settings.allowSelf = next.allowSelf;
      }
      if (typeof next.shufflePerPlayer === 'boolean') {
        state.settings.shufflePerPlayer = next.shufflePerPlayer;
      }
      broadcastState();
    });

    socket.on('shuffle-board', () => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId() || state.phase !== 'lobby') return;
      const all = [...state.board, ...state.reserve];
      const next = createShuffledPool(all);
      state.board = next.board;
      state.reserve = next.reserve;
      broadcastState();
    });

    socket.on('reset-default-board', () => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId() || state.phase !== 'lobby') return;
      state.board = cloneList(DEFAULT_GRID_25);
      state.reserve = cloneList(RESERVE_QUESTIONS);
      broadcastState();
    });

    socket.on('swap-question', ({ boardIndex, reserveIndex }) => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId() || state.phase !== 'lobby') return;
      if (
        typeof boardIndex !== 'number' ||
        boardIndex < 0 ||
        boardIndex >= state.board.length ||
        typeof reserveIndex !== 'number' ||
        reserveIndex < 0 ||
        reserveIndex >= state.reserve.length
      ) {
        return;
      }
      const temp = state.board[boardIndex];
      state.board[boardIndex] = state.reserve[reserveIndex];
      state.reserve[reserveIndex] = temp;
      broadcastState();
    });

    socket.on('edit-question', ({ boardIndex, text }) => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId() || state.phase !== 'lobby') return;
      if (typeof boardIndex !== 'number' || boardIndex < 0 || boardIndex >= state.board.length) {
        return;
      }
      const clean = typeof text === 'string' ? text.trim().slice(0, 90) : '';
      if (!clean) return;
      state.board[boardIndex] = {
        ...state.board[boardIndex],
        text: clean,
        category: 'Personalizada'
      };
      broadcastState();
    });

    socket.on('start-game', () => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId() || state.phase !== 'lobby') return;
      if (state.players.length === 0) return;
      startRound({ shuffleFromPool: false });
    });

    socket.on('set-cell', ({ cellIndex, targetId }) => {
      if (state.phase !== 'playing') return;
      const playerId = socketToPlayerId.get(socket.id);
      const player = state.players.find((p) => p.id === playerId);
      if (!player) return;
      if (typeof cellIndex !== 'number' || cellIndex < 0 || cellIndex >= GRID_SIZE) return;

      ensurePlayerRoundData(player.id);

      if (!targetId) {
        delete state.marks[player.id][cellIndex];
        broadcastState();
        return;
      }

      const target = state.players.find((p) => p.id === targetId);
      if (!target) return;

      // Si no se permite elegirse a sí mismo (salvo cuando solo hay 1 jugador probando)
      if (!state.settings.allowSelf && target.id === player.id && state.players.length > 1) {
        return;
      }

      state.marks[player.id][cellIndex] = {
        targetId: target.id,
        targetName: target.name
      };
      broadcastState();
    });

    socket.on('claim-bingo', () => {
      if (state.phase !== 'playing') return;
      const playerId = socketToPlayerId.get(socket.id);
      const player = state.players.find((p) => p.id === playerId);
      if (!player) return;

      if (getFilledCount(player.id) < GRID_SIZE) return;

      state.phase = 'verifying';
      state.bingoClaim = {
        playerId: player.id,
        playerName: player.name,
        cells: buildPlayerBoardSnapshot(player.id),
        rejectedCells: []
      };
      broadcastState();
    });

    socket.on('toggle-verify-cell', (cellIndex) => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId() || state.phase !== 'verifying' || !state.bingoClaim) return;
      if (typeof cellIndex !== 'number' || cellIndex < 0 || cellIndex >= GRID_SIZE) return;

      const list = state.bingoClaim.rejectedCells;
      const idx = list.indexOf(cellIndex);
      if (idx === -1) {
        list.push(cellIndex);
      } else {
        list.splice(idx, 1);
      }
      broadcastState();
    });

    socket.on('confirm-bingo', () => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId() || state.phase !== 'verifying' || !state.bingoClaim) return;
      if (state.bingoClaim.rejectedCells.length > 0) return;

      const claimant = state.players.find((p) => p.id === state.bingoClaim.playerId);
      if (claimant) {
        claimant.wins += 1;
      }

      state.winner = {
        playerId: state.bingoClaim.playerId,
        playerName: state.bingoClaim.playerName,
        cells: state.bingoClaim.cells
      };
      state.bingoClaim = null;
      state.phase = 'finished';
      broadcastState();
    });

    socket.on('reject-bingo', () => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId() || state.phase !== 'verifying' || !state.bingoClaim) return;

      const claimPlayerId = state.bingoClaim.playerId;
      const rejected = state.bingoClaim.rejectedCells || [];

      if (state.marks[claimPlayerId] && rejected.length > 0) {
        for (const cellIdx of rejected) {
          delete state.marks[claimPlayerId][cellIdx];
        }
      }

      state.bingoClaim = null;
      state.phase = 'playing';
      broadcastState();
    });

    socket.on('next-round', (opts) => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId()) return;
      if (state.phase !== 'finished' && state.phase !== 'playing') return;
      const shuffle = Boolean(opts && opts.shuffle);
      startRound({ shuffleFromPool: shuffle });
    });

    socket.on('back-to-lobby', () => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId()) return;
      state.phase = 'lobby';
      state.bingoClaim = null;
      state.winner = null;
      state.marks = {};
      state.playerOrder = {};
      broadcastState();
    });

    socket.on('reset-game', () => {
      const playerId = socketToPlayerId.get(socket.id);
      if (playerId !== getHostId()) return;
      state.phase = 'lobby';
      state.roundNumber = 0;
      state.bingoClaim = null;
      state.winner = null;
      state.marks = {};
      state.playerOrder = {};
      state.board = cloneList(DEFAULT_GRID_25);
      state.reserve = cloneList(RESERVE_QUESTIONS);
      for (const p of state.players) {
        p.wins = 0;
      }
      broadcastState();
    });

    socket.on('disconnect', () => {
      const playerId = socketToPlayerId.get(socket.id);
      socketToPlayerId.delete(socket.id);
      if (!playerId) return;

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
  const io = new Server(server, {
    pingInterval: 10000,
    pingTimeout: 25000
  });

  attachBingoAmigos(app, io, { mountPath: '/', namespace: '/bingo' });

  server.listen(PORT, HOST, () => {
    const ips = getLocalIPv4Addresses();
    const line = '═'.repeat(58);
    console.log('\n' + line);
    console.log('  🧩  SERVIDOR DE BINGO DE AMIGOS ACTIVO');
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

module.exports = { attachBingoAmigos };
