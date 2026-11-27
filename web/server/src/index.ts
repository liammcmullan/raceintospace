import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SAVES_DIR = resolve(__dirname, '../saves');
const HOF_FILE = resolve(SAVES_DIR, '_hall_of_fame.json');
mkdirSync(SAVES_DIR, { recursive: true });

const HOST = process.env.HOST ?? '0.0.0.0';
const PORT = Number(process.env.PORT ?? 3006);

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

function safeSlotName(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'autosave';
}

interface HallOfFameEntry {
  id: string;
  agencyName: string;
  directorName: string;
  agency: 'usa' | 'ussr';
  prestige: number;
  year: number;
  season: string;
  endReason: string;
  recordedAt: string;
}

function readHallOfFame(): HallOfFameEntry[] {
  if (!existsSync(HOF_FILE)) return [];
  try {
    return JSON.parse(readFileSync(HOF_FILE, 'utf-8')) as HallOfFameEntry[];
  } catch {
    return [];
  }
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'raceintospace-server',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/saves', (_req, res) => {
  const files = readdirSync(SAVES_DIR).filter(
    (f) => f.endsWith('.json') && !f.startsWith('._') && !f.startsWith('_')
  );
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

app.get('/api/hall-of-fame', (_req, res) => {
  const entries = readHallOfFame().sort((a, b) => b.prestige - a.prestige).slice(0, 25);
  res.json({ entries });
});

app.post('/api/hall-of-fame', (req, res) => {
  const body = req.body ?? {};
  const entries = readHallOfFame();
  const entry: HallOfFameEntry = {
    id: `hof-${Date.now()}`,
    agencyName: String(body.agencyName ?? 'Space Agency').slice(0, 32),
    directorName: String(body.directorName ?? 'Director').slice(0, 32),
    agency: body.agency === 'ussr' ? 'ussr' : 'usa',
    prestige: Number(body.prestige ?? 0),
    year: Number(body.year ?? 1969),
    season: String(body.season ?? 'spring'),
    endReason: String(body.endReason ?? 'Campaign completed').slice(0, 140),
    recordedAt: new Date().toISOString(),
  };
  entries.push(entry);
  writeFileSync(HOF_FILE, JSON.stringify(entries, null, 2));
  res.json({ ok: true, entry });
});

// --- LAN Multiplayer Room Manager ---
interface RoomMember {
  ws: WebSocket;
  agency: 'usa' | 'ussr';
  directorName: string;
}

interface LanRoom {
  code: string;
  members: RoomMember[];
  latestState: unknown | null;
}

const rooms = new Map<string, LanRoom>();

function broadcastRoom(room: LanRoom, payload: unknown, except?: WebSocket): void {
  const msg = JSON.stringify(payload);
  for (const m of room.members) {
    if (m.ws !== except && m.ws.readyState === 1) {
      m.ws.send(msg);
    }
  }
}

const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

wss.on('connection', (socket) => {
  let joinedRoom: LanRoom | null = null;

  socket.on('message', (raw) => {
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(raw.toString()) as Record<string, unknown>;
    } catch {
      return;
    }

    if (data.type === 'join') {
      const code = String(data.roomCode ?? 'MOON')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 8) || 'MOON';
      const agency: 'usa' | 'ussr' = data.agency === 'ussr' ? 'ussr' : 'usa';
      const directorName = String(data.directorName ?? 'Director').slice(0, 24);

      let room = rooms.get(code);
      if (!room) {
        room = { code, members: [], latestState: data.state ?? null };
        rooms.set(code, room);
      }
      room.members = room.members.filter((m) => m.ws !== socket);
      room.members.push({ ws: socket, agency, directorName });
      joinedRoom = room;

      const roster = room.members.map((m) => ({ agency: m.agency, directorName: m.directorName }));
      socket.send(
        JSON.stringify({
          type: 'joined',
          roomCode: code,
          roster,
          state: room.latestState,
        })
      );
      broadcastRoom(room, { type: 'roster', roomCode: code, roster }, socket);
      return;
    }

    if (data.type === 'sync_state' && joinedRoom) {
      joinedRoom.latestState = data.state;
      broadcastRoom(
        joinedRoom,
        {
          type: 'state_update',
          roomCode: joinedRoom.code,
          state: data.state,
          fromAgency: data.fromAgency,
        },
        socket
      );
    }
  });

  socket.on('close', () => {
    if (!joinedRoom) return;
    joinedRoom.members = joinedRoom.members.filter((m) => m.ws !== socket);
    if (joinedRoom.members.length === 0) {
      rooms.delete(joinedRoom.code);
    } else {
      const roster = joinedRoom.members.map((m) => ({ agency: m.agency, directorName: m.directorName }));
      broadcastRoom(joinedRoom, { type: 'roster', roomCode: joinedRoom.code, roster });
    }
  });
});

httpServer.listen(PORT, HOST, () => {
  console.log(`[raceintospace-server] v1.0.0 listening on http://${HOST}:${PORT}`);
});
