# Race Into Space: Mission Control — Web App Modernization Plan

> **Repository**: `/home/liam/game/raceintospace` (`/Volumes/devbox3/raceintospace`)  
> **Target Deployment**: `devbox3` (`192.168.1.234`) via PM2 — Frontend on `0.0.0.0:5187`, API/WebSocket Server on `0.0.0.0:3006`  
> **Standard Tag**: `A LIam's HomeLab App` (About modal with Version & Build Date)

---

## Vision ("Making It Our Own")

**Race Into Space: Mission Control** is our modern, browser-native reimagining of the classic Cold War Space Race strategy game (*Buzz Aldrin's Race Into Space* / *Race Into Space* v2.0.0).

Rather than building a rigid 320×200 DOS emulator, we are keeping the legendary strategic depth of the original (R&D risk curves, payload/thrust engineering, astronaut specialization, prestige politics, and step-by-step lunar launches) while **completely overhauling the graphics, music, sound, UX, and gameplay depth**:

- **Modernized Graphics**: Widescreen **Retro-Futurist Mission Control** UI, animated Canvas/SVG Spaceports (Cape Canaveral & Baikonur), a real-time 2D/SVG **Live Flight & Orbital Trajectory Visualizer**, interactive VAB rocket blueprints, custom SVG Mission Patches, and a retro **Newspaper Front Page** (with optional archival footage PiP).
- **Brand-New Music & Sound**: Bundled custom **Intro & Ending Music** from `audio/`, backed by an adaptive **Web Audio API** in-game soundtrack (distinct USA vs. USSR themes, 1950s→1970s+ era evolution, 5-layer Mission Control tension system), tactile 1960s console SFX, Quindar radio chatter, and `ffmpeg`-remastered mission/ambient audio.
- **Elevated Gameplay**: Transparent mission probability math, Interactive Lunar Roadmap, Planning-Phase Undo, **Interactive Flight Director Calls** during mid-flight anomalies (with Classic Pure Dice toggle), **Agency Doctrines**, personality-driven AI, Active Espionage, **HomeLab LAN Simultaneous-Turn Multiplayer**, and an optional **"Beyond the Moon" (1957–1985+ Mars)** expansion.

---

## Planning & Design Documentation Suite

Full analysis, design specifications, and technical plans live in [`docs/webapp/`](./docs/webapp/):

| Document | Contents |
| :--- | :--- |
| [**01 — Deep-Dive Game & Codebase Analysis**](./docs/webapp/01-GAME-ANALYSIS.md) | Audit of `src/game/` (~75 C++ files), `data/` asset inventory (24 JSONs, 1,231 PNGs, 418 OGG audio, 559 Theora videos), core BARIS mechanics, and classic pain points to fix. |
| [**02 — Modern Game Design ("Making It Our Own")**](./docs/webapp/02-GAME-DESIGN-MODERNIZATION.md) | Campaign setup, Agency Doctrines, Turn Loop + Undo, Interactive Flight Director Anomaly Calls, Personality AI, Active Espionage, Beyond the Moon (Mars), and LAN Multiplayer. |
| [**03 — Modern Graphics, Art Direction & UI/UX**](./docs/webapp/03-GRAPHICS-AND-UI-OVERHAUL.md) | Retro-Futurist Mission Control visual system, Interactive Spaceport, Real-Time Flight & Orbital Visualizer, VAB Rocket Stack SVG builder, Portraits/Patches/Newspaper, and screen wireframes. |
| [**04 — Modern Music, SFX & Web Audio Design**](./docs/webapp/04-MUSIC-AND-SOUND-DESIGN.md) | Original adaptive soundtrack (USA vs. USSR, era shifts, 5-stage launch tension), hybrid Web Audio synth + Opus stems, tactile console SFX, Quindar radio tones, and `ffmpeg` remastering plan. |
| [**05 — Technical Architecture & Roadmap**](./docs/webapp/05-TECHNICAL-ARCHITECTURE-AND-ROADMAP.md) | Monorepo layout (`packages/engine`, `client`, `server`, `scripts`), deterministic TypeScript simulation, asset pipeline, `devbox3` PM2 deployment (`:5187` / `:3006`), and 5-phase build roadmap. |

---

## Quick Status & Next Steps

1. **DevBox 3 Verified**: Node `v20.20.2`, npm `11.16.0`, `/usr/bin/ffmpeg`, and ports `5187` & `3006` are available.
2. **Ready for Phase 1**: Once you review and approve (or tweak) the plan, we can scaffold `web/` on `devbox3`, run the JSON/audio asset pipeline, stand up the deterministic engine + Vitest suite, and bring the initial Mission Control shell online at `http://192.168.1.234:5187`.
