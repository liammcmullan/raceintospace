# 05 — Technical Architecture, Asset Pipeline & Roadmap

> **Server**: `devbox3` (`192.168.1.234`) — **Zero local execution on MacBook Air**  
> **Ports**: Frontend `0.0.0.0:5187` (`raceintospace`) | Backend API & WebSocket `0.0.0.0:3006` (`raceintospace-server`)  
> **Verified Runtime on `devbox3`**: Node `v20.20.2`, npm `11.16.0`, `/usr/bin/ffmpeg`, PM2 v7.

---

## 1. Repository & Monorepo Layout

We keep the original upstream C++ codebase intact at the repository root as a read-only reference and data source, and build our modern web app inside `web/`:

```text
/home/liam/game/raceintospace/
├── audio/                        # Custom hero music (Intro & Ending MP3s)
├── photos/                       # Custom high-res lunar EVA artwork
├── video/                        # Custom / replacement mission movie packs
├── data/                         # Upstream JSON, PNG, OGG audio/video (read-only source)
├── src/                          # Upstream C++ reference implementation
├── test/                         # Upstream Boost.Test reference cases
├── WEBAPP_PLAN.md                # Executive summary & index
├── docs/webapp/                  # Detailed design & architecture docs (01–05)
└── web/                          # Modern Web Application (npm workspaces)
    ├── package.json              # Root workspace scripts (build, test, assets, dev)
    ├── ecosystem.config.cjs      # PM2 configuration for devbox3 (:5187 & :3006)
    ├── scripts/
    │   ├── normalize-data.ts     # Extracts & validates data/gamedata/*.json → clean TS/JSON
    │   └── transcode-media.ts    # Uses /usr/bin/ffmpeg to remaster audio & optional video
    ├── packages/
    │   └── engine/               # Pure TypeScript deterministic game engine
    │       ├── src/
    │       │   ├── types/        # GameState, Hardware, Crew, Mission, Event, Doctrine
    │       │   ├── rng.ts        # Seeded PRNG (Mulberry32/PCG) for replays & multiplayer
    │       │   ├── data/         # Normalized mission, roster, event, fail, downgrade tables
    │       │   ├── systems/      # rd.ts, vab.ts, crew.ts, mission.ts, budget.ts, prestige.ts, intel.ts, ai.ts
    │       │   ├── reducer.ts    # Pure action dispatcher + undo snapshot stack
    │       │   └── index.ts
    │       └── test/             # Comprehensive Vitest suite (mirrors & expands test/game/)
    ├── client/                   # React 19 + TypeScript + Vite + Tailwind CSS + Zustand
    │   ├── public/assets/        # Generated normalized media (remastered audio, optional MP4s)
    │   └── src/
    │       ├── audio/            # Web Audio API synth engine, SFX bank, mixer & ducking
    │       ├── canvas/           # Spaceport renderer, Live Flight visualizer, VAB SVG builder
    │       ├── components/       # TopBar, AboutModal, Modals, Blueprints, Newspaper, Charts
    │       ├── screens/          # Spaceport, RDLab, VAB, Astronauts, Missions, MissionControl, Intel, Museum
    │       ├── store/            # Zustand store wrapping packages/engine + WS multiplayer sync
    │       └── App.tsx
    └── server/                   # Node.js + Express + ws + SQLite (better-sqlite3)
        └── src/
            ├── db.ts             # SQLite schema: saves, hall_of_fame, multiplayer_rooms
            ├── routes/           # REST API for saves, leaderboards, campaign export
            ├── ws.ts             # Simultaneous-turn LAN multiplayer & live launch sync
            └── index.ts          # Binds to 0.0.0.0:3006
```

---

## 2. Core Engineering Decisions

### A. Pure Deterministic Simulation Engine (`packages/engine`)
- **Zero DOM / Browser dependencies**: Runs identically in the browser (single-player/hotseat), in Vitest (CI/unit tests), and on the Node.js server (authoritative LAN multiplayer validation).
- **Seeded PRNG**: Every campaign stores a `rngSeed` and `rngState`. This enables:
  - Instant **Undo** during the planning phase.
  - Exact **Mission Replays** in the Museum.
  - Desync-free **Simultaneous-Turn Multiplayer**.
- **Transparent Probability Calculator**: A pure function `calculateMissionOdds(state, missionId, vehicle, crew)` runs the exact same rules as `resolveMissionStep()` so the UI's Risk Analyzer is **100% mathematically truthful** — never out of sync with the engine.

### B. Automated Asset Pipeline (`web/scripts/`)
Executed remotely on `devbox3` via SSH:
1. **`normalize-data.ts`**:
   - Reads `data/gamedata/*.json` (`mission.json`, `roster.json`, `event.json`, `fails.json`, `downgrades.json`, `missSteps.json`, `help.json`).
   - Strips Cereal wrapper noise (`cereal_class_version`, `value0..value35` object maps → clean arrays) and outputs strongly typed, validated JSON bundles for `packages/engine`.
2. **`transcode-media.ts`**:
   - Normalizes custom hero music from `audio/` (`Race Into Space - Intro Music.mp3` → `intro.mp3`, `Race Into Space - Ending Music.mp3` → `ending.mp3`) to `-16 LUFS` and copies them into `web/client/public/assets/audio/music/`.
   - Copies/optimizes custom imagery from `photos/` (`lunar_eva*.jpg`) into `web/client/public/assets/photos/` for Lunar Landing & Newspaper Front Page backdrops.
   - Uses `/usr/bin/ffmpeg` on `devbox3` to remaster `data/audio/sounds/*.ogg` and key `data/audio/mission/*.ogg` clips with `-af loudnorm=I=-16:TP=-1.5:LRA=11` into `.webm` (Opus) + `.mp3`.
   - Batch-transcodes custom/replacement mission movies from `video/` (and optionally `data/video/mission/*.ogg`) → H.264 `.mp4` (`-c:v libx264 -crf 26 -pix_fmt yuv420p`) for the toggleable **Archival CRT PiP** / mission playback mode.

### C. DevBox 3 Deployment & Standards
- **Remote-Only Execution**: All `npm install`, `npm run build`, `npm test`, asset transcoding, and PM2 commands run strictly on `devbox3` via `ssh liam@192.168.1.234`.
- **Port Allocation** (to be registered in `/Volumes/devbox3/AGENTS.md` when Phase 1 starts):
  - `5187`: `raceintospace` (Vite frontend / static build served on `0.0.0.0:5187`)
  - `3006`: `raceintospace-server` (Express + WebSocket API on `0.0.0.0:3006`)
- **PM2 Persistence**: Both processes managed via `web/ecosystem.config.cjs` and persisted with `pm2 save`.
- **Standard About Modal**:
  - Reads `version` from `web/client/package.json`.
  - Injects `__BUILD_DATE__` in `vite.config.ts` via `define`.
  - Displays **`A LIam's HomeLab App`**.

---

## 3. Five-Phase Implementation Roadmap

### Phase 1: Foundation, Asset Pipeline & Core Engine
- [ ] Scaffold `web/` npm workspaces (`packages/engine`, `client`, `server`, `scripts`) on `devbox3`.
- [ ] Build `normalize-data.ts` to convert `data/gamedata/*.json` into clean TypeScript data bundles.
- [ ] Implement core `GameState`, seeded PRNG, and core simulation modules (`rd.ts`, `vab.ts`, `crew.ts`, `mission.ts`, `budget.ts`, `prestige.ts`) with Vitest unit tests.
- [ ] Configure Vite (`0.0.0.0:5187`), Express (`0.0.0.0:3006`), PM2 (`ecosystem.config.cjs`), register ports in `/Volumes/devbox3/AGENTS.md`, and implement the **About Modal** (`A LIam's HomeLab App`).
- **Verification**: `npm test` passes on `devbox3`; `http://192.168.1.234:5187` loads the Mission Control shell + About Modal.

### Phase 2: Playable Planning Loop & Modern UI
- [ ] Build the **Interactive Canvas/SVG Spaceport** (Cape Canaveral & Baikonur) with animated ambience, era evolution, and live facility badges.
- [ ] Build **R&D & Purchasing Lab** (blueprints, safety sparklines, team sliders, inventory).
- [ ] Build **Astronaut/Cosmonaut Complex** (5 recruitment groups, Basic/Advanced training, Crew Builder with compatibility matrix).
- [ ] Build **Future Missions**, **Interactive Lunar Roadmap**, and **VAB Rocket Stack Builder** (live SVG rocket stack, thrust-to-weight gauge, Auto-Assemble, Pre-Turn Readiness Checklist, Planning-Phase Undo).
- [ ] Implement Seasonal News Broadcasts, Congressional/Politburo Budget calculation, and Save/Load (local + SQLite).

### Phase 3: Mission Control Center, Live Flight Visualizer & Endgame
- [ ] Build the **Live 2D Canvas Flight Visualizer** (liftoff flames/smoke, atmospheric-to-space ascent, staging, orbital burns, lunar descent/landing, re-entry plasma, failure effects).
- [ ] Build the **Interactive Orbital Trajectory SVG Map** & **Live Telemetry Strip** (Altitude, Velocity, G-Force, Roll Inspector).
- [ ] Implement **Interactive Flight Director Calls** (Pre-Ignition Go/No-Go + Mid-Flight Anomaly Triage: Manual Override, Push Through, Downgrade, Abort) + Classic Pure Dice toggle.
- [ ] Implement Prestige Milestones, Lunar Victory sequence, **Retro Newspaper Front Page** (with PNG export), and Museum/Analytics charts.

### Phase 4: Modern Audio Suite, Smarter AI & Espionage
- [ ] Build the **Web Audio Adaptive Soundtrack Engine** (USA vs. USSR themes, 1950s→1970s era progression, 5-layer Mission Control tension crossfading).
- [ ] Implement tactile UI SFX, Quindar radio chatter tones, and run `transcode-media.ts` via `ffmpeg` on `devbox3` to remaster `data/audio/` clips (plus optional Archival CRT video PiP).
- [ ] Implement personality-driven Rival AI (`Historical`, `Lunar Rush`, `Methodical`, `Opportunistic`) and the **Active CIA/KGB Intelligence Desk**.
- [ ] Responsive tablet layout polish, keyboard shortcuts, and accessibility pass.

### Phase 5: HomeLab Multiplayer & "Beyond the Moon" Expansion
- [ ] Implement **Hotseat (2P Local)** with privacy handoff screen.
- [ ] Implement **LAN WebSocket Multiplayer** on `:3006` (simultaneous planning phase + synchronized live Mission Control launch viewing + SQLite room persistence).
- [ ] Add **Agency Doctrines**, **Custom Space Program Branding & Mission Patch Generator**, and **Hall of Fame Leaderboard**.
- [ ] Add optional **"Beyond the Moon" (1957–1985+)** expansion (Space Stations, Reusable Shuttles, Deep Space Probes, Crewed Mars Landing).
