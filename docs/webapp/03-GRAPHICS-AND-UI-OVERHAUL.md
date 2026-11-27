# 03 — Modern Graphics, Art Direction & UI/UX Plan

> **Goal**: Replace the cramped 1992 320×200 SDL interface with a crisp, atmospheric, widescreen **Retro-Futurist Mission Control** visual experience that scales cleanly from 1080p/4K desktops to iPads/tablets.

---

## 1. Visual Identity & Art Direction

### Aesthetic: "Apollo Houston Meets Korolev's Baikonur"
Instead of generic flat SaaS cards or muddy low-res pixel art, the UI feels like a **tactile, illuminated 1960s–1970s Flight Control console reimagined with modern vector precision**:

- **Surface Palette**:
  - Deep obsidian / charcoal console panels (`#0B0F17`, `#121824`, `#1A2232`) with subtle brushed-metal borders and recessed instrument bezels.
  - **Faction Accent Themes** (automatically switches based on active player):
    - **USA (NASA)**: Crisp Apollo White (`#F4F6F8`), Telemetry Cyan (`#38BDF8`), Mission Amber (`#F59E0B`), Vermilion Alert (`#EF4444`).
    - **USSR (OKB-1)**: Warm Parchment/Ivory (`#F5EFE6`), Phosphor Emerald (`#34D399`), Soviet Gold (`#FBBF24`), Crimson Alert (`#DC2626`).
- **Typography**:
  - **Display / Headers**: Geometric mid-century aerospace sans (`Space Grotesk` or `Chakra Petch`) — evokes NASA "worm" / Bauhaus technical manuals.
  - **Telemetry / Numbers / Gauges**: Tabular monospace (`JetBrains Mono` or `IBM Plex Mono`) so safety percentages, budgets, and countdown timers never jitter.
  - **News & Newspaper**: Classic editorial serif (`Newsreader` or `Playfair Display`) for the Seasonal Front Page Newspaper.
- **Micro-Details**:
  - Subtle animated oscilloscope/radar sweeps, glowing status LEDs (Green = Nominal, Amber = Caution, Red = Critical), optional lightweight CRT scanline overlay toggle (default subtle/off for maximum crispness).

---

## 2. Upgrading the Graphics (Core Visual Systems)

Rather than stretching tiny 1992 PNGs to fill a 1440p monitor, we will build **four dedicated modern visual renderers** using HTML5 Canvas 2D and crisp SVG:

### A. Interactive Illustrated Spaceport (Cape Canaveral / Baikonur)
- **Full-bleed widescreen Canvas/SVG scene** showing your entire space complex with parallax depth, animated clouds/weather, rotating radar dishes, moving crawler-transporters, and blinking pad warning lights.
- **Visual Era Progression**: As your program grows from 1957 to 1977+, the complex visibly upgrades — wooden shacks and single pads evolve into massive VABs, three active launch complexes, tracking domes, and astronaut training centers.
- **Live Facility HUD Badges**: Every clickable building floats a crisp telemetry pill (e.g., `R&D LAB • 3 Active`, `VAB • Pad A Ready`, `ASTRONAUTS • 4 In Training`, `INTEL • 2 New Reports`) — zero pixel-hunting!
- **Quick-Nav Dock**: Persistent icon+shortcut bar (`1` Spaceport, `2` R&D, `3` VAB, `4` Crews, `5` Missions, `6` Intel, `7` Museum) for fast play.

### B. Real-Time Mission Control & Orbital Flight Visualizer
This is the graphical centerpiece of the game — replacing low-res 320×200 Theora videos as the **primary** visual during launches:
- **Live 2D Canvas Flight Stage**:
  - **Liftoff & Ascent**: Illustrated launch pad with billowing procedural exhaust smoke, dynamic rocket flame plumes, tower umbilical separation, camera shake, and sky gradient transitioning from blue atmosphere → indigo stratosphere → starfield black.
  - **Staging & Orbital Mechanics**: Smooth vector/sprite spacecraft separation, thruster puffs, docking alignment reticles, Trans-Lunar Injection (TLI) burn arcs, Lunar Descent hover dust, flag planting on the lunar surface, and glowing plasma re-entry heatshield!
  - **Anomaly Visuals**: Sparks, tumbling attitude indicators, warning strobes, or dramatic explosion particle bursts if a catastrophic failure occurs.
- **Interactive Orbital Trajectory Map (SVG)**:
  - Shows Earth, Moon, and every step node along the mission's orbital path (`Launch → Orbit → TLI → Lunar Orbit → Descent → Landing → Ascent → Return`), lighting up in real time as each step resolves.
- **Live Telemetry Strip**:
  - Animated gauges & sparklines for **Altitude (km)**, **Velocity (m/s)**, **G-Force**, **Hull Integrity**, and **Step Safety Roll** (visual dice/probability bar showing exact roll vs. target).
- **Optional "Archival Footage" Picture-in-Picture**:
  - A toggleable retro CRT monitor inset in the corner of Mission Control that plays the transcoded historical/classic clips from `data/video/` for players who love the nostalgic footage alongside the modern visualizer!

### C. Modern Hardware Blueprints & Interactive VAB Rocket Stack
- **VAB Visual Rocket Builder**:
  - Displays a **live scaled SVG blueprint** of your assembled rocket on the right pane as you snap together Booster + Rocket + Kicker + Capsule + Lunar Module.
  - Shows real-time **Thrust-to-Weight Bar** (Green/Amber/Red), total payload mass, and visual safety rating bars with R&D cap markers (`Current Safety` / `Max R&D` / `Max Safety`).
- **R&D Lab Blueprint Cards**:
  - Clean technical blueprint illustrations (white/cyan schematic lines on dark blueprint grid) for every satellite, rocket, capsule, and lunar module, plus a mini **Safety History Sparkline** showing how reliability improved across seasons.

### D. Modernized Portraits, Patches & Newspaper Front Page
- **Astronaut Portraits**:
  - Stylized high-contrast mid-century vector/illustrated portrait frames with agency flight-suit colors, rank pips, status badges (Active, Training, Injured, Veteran, Memorial), and skill radar/bar meters.
  - Optional toggle in Settings to display the classic archival PNGs from `data/images/faces/` with crisp pixel scaling.
- **Procedural Mission Patch Generator (SVG)**:
  - Every mission gets a unique circular/shield embroidered-style SVG mission patch (mission number, crew surnames around the rim, orbital motif) that gets pinned to your Museum & Hall of Fame.
- **Retro Newspaper Front Page**:
  - Major milestones (First Satellite, First Human in Space, First Moon Landing, or Major Tragedies) generate a full-screen stylized **1960s Newspaper Front Page** (*The Washington Chronicle* / *Pravda*) with bold serif headlines, mission telemetry summary, and a "Save PNG" export button.

---

## 3. Screen-by-Screen Layout Architecture

### Persistent Top Telemetry Bar (Always Visible)
`[Agency Emblem & Name]` | `[Season / Year: SPRING 1964]` | `[Budget: 48 MB]` | `[Prestige: USA 84 vs USSR 79]` | `[Active Pads: A:● B:○ C:—]` | `[Undo]` | `[Audio]` | `[About]` | `[END SEASON ▶]`

### Core Screens
1. **Spaceport Hub**: Full-bleed interactive complex + collapsible right-hand "Director's Briefing" sidebar (active missions, alerts, quick tips).
2. **R&D & Purchasing Lab**: 4-tab hardware catalog (Probes, Rockets, Manned, Misc) with blueprint preview, R&D team slider (0–5 teams with expected safety gain range `+2% to +9%`), and instant inventory purchasing.
3. **Astronaut / Cosmonaut Complex**: Split-pane roster + training pipeline + visual Crew Builder (drag-or-click astronauts into Primary & Backup Flight Crews with live compatibility score).
4. **Future Missions & Lunar Roadmap**:
   - Tab 1: **Mission Planner** — filterable catalog, orbital step preview, and exact success-probability breakdown.
   - Tab 2: **Lunar Roadmap** — interactive visual tech tree comparing LOR, EOR, Direct Ascent, and Historical paths.
5. **Vehicle Assembly Building (VAB)**: Pad selector (A/B/C), interactive rocket stack blueprint, Auto-Assemble button, Rush/Scrub controls, and final Risk Audit.
6. **Mission Control Center**: Full-screen command room with Live Flight Canvas, Orbital Trajectory SVG, Telemetry Strip, Flight Director Decision Modal, and optional Archival CRT PiP.
7. **News Broadcast & Intelligence Desk**: Stylized TV/Teletype seasonal news feed + CIA/KGB rival tracking dashboard.
8. **Museum, Analytics & Hall of Fame**: Prestige Race line chart, Budget efficiency graph, Mission Patch Wall, and Astronaut Memorial/Hall of Fame.

---

## 4. Responsive & Standard HomeLab UI Requirements

- **Viewport Support**: Optimized for `1280×800` through `3840×2160` desktops, with clean responsive layouts for landscape tablets (`1024×768+`).
- **Accessibility**: Keyboard navigation, colorblind-safe status indicators (icons + labels, never color alone), reduced-motion toggle.
- **Standard HomeLab About Modal** (accessible from the top bar & main menu):
  - App Name: **Race Into Space: Mission Control**
  - **Version**: Read dynamically from `package.json`
  - **Build Date**: Injected at build time via Vite `define` (`__BUILD_DATE__`)
  - **Tag**: `A LIam's HomeLab App`
