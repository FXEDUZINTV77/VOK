// ===== STRIKE ZONE - SERVIDOR MULTIPLAYER =====
// Node.js + Express (arquivos estáticos) + ws (WebSocket, sincronização em tempo real)

const express = require('express');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;
const SERVER_START_EPOCH = Date.now(); // usado para sincronizar o ciclo dia/noite entre clientes

const players = new Map(); // id -> dados do jogador
let nextId = 1;

const SPAWN_POINTS = [
  { x: 10, z: 10 }, { x: -10, z: 10 }, { x: 10, z: -10 }, { x: -10, z: -10 },
  { x: 30, z: 0 }, { x: -30, z: 0 }, { x: 0, z: 30 }, { x: 0, z: -30 },
  { x: 20, z: -20 }, { x: -20, z: 20 }
];
function randomSpawn() {
  return SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
}

function broadcastAll(obj, exceptWs) {
  const msg = JSON.stringify(obj);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && client !== exceptWs) {
      client.send(msg);
    }
  });
}

function publicPlayerList() {
  return Array.from(players.values()).map((p) => ({
    id: p.id, name: p.name, x: p.x, y: p.y, z: p.z, yaw: p.yaw,
    health: p.health, alive: p.alive, kills: p.kills, deaths: p.deaths
  }));
}

wss.on('connection', (ws) => {
  const id = 'p' + (nextId++);
  const spawn = randomSpawn();
  const player = {
    ws, id, name: 'Jogador' + id.slice(1),
    x: spawn.x, y: 1.7, z: spawn.z, yaw: 0,
    health: 100, alive: true, kills: 0, deaths: 0,
    lastUpdate: Date.now()
  };
  players.set(id, player);

  // Envia estado inicial só para este jogador
  ws.send(JSON.stringify({
    t: 'init',
    id,
    serverStartEpoch: SERVER_START_EPOCH,
    players: publicPlayerList()
  }));

  // Avisa todo mundo que alguém entrou
  broadcastAll({ t: 'join', id, name: player.name, x: player.x, y: player.y, z: player.z }, ws);

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }
    const p = players.get(id);
    if (!p) return;

    if (msg.t === 'setName' && typeof msg.name === 'string') {
      p.name = msg.name.slice(0, 16) || p.name;
      broadcastAll({ t: 'renamed', id, name: p.name });
    }

    else if (msg.t === 'state') {
      if (!p.alive) return;
      p.x = clampNum(msg.x, -400, 400);
      p.y = clampNum(msg.y, -10, 200);
      p.z = clampNum(msg.z, -400, 400);
      p.yaw = Number(msg.yaw) || 0;
      p.lastUpdate = Date.now();
    }

    else if (msg.t === 'shoot') {
      // repassa evento de tiro (som/flash) para os outros verem
      broadcastAll({ t: 'shot', id }, ws);
    }

    else if (msg.t === 'hit') {
      const target = players.get(msg.targetId);
      if (!target || !target.alive || target.id === id) return;
      const dmg = msg.headshot ? 40 : 20;
      target.health -= dmg;

      if (target.health <= 0) {
        target.health = 0;
        target.alive = false;
        p.kills += 1;
        target.deaths += 1;
        broadcastAll({
          t: 'kill',
          killerId: p.id, killerName: p.name,
          victimId: target.id, victimName: target.name
        });
        setTimeout(() => respawnPlayer(target.id), 3000);
      } else {
        broadcastAll({ t: 'damaged', id: target.id, health: target.health, byId: p.id });
      }
    }
  });

  ws.on('close', () => {
    players.delete(id);
    broadcastAll({ t: 'leave', id });
  });

  ws.on('error', () => {
    players.delete(id);
    broadcastAll({ t: 'leave', id });
  });
});

function respawnPlayer(id) {
  const p = players.get(id);
  if (!p) return;
  const spawn = randomSpawn();
  p.x = spawn.x; p.y = 1.7; p.z = spawn.z;
  p.health = 100; p.alive = true;
  broadcastAll({ t: 'respawn', id, x: p.x, y: p.y, z: p.z });
}

function clampNum(v, min, max) {
  v = Number(v);
  if (Number.isNaN(v)) return 0;
  return Math.max(min, Math.min(max, v));
}

// Envia posições de todo mundo, em pacote único, ~15 vezes por segundo
setInterval(() => {
  if (players.size === 0) return;
  broadcastAll({ t: 'players', list: publicPlayerList() });
}, 66);

server.listen(PORT, () => {
  console.log('Strike Zone multiplayer server rodando na porta ' + PORT);
});
