// ─────────────────────────────────────────────────────────────
//  Halo — Server
//  Serves the frontend HTML + handles WebSocket signalling
//  Run: node server.js
// ─────────────────────────────────────────────────────────────

const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const { randomBytes } = require('crypto');

const PORT = process.env.PORT || 3000;

// ── HTTP server — serves index.html for every request ────────
const httpServer = http.createServer((req, res) => {
  const filePath = path.join(__dirname, 'public', 'index.html');
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500);
      res.end('Error loading app');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(data);
  });
});

// ── WebSocket signalling ──────────────────────────────────────
const wss = new WebSocketServer({ server: httpServer });
const clients = new Map(); // id → ws

wss.on('connection', (ws) => {
  const id = randomBytes(3).toString('hex');
  clients.set(id, ws);
  ws.send(JSON.stringify({ type: 'welcome', id }));
  console.log(`[+] ${id} connected  (${clients.size} total)`);

  ws.on('message', (data) => {
    let msg;
    try { msg = JSON.parse(data); } catch { return; }

    const target = clients.get(msg.to);
    if (!target || target.readyState !== 1) {
      ws.send(JSON.stringify({
        type: 'error',
        message: `Peer "${msg.to}" not found or offline`,
      }));
      return;
    }
    target.send(JSON.stringify(msg));
  });

  ws.on('close', () => {
    clients.delete(id);
    console.log(`[-] ${id} disconnected  (${clients.size} total)`);
  });

  ws.on('error', (err) => {
    console.error(`[!] ${id}:`, err.message);
    clients.delete(id);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Halo running on http://localhost:${PORT}`);
});
