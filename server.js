// Serwer Leicero: podaje stronę gry i przekazuje stan między graczami w pokoju.
// Nie zapisuje niczego na dysku. Pokój wybiera adres: /?room=nazwa
const http = require('http');
const fs = require('fs');
const path = require('path');
const { randomBytes } = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 16;      // osób w jednym pokoju
const MAX_ROOMS = 100;
const MAX_MESSAGE = 16 * 1024;
const MAX_STATE = 12 * 1024; // łączny stan jednego gracza
const MAX_PER_SECOND = 60;   // wiadomości od jednego gracza

const page = fs.readFileSync(path.join(__dirname, 'public', 'index.html'));
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/health') return res.end('ok');
  if (url !== '/' && url !== '/index.html') { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  res.end(page);
});

const rooms = new Map(); // nazwa -> Map(id -> { ws, state })
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_MESSAGE });
const send = (ws, msg) => { if (ws.readyState === 1 && ws.bufferedAmount < 1e6) ws.send(msg); };

wss.on('connection', (ws, req) => {
  ws.on('error', () => {});
  const name = (new URL(req.url, 'http://x').searchParams.get('room') || 'main').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32) || 'main';
  if (!rooms.has(name) && rooms.size >= MAX_ROOMS) return ws.close(4002, 'too many rooms');
  const room = rooms.get(name) || new Map();
  if (room.size >= MAX_PLAYERS) return ws.close(4001, 'room full');
  rooms.set(name, room);

  const id = randomBytes(6).toString('hex');
  const me = { ws, state: {} };
  const others = (msg) => { for (const [k, p] of room) if (k !== id) send(p.ws, msg); };
  send(ws, JSON.stringify({ t: 'hello', id, peers: [...room].map(([k, p]) => [k, p.state]) }));
  room.set(id, me);
  others(JSON.stringify({ t: 'join', id }));

  let count = 0, second = 0;
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (raw, binary) => {
    const now = Math.floor(Date.now() / 1000);
    if (now !== second) { second = now; count = 0; }
    if (binary || ++count > MAX_PER_SECOND * 3) return ws.close(4003, 'too many messages');
    let patch;
    try { patch = JSON.parse(raw); } catch { return; }
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return;
    const next = Object.assign(Object.create(null), me.state);
    for (const k of Object.keys(patch)) {
      if (!/^[a-z0-9]{1,8}$/i.test(k)) return;
      if (patch[k] === null) delete next[k]; else next[k] = patch[k];
    }
    if (JSON.stringify(next).length > MAX_STATE) return;
    me.state = next;
    others(JSON.stringify({ t: 'p', id, p: patch }));
  });
  ws.on('close', () => {
    room.delete(id);
    others(JSON.stringify({ t: 'left', id }));
    if (!room.size && rooms.get(name) === room) rooms.delete(name);
  });
});

// martwe połączenia znikają po kilkunastu sekundach
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 8000);
server.listen(PORT, () => console.log(`Leicero: http://localhost:${PORT}`));
