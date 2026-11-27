# Race Into Space: Mission Control

> **A LIam's HomeLab App** — A modern, widescreen, browser-native reimagining of the Cold War Space Race strategy classic (*Buzz Aldrin's Race Into Space* / *Race Into Space*).

Command **NASA** or **OKB-1** from the earliest orbital satellites of 1957 to a crewed Lunar Landing — and optionally beyond to **Mars (1985+)**. Built with a deterministic TypeScript simulation engine, an illustrated Retro-Futurist Mission Control UI, transparent launch probability telemetry, interactive Flight Director anomaly calls, and a hybrid Web Audio soundtrack.

---

## Features

- **Modern Retro-Futurist Mission Control UI**: Widescreen interactive Cape Canaveral & Baikonur spaceports, live facility badges, radar sweep, keyboard shortcuts (`1`–`6`), and persistent top telemetry bar.
- **Agency Doctrines & Custom Space Programs**: Choose *Balanced*, *Safety First*, *Skunkworks*, *Media Darling*, or *Aggressive R&D*, and customize your Agency and Flight Director names.
- **Transparent Telemetry & Risk Audit**: Live Thrust-to-Weight gauge and exact step-by-step probability math in the Vehicle Assembly Building (VAB), plus one-click **Auto-Assemble** and planning-phase **Undo**.
- **Interactive Flight Director Calls**: When a mid-flight anomaly strikes, make the call — *Manual Override*, *Push Through on Backup*, *Downgrade Mission*, or *Emergency Abort* (or toggle **Classic Dice** mode).
- **Modern Hybrid Audio**: Features custom Intro & Ending music (`audio/`), remastered spaceport/launch sound effects (`data/audio/sounds/`), Apollo 2525 Hz Quindar radio tones, tactile console clicks, and a procedural Web Audio ambient synth bed.
- **112 Historical Astronauts & Cosmonauts**: Imported directly from `data/gamedata/roster.json` alongside 61 mission profiles (`mission.json`), downgrade chains (`downgrades.json`), and 77 seasonal news events (`event.json`).
- **HomeLab Server & Save Slots**: Express + WebSocket backend (`:3006`) for persistent save slots and LAN multiplayer foundation.

---

## Architecture

```text
raceintospace/
├── audio/                 # Custom hero Intro & Ending music MP3s
├── photos/                # Custom Lunar EVA artwork
├── data/                  # Upstream JSON game data, images, and audio
├── src/                   # Upstream C++ reference source
├── WEBAPP_PLAN.md         # Master modernization plan & index
├── docs/webapp/           # Detailed design & architecture docs (01–05)
└── web/                   # Modern Web Application (npm workspaces)
    ├── scripts/           # Data normalizer & ffmpeg media pipeline
    ├── packages/engine/   # Pure TypeScript deterministic engine + Vitest
    ├── client/            # React 19 + TypeScript + Vite + Tailwind + Zustand (:5187)
    └── server/            # Node.js + Express + WebSocket API (:3006)
```

---

## Running on DevBox 3 (`192.168.1.234`)

All installs, builds, tests, asset transcoding, and PM2 daemons run on `devbox3`:

```bash
cd /home/liam/game/raceintospace/web

# 1. Install dependencies
npm install

# 2. Normalize upstream JSON data & remaster audio/photos via ffmpeg
npm run assets

# 3. Build engine, client, and server
npm run build

# 4. Run engine unit tests (Vitest)
npm test

# 5. Start & persist services with PM2
pm2 start ecosystem.config.cjs
pm2 save
```

### Live Endpoints
- **Web App**: `http://192.168.1.234:5187` (`raceintospace`)
- **API & WebSocket**: `http://192.168.1.234:3006` (`raceintospace-server`)

---

## Planning & Design Docs

- [WEBAPP_PLAN.md](./WEBAPP_PLAN.md) — Executive summary & index
- [01 — Deep-Dive Game Analysis](./docs/webapp/01-GAME-ANALYSIS.md)
- [02 — Modern Game Design ("Making It Our Own")](./docs/webapp/02-GAME-DESIGN-MODERNIZATION.md)
- [03 — Modern Graphics, Art Direction & UI/UX](./docs/webapp/03-GRAPHICS-AND-UI-OVERHAUL.md)
- [04 — Modern Music, SFX & Web Audio Design](./docs/webapp/04-MUSIC-AND-SOUND-DESIGN.md)
- [05 — Technical Architecture & Roadmap](./docs/webapp/05-TECHNICAL-ARCHITECTURE-AND-ROADMAP.md)

---

## License & Lineage

Built on top of the open-source [Race Into Space](https://github.com/raceintospace/raceintospace) project (GPLv2).
