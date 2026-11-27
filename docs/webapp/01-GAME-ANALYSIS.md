# 01 — Deep-Dive Game & Codebase Analysis

> **Repository**: `/home/liam/game/raceintospace` (`/Volumes/devbox3/raceintospace`)  
> **Upstream Version**: Race Into Space v2.0.0 (GPLv2, C++ / SDL 1.2)  
> **Lineage**: Open-source continuation of *Buzz Aldrin's Race Into Space* (Interplay, 1992/1994), adapted from Fritz Bronner's *Liftoff!* board game.

---

## 1. Executive Summary

*Race Into Space* is one of the deepest turn-based management/strategy games ever made. Over a 20-year Cold War campaign (Spring 1957 – Fall 1977, 2 turns per year), the player leads either the **United States (NASA)** or the **Soviet Union (OKB-1)** from the earliest orbital satellites to a crewed lunar landing and safe return.

The open-source C++ repository is **exceptionally valuable as a blueprint and data source** for a modern web reimagining:
- Almost all structured game data has already been migrated from legacy binary blobs to **24 JSON files** in `data/gamedata/`.
- All core simulation rules (R&D safety dice, VAB thrust-to-weight, mission step-chain resolution, prestige, budget, and AI) are cleanly readable in `src/game/*.cpp` and partially covered by Boost.Test unit tests in `test/game/`.
- However, the **presentation layer is frozen in 1992**: a 320×200 indexed-palette SDL 1.2 framebuffer, opaque dice math, pixel-hunting navigation, low-res Theora video clips, and **no bundled music** (all 32 original tracks were stripped to a separate `nonfree` repo for copyright reasons).

---

## 2. Source Code Architecture (`src/game/`)

The codebase consists of ~75 C++ source files. Below is a functional map of the modules we will reference (and modernize) when building our TypeScript simulation engine:

| Domain | C++ Reference Files | Core Responsibilities |
| :--- | :--- | :--- |
| **Core State & Types** | `data.h`, `state_utils.cpp`, `start.cpp` | `Players[2]`, `Equipment`, `Astros`, `MissionType`, `PrestType`, `Defl` settings, Cereal JSON save/load. |
| **Turn & Admin Loop** | `game_main.cpp`, `admin.cpp`, `port.cpp`, `review.cpp` | Main turn loop (Spring/Fall), Spaceport hub hotspots, save/load, seasonal end-of-turn processing. |
| **R&D & Hardware** | `rdplex.cpp`, `hardware.cpp`, `hardef.cpp` | 4 hardware categories (Probes, Rockets, Manned Craft, Misc), R&D dice rolls, Max R&D vs. Max Safety caps, unit purchasing, damage repair. |
| **Astronauts & Crews** | `ast0.cpp`–`ast4.cpp`, `ast_mod.cpp`, `crew.cpp`, `roster.cpp` | 5 recruitment groups, Basic Training (3 seasons), Advanced Specialization (Capsule, LM, EVA, Docking, Endurance), morale, compatibility, medical bay, flight crew assignment. |
| **Missions & VAB** | `future.cpp`, `futbub.cpp`, `vab.cpp`, `vehicle.cpp`, `newmis.cpp`, `rush.cpp`, `downgrader.cpp` | 61 mission profiles (`mission.json`), payload-to-thrust matching, rocket+booster stacking, pad scheduling (Pads A/B/C), rush penalties, mission downgrades. |
| **Mission Execution** | `mc.cpp`, `mc2.cpp`, `mis_m.cpp`, `mis_c.cpp`, `mission_util.cpp` | Step-by-step mission chain execution (`MAX_STEPS = 60`), safety checks, crew skill modifiers, failure severity tables (`fails.json`), aborts, death/injury rolls. |
| **Prestige & Economy** | `prest.cpp`, `budget.cpp`, `endgame.cpp`, `records.cpp`, `museum.cpp` | 28 Prestige Firsts (`MAXIMUM_PRESTIGE_NUM`), Milestone/Duration penalties, Congressional/Politburo budget calculation, Lunar victory scoring, Hall of Fame. |
| **News & Espionage** | `news.cpp`, `news_sup.cpp`, `news_suq.cpp`, `intel.cpp` | 100 seasonal event cards (`event.json`), historical/random news broadcasts, CIA/KGB intelligence briefings, hardware spying. |
| **AI Opponents** | `aimast.cpp`, `aimis.cpp`, `aipur.cpp` | Strategic lunar-path planning, automated hardware purchasing/R&D, mission scheduling, and pad assignment. |
| **Audio & Video** | `music_vorbis.cpp`, `mmfile.cpp`, `bzanim.cpp`, `sdlhelper.cpp` | Vorbis OGG playback, Theora OGG video decoding, 32-track music key table (`music_key[]`), SDL 1.2 blitting. |

### Existing Test Coverage (`test/game/`)
The repo includes 5 Boost.Test suites (`downgrade_test.cpp`, `mission_predicates_test.cpp`, `mission_step_chain_test.cpp`, `mission_test.cpp`, `roster_test.cpp`) that document subtle edge cases in mission step traversal and downgrades — ideal reference fixtures for our Vitest engine suite.

---

## 3. Data & Media Asset Inventory (`data/`)

Total `data/` footprint: **~89 MB** across four directories.

| Directory | Files | Size | Format | Web Readiness & Plan |
| :--- | :---: | :---: | :--- | :--- |
| `data/gamedata/` | 29 files (24 JSON + 5 `.cdr`) | 13 MB | Cereal JSON & legacy binary | **High Value.** Directly parse & normalize JSONs (`mission.json`, `roster.json`, `event.json`, `fails.json`, `downgrades.json`, `missSteps.json`, `seq.json`, `fseq.json`, `help.json`) into clean TypeScript data modules. |
| `data/images/` | 1,231 files | 7.1 MB | PNG | **Selective / Archival.** Portraits (`faces/`), patches (`patches/`), blueprints (`rd/`), spaceport (`port/`), intel/news graphics. Low-res 1990s art — we will build **modern vector/illustrated graphics** as our primary visual layer while optionally keeping originals for an "Archival View". |
| `data/audio/` | 418 files | 40 MB | OGG Vorbis | **Remaster + Expand.** Contains `sounds/` (13 ambient spaceport clips: crawler, crane, jet, radar, lightning, thrust, crash), `mission/` (launch & mission audio), and `news/`. **Music directory is missing** (copyrighted). We will remaster key SFX and compose/synthesize a brand-new modern soundtrack + UI SFX suite. |
| `data/video/` | 559 files | 29 MB | OGG Theora | **Optional Archival / Transcode.** Short 1990s-resolution historical/mission clips (`mission/`, `news/`, `training/`). Browsers no longer support OGG Theora natively; `devbox3` has `/usr/bin/ffmpeg` to batch-transcode to H.264 MP4/WebM if desired as a retro picture-in-picture feed alongside our new real-time Canvas/SVG flight visualizer. |

### Key JSON Schemas Worth Preserving
- **`mission.json` (61 missions)**: Defines every mission from `ORBITAL SATELLITE` (#1) through `HISTORICAL LUNAR LANDING` (#53) and `DIRECT ASCENT` (#54–61), including duration, docking, EVA, LM, joint-launch flags, and prestige categories (`PCat`).
- **`missSteps.json` & `downgrades.json`**: Encodes the exact sequence of flight steps per mission and valid mid-flight downgrade chains when a step fails non-catastrophically.
- **`roster.json`**: Complete historical rosters of US Astronauts (Mercury 7, New Nine, etc.) and Soviet Cosmonauts with all 5 skill ratings (`capsule`, `lunar`, `eva`, `docking`, `endurance`).
- **`event.json` & `fails.json`**: 100 Cold War political/technical event cards and detailed step-failure outcome tables.

---

## 4. Core Gameplay Pillars (What Makes It Great)

1. **The R&D Risk Curve**: Hardware starts fragile (e.g., 10–35% safety). Spending R&D improves safety up to a `MaxRD` cap (~75–85%); the only way to reach `MaxSafety` (95–98%) is to **fly it in space** and earn real flight experience. Pushing too fast kills crews; moving too slow loses the Moon.
2. **Interlocking Milestone Tension**: Skipping foundational steps (e.g., attempting a Manned Orbital flight without first flying a Satellite or Suborbital test) applies severe **Milestone Penalties** to mission safety rolls.
3. **Budget Politics**: Every season's funding from Congress or the Politburo depends on your **Prestige** relative to your rival. A spectacular failure hurts your budget; a historic "First" unlocks massive funding.
4. **Multiple Strategic Paths to the Moon**: Players choose between **Lunar Orbit Rendezvous (LOR)**, **Earth Orbit Rendezvous (EOR)**, **Direct Ascent**, or **Joint Multi-Launch** architectures — each with different R&D costs, rocket payload requirements, and risk profiles.
5. **White-Knuckle Mission Resolution**: Watching a 12-step lunar mission unfold one critical check at a time (Liftoff → Staging → TLI → Lunar Orbit → Descent → Touchdown → Ascent → Docking → Re-entry) creates unmatched emergent drama.

---

## 5. Pain Points & Modernization Opportunities

Because we are **making this our own version**, we are not bound to 1992 constraints. Here is what we should explicitly fix or reinvent:

| Classic Pain Point | Our Modern Solution |
| :--- | :--- |
| **320×200 Cramped UI & Pixel Hunting** | Full-screen responsive widescreen **Mission Control** layout with persistent top telemetry bar, keyboard shortcuts, and an interactive illustrated Spaceport with live status badges. |
| **Opaque Probability Math** | Transparent **Mission Risk Analyzer** showing exact per-step safety %, active penalties (Milestone, Duration, New Hardware, Rush), crew bonuses, and overall Full Success / Downgrade / Catastrophe odds before launch. |
| **Passive Mission Watching** | **Interactive Flight Director Decisions**: When an anomaly strikes mid-flight, choose between *Manual Override*, *Abort to Safe Orbit*, *Push Through*, or *Mid-Flight Downgrade* (with a "Classic Purist" toggle for pure RNG fans). |
| **No Undo & Accidental Turn-End Mistakes** | Free **Planning-Phase Undo** + a **Pre-Turn Launch Readiness Checklist** catching missing hardware, unassigned crews, or unspent R&D before ending the season. |
| **Missing Soundtrack & Dated 1992 Audio** | Brand-new **Adaptive Web Audio + Multi-Stem Soundtrack** (USA vs. USSR themes, era progression, Mission Control tension layers) + crisp tactile console SFX & radio chatter. |
| **Low-Res 1992 Art & Theora Video** | **Modern Vector/Canvas Graphics**: Animated Spaceport, real-time 2D/SVG Orbital Trajectory & Telemetry Visualizer, clean hardware blueprints, and modern portraits/patches (with optional Archival Footage PiP). |
| **Hard Stop at 1977 & Single-PC Play** | Optional **"Beyond the Moon" (1957–1985+)** expansion (Space Stations, Shuttles, Mars), Agency Doctrines, smarter personality-driven AI, and **HomeLab LAN Multiplayer** via WebSockets. |
