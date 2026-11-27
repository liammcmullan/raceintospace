import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SAVES_DIR = resolve(__dirname, '../saves');
mkdirSync(SAVES_DIR, { recursive: true });

const HOST = process.env.HOST ?? '0.0.0.0';
const PORT = Number(process.env.PORT ?? 3006);

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

function safeSlotName(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'autosave';
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'raceintospace-server',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/saves', (_req, res) => {
  const files = readdirSync(SAVES_DIR).filter((f) => f.endsWith('.json') && !f.startsWith('._'));
  const slots = files.map((file) => {
    const data = JSON.parse(readFileSync(resolve(SAVES_DIR, file), 'utf-8'));
    return {
      slot: file.replace(/\.json$/, ''),
      savedAt: data.savedAt,
      year: data.state?.year,
      season: data.state?.season,
      agency: data.state?.settings?.agencyName,
    };
  });
  res.json({ slots });
});

app.get('/api/saves/:slot', (req, res) => {
  const slot = safeSlotName(req.params.slot);
  const filePath = resolve(SAVES_DIR, `${slot}.json`);
  if (!existsSync(filePath)) {
    res.status(404).json({ error: 'Save slot not found' });
    return;
  }
  const payload = JSON.parse(readFileSync(filePath, 'utf-8'));
  res.json(payload);
});

app.post('/api/saves', (req, res) => {
  const slot = safeSlotName(String(req.body?.slot ?? 'autosave'));
  const state = req.body?.state;
  if (!state) {
    res.status(400).json({ error: 'Missing state payload' });
    return;
  }
  const filePath = resolve(SAVES_DIR, `${slot}.json`);
  writeFileSync(
    filePath,
    JSON.stringify({ slot, savedAt: new Date().toISOString(), state }, null, 2)
  );
  res.json({ ok: true, slot });
});

const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

wss.on('connection', (socket) => {
  socket.send(
    JSON.stringify({
      type: 'welcome',
      message: 'Connected to Race Into Space: Mission Control Relay',
    })
  );

  socket.on('message', (raw) => {
    // Echo/broadcast relay foundation for Phase 5 LAN multiplayer
    for (const client of wss.clients) {
      if (client !== socket && client.readyState === 1) {
        client.send(raw.toString());
      }
    }
  });
});

httpServer.listen(PORT, HOST, () => {
  console.log(`[raceintospace-server] listening on http://${HOST}:${PORT}`);
});
