const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const os = require('os');
const path = require('path');

const { attachStop } = require('./stop-local/server');
const { attachCharadas } = require('./charadas-local/server');
const { attachBingoAmigos } = require('./bingo-amigos-local/server');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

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

async function startHubServer() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    pingInterval: 10000,
    pingTimeout: 25000
  });

  const menuNsp = io.of('/menu');

  let stopGame = null;
  let charadasGame = null;
  let bingoGame = null;

  function buildGamesPayload() {
    const ips = getLocalIPv4Addresses();
    return {
      urls: ips.map(({ name, address }) => ({
        name,
        url: `http://${address}:${PORT}`
      })),
      games: [
        {
          id: 'stop',
          path: '/stop/',
          ...(stopGame
            ? stopGame.getSummary()
            : { playersCount: 0, phase: 'lobby', phaseLabel: 'Disponible' })
        },
        {
          id: 'charadas',
          path: '/charadas/',
          ...(charadasGame
            ? charadasGame.getSummary()
            : { playersCount: 0, phase: 'lobby', phaseLabel: 'Disponible' })
        },
        {
          id: 'bingo',
          path: '/bingo/',
          ...(bingoGame
            ? bingoGame.getSummary()
            : { playersCount: 0, phase: 'lobby', phaseLabel: 'Disponible' })
        }
      ]
    };
  }

  function broadcastMenuStatus() {
    menuNsp.emit('games-status', buildGamesPayload());
  }

  // Menú principal en la raíz
  app.use(express.static(path.join(__dirname, 'public')));

  // Endpoint REST opcional con estado de juegos y URLs Wi-Fi
  app.get('/api/games', (_req, res) => {
    res.json(buildGamesPayload());
  });

  // Montar los juegos bajo la misma IP y puerto
  stopGame = attachStop(app, io, {
    mountPath: '/stop',
    namespace: '/stop',
    onStatusChange: broadcastMenuStatus
  });

  charadasGame = attachCharadas(app, io, {
    mountPath: '/charadas',
    namespace: '/charadas',
    onStatusChange: broadcastMenuStatus
  });

  bingoGame = attachBingoAmigos(app, io, {
    mountPath: '/bingo',
    namespace: '/bingo',
    onStatusChange: broadcastMenuStatus
  });

  menuNsp.on('connection', (socket) => {
    socket.emit('games-status', buildGamesPayload());
  });

  // Cargar diccionario español para STOP antes de escuchar
  try {
    await stopGame.init();
    console.log('  📚 Diccionario ortográfico en español cargado para ¡STOP!.');
  } catch (err) {
    console.error('  ⚠️ No se pudo cargar el diccionario ortográfico:', err.message);
  }

  server.listen(PORT, HOST, () => {
    const ips = getLocalIPv4Addresses();
    const line = '═'.repeat(62);
    console.log('\n' + line);
    console.log('  🎉  MENÚ DE JUEGOS PARA EVENTOS SOCIALES ACTIVO');
    console.log(line);
    console.log(`  Local:              http://localhost:${PORT}`);
    if (ips.length > 0) {
      ips.forEach(({ name, address }) => {
        console.log(`  Red Wi-Fi (${name}):  http://${address}:${PORT}`);
      });
    } else {
      console.log('  No se detectó una dirección IPv4 de red local.');
    }
    console.log('  ──────────────────────────────────────────────────────────');
    console.log(`  ✋ ¡STOP!:          http://localhost:${PORT}/stop`);
    console.log(`  🎭 ¡Charadas!:      http://localhost:${PORT}/charadas`);
    console.log(`  🧩 ¡Bingo Amigos!:  http://localhost:${PORT}/bingo`);
    console.log(line + '\n');
  });
}

startHubServer();
