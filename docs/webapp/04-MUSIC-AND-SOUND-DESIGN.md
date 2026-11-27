# 04 — Modern Music, Sound Effects & Web Audio Design

> **Key Finding**: In the cloned repository, `src/game/music_vorbis.cpp` defines **32 music tracks**, while `data/audio/music/` was left empty for copyright reasons. We now have **custom hero music tracks** in `/audio/` (`Race Into Space - Intro Music.mp3` and `Race Into Space - Ending Music.mp3`), alongside 418 OGG files in `data/audio/` (13 spaceport ambient sounds + mission/news clips).
>
> **Opportunity**: We will build a **hybrid modern Web Audio soundscape** that showcases our custom Intro & Ending MP3 tracks for title/campaign-end moments, backed by an original adaptive in-game soundtrack, crisp tactile console SFX, and remastered mission/ambient audio.

---

## 1. Musical Direction & Adaptive Soundtrack

Instead of static looping MIDI tracks, our music system adapts dynamically to **Faction**, **Historical Era**, **Current Screen**, and **Mission Tension**.

### A. Faction Musical Identity
| Dimension | United States (NASA) | Soviet Union (OKB-1) |
| :--- | :--- | :--- |
| **Harmonic Mood** | Hopeful major/Lydian voicings, wide brass fifths, warm analog pads | Heroic minor/Dorian voicings, resonant low strings, bold brass fanfares |
| **Instrumentation** | Analog poly-synth (Prophet/Juno vibe), muted jazz-age trumpets, upright bass pulse, Rhodes keys | Deep cello/contrabass ostinato, French horns, analog bass pulse, shimmering bell arpeggios |
| **Spaceport Theme** | Sunlit coastal optimism (Cape Canaveral) | Vast steppe determination (Baikonur Cosmodrome) |

### B. Era Evolution (Subtle Shifts Across Decades)
- **1957–1961 (Dawn of Space)**: Sparse, mysterious Cold War tension — pulsing radar sonar, theremin-like sine leads, tight snare brushes.
- **1962–1969 (The Lunar Sprint)**: Confident, soaring mid-century space-age documentary score — driving rhythms, lush pads, bold brass swells.
- **1970–1985+ (Deep Space / Beyond the Moon)**: Expansive cosmic ambient synth (inspired by Vangelis / *Apollo: Atmospheres & Soundtracks*) — shimmering arpeggios, slow cathedral-like chords.

### C. Mission Control Dynamic Tension Layers
During launches, the music seamlessly crossfades through 5 intensity stems without harsh cuts:
1. **Pre-Launch / Go-No-Go**: Low sub-bass drone + rhythmic telemetry pulse (80 BPM).
2. **T-Minus 10 & Ignition**: Rising orchestral/synth crescendo + sub-rumble swell.
3. **Orbital / Trans-Lunar Cruise**: Weightless, crystalline ambient pad with soft radio pings.
4. **Anomaly / Flight Director Call**: Urgent pulsing bass + high-tension minor ostinato + subtle master alarm chime.
5. **Outcome Stingers**:
   - *Historic Milestone / Moon Landing*: Triumphant full-chord brass & synth fanfare.
   - *Nominal Mission Complete*: Warm, resolved documentary cadence.
   - *Catastrophe / Crew Loss*: Quiet, solemn low-string & solo-horn elegy.

---

## 2. Hybrid Music Production Strategy

To ensure the game sounds awesome immediately on Day 1 **and** can grow even richer over time:

1. **Tier 1 (Bundled Hero Tracks from `/audio/` — Ready Now!)**:
   - **`audio/Race Into Space - Intro Music.mp3`** (`1:36`, 44.1 kHz stereo, 128 kbps): Main Title Screen, Campaign Setup, and Opening Sequence theme (with smooth loop/fade-out into Spaceport).
   - **`audio/Race Into Space - Ending Music.mp3`** (`1:06`, 44.1 kHz stereo, 128 kbps): Lunar Landing Victory, Campaign Endgame Summary, Newspaper Front Page celebration, and Credits/Hall of Fame theme.
   - Served via `web/client/public/assets/audio/music/` (`intro.mp3` & `ending.mp3`, loudness-normalized to `-16 LUFS` in our `ffmpeg` pipeline so volume matches our SFX and in-game music seamlessly).
2. **Tier 2 (Built-In Procedural Web Audio Synth Engine — In-Game Adaptive Score)**:
   - A lightweight TypeScript synthesizer built directly on the browser's **Web Audio API** (using polyphonic detuned oscillators, resonant low-pass filters, algorithmic convolution reverb, and a tempo-synced step sequencer).
   - Generates clean, non-repetitive ambient beds, tension pulses, chord progressions, and musical stingers for all active gameplay contexts (USA/USSR Spaceport, R&D Lab, VAB, Intel Desk, Mission Control 5-layer tension, and Memorial elegy).
   - Total code footprint: ~25 KB, zero external dependencies, instant load.
3. **Tier 3 (Expandable Drop-In Music Stems)**:
   - Any additional `.mp3` / `.ogg` / `.webm` tracks dropped into `/audio/` later will be automatically picked up by the asset pipeline and mapped to in-game scenes (e.g., Spaceport, VAB, Mission Control) with smooth crossfading.

---

## 3. Modernized Sound Effects (SFX) & Radio Chatter

### A. Tactile Mission Control UI SFX (Synthesized + Crisp Samples)
Every interaction should feel like flipping a real 1960s flight-console switch:
- **Console Toggle / Button Click**: Crisp mechanical micro-switch click (distinct pitch for primary vs. secondary controls).
- **R&D Die Roll / Research Complete**: Analog mechanical counter ticks + pleasant oscilloscope confirmation chime.
- **VAB Hardware Snap**: Heavy metallic latch + pneumatic lock sound when attaching rocket stages.
- **Launch Pad Scrub / Warning**: Double-beep amber caution tone.
- **News Teletype**: Authentic subtle mechanical teletype clatter as headlines print across the screen.
- **Newspaper Print**: Crisp newsprint snap when the Front Page appears.

### B. Remastered Mission & Ambient Audio (From `data/audio/`)
We will run an automated `ffmpeg` pipeline on `devbox3` to remaster the best usable clips from `data/audio/sounds/` and `data/audio/mission/`:
- **Processing Chain**: Resample to 44.1 kHz stereo, apply gentle high-pass/low-pass cleanup, loudness normalization (`loudnorm` to -16 LUFS), and encode to **Opus (`.webm`) + fallback `.mp3`**.
- **Spaceport Ambience Layer**: Subtle, low-volume looping bed mixing distant coastal wind / steppe wind with occasional crawler rumbles (`crawler.ogg`), radar sweeps (`radarus.ogg` / `radarsv.ogg`), jet flybys (`jet.ogg`), and crane clanks (`crane.ogg`).
- **Launch & Telemetry SFX**:
  - Authentic **Quindar Tones** (the iconic 2525 Hz / 2475 Hz Apollo capcom "beep" tones!) framing simulated radio chatter during mission steps.
  - Deep multi-layered rocket ignition roar (`vthrust.ogg` enhanced with Web Audio sub-bass rumble & crackle).
  - Stage separation pyrotechnic thump, thruster RCS puffs (filtered white-noise bursts), and Master Caution/Warning klaxon during anomalies.

---

## 4. Web Audio API Architecture

```mermaid
flowchart LR
    M["Music Engine<br/>(Synth + Opus Stems)"] --> MB["Music Bus<br/>(Gain + Auto-Duck)"]
    S["UI & Mission SFX"] --> SB["SFX Bus<br/>(Gain)"]
    A["Spaceport Ambience"] --> AB["Ambient Bus<br/>(Gain + Lowpass)"]
    R["Radio & Quindar Chatter"] --> RB["Voice/Radio Bus<br/>(Bandpass 300-3kHz + Gain)"]
    MB --> COMP["Master DynamicsCompressor"]
    SB --> COMP
    AB --> COMP
    RB --> COMP
    COMP --> OUT["Master Gain → AudioContext Destination"]
```

### Engineering Best Practices
- **Browser Autoplay Compliance**: Initialize/resume `AudioContext` gracefully on the user's first pointer/key gesture with a non-intrusive audio indicator in the top bar.
- **Automatic Ducking**: When a Countdown, Anomaly Klaxon, or Radio Chatter plays, the Music Bus smoothly ducks by `-8 dB` over `250 ms` and restores smoothly afterward.
- **User Controls**: Dedicated Audio Popover in the top telemetry bar with independent sliders for **Master**, **Music**, **SFX**, and **Ambience**, plus a `M` keyboard shortcut for instant mute. Settings persist in `localStorage`.
- **Zero Memory Leaks**: Short UI SFX decoded once into `AudioBuffer` cache; longer stems streamed via `<audio>` + `MediaElementAudioSourceNode` or lazily decoded.
