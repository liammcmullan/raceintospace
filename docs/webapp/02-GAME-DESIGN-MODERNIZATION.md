# 02 — Modern Game Design Document ("Making It Our Own")

> **Working Title**: **Race Into Space: Mission Control**  
> **Genre**: Turn-Based Space Program Strategy & Real-Time Mission Control Drama  
> **Modes**: Single-Player vs. AI, Hotseat (2P Local), HomeLab LAN Multiplayer (WebSocket)

---

## 1. Design Philosophy

We are not building a museum-piece emulator of a 1992 DOS game. We are building **our own modern flagship space-race strategy game** that inherits the tense, addictive strategic core of *Race Into Space* while feeling like a crisp, atmospheric 2026 strategy title.

### Three Core Pillars
1. **Clarity Without Dumbing Down**: Keep the deep interlocking mechanics (R&D curves, payload/thrust physics, crew specialization, prestige budgets), but surface every formula, risk factor, and prerequisite cleanly in the UI.
2. **Agency During the Drama**: Turn Mission Control from a passive dice-watching screen into a nail-biting **Flight Director command seat** where your judgment under pressure saves crews or wins history.
3. **Replayability & Sandbox Freedom**: Agency Doctrines, custom space programs, personality-driven rival AI, LAN multiplayer, and an optional **Beyond the Moon (Mars)** endgame make every campaign feel distinct.

---

## 2. Campaign Setup & Agency Identity

Before Spring 1957 begins, players configure their campaign:

### A. Superpower & Custom Branding
- **Superpower**: **United States** or **Soviet Union** (each with distinct starting tech trees, historical hardware names, visual palette, and musical identity).
- **Custom Agency Options**: Customize Agency Name (e.g., *NASA*, *ARES*, *OKB-1*), Flight Director Name, and design a **Custom Agency Emblem** (shape, colors, orbital/star/rocket icon).

### B. Agency Doctrines (Pick 1 at Campaign Start)
Adds strategic asymmetry and replayability:
| Doctrine | Bonus | Trade-Off |
| :--- | :--- | :--- |
| **Safety First** | +5% Max Safety cap on all hardware; -20% crew fatality chance on aborts. | R&D rolls gain 1 less max point; +10% unit purchase cost. |
| **Skunkworks** | -20% initial program startup costs; 1 free R&D roll per season on your newest hardware. | -3% starting base safety on brand-new hardware. |
| **Media Darling** | +15% Prestige-to-Budget conversion; +2 bonus Prestige on historic Firsts. | -25% steeper budget penalty after catastrophic failures. |
| **Aggressive R&D** | +1 extra R&D die available per hardware program per season. | Failure severity rolls skew +10% harsher when flying below 75% safety. |
| **Balanced (Classic)** | No modifiers — pure classic balance. | None. |

### C. Campaign Ruleset Toggles
- **Flight Director Mode**: *Interactive Anomaly Calls* (Default) vs. *Classic Pure Dice* (Original BARIS rules).
- **Era Scope**: *Lunar Race (1957–1977)* vs. *Beyond the Moon (1957–1985+ Mars)*.
- **Historical Options**: Early gender-integrated astronaut recruitment, randomized hardware stats ("What-If" mode), and AI Difficulty / Personality.

---

## 3. Core Turn Structure

Each year has two seasons (**Spring** and **Fall**). Every turn flows through four clean phases:

```mermaid
flowchart LR
    A["1. Seasonal Briefing<br/>News, Events, Intel & Budget"] --> B["2. Planning Phase<br/>R&D, VAB, Crew, Missions<br/>(Free Undo)"]
    B --> C["3. Pre-Launch Checklist<br/>Readiness & Risk Audit"]
    C --> D["4. Mission Control<br/>Live Launches & Flight<br/>Director Calls"]
    D --> E["5. Season Review<br/>Prestige, Milestones &<br/>Newspaper Front Page"]
    E --> A
```

### Planning Phase Improvements
- **Free Turn Undo**: Any purchase, R&D spend, crew reassignment, or mission scrub can be undone freely until you lock in **End Season**.
- **Interactive Lunar Roadmap**: A dedicated visual tech-tree/progression board displaying the 4 Lunar Architectures (**LOR**, **EOR**, **Direct Ascent**, **Historical**) with live Green/Amber/Red status indicators showing exactly which hardware, milestones, and crew skills you still need.
- **One-Click VAB Auto-Assemble**: Select a mission and click **Auto-Configure** to pick the optimal rocket/booster/capsule/kicker stack that meets weight requirements, while still allowing full manual customization.
- **Pre-Turn Readiness Checklist**: Automatic warnings before ending a turn if a pad has a scheduled mission missing hardware, an injured/unassigned crew, a severe Rush Penalty, or unspent R&D budget.

---

## 4. Signature New Mechanic: Interactive Flight Director Calls

In the original game, once you hit Launch, you simply watch dice roll. In **Race Into Space: Mission Control**, major missions feature **tense, meaningful decisions**:

### A. Pre-Ignition Go / No-Go Poll
Before liftoff, Mission Control displays a live Weather & Telemetry Check (Pad Weather, Booster Pressure, Guidance Sync). If a minor amber warning appears:
- **GO for Launch**: Launch immediately with a small safety modifier (e.g., `-5%` on Step 1).
- **Hold & Scrub (-1 Season / Re-roll next window)**: Delay launch to resolve the issue, preserving hardware and crew at the cost of time.

### B. Mid-Flight Anomaly Triage
When a mission step fails its safety check (non-instant-explosion), the telemetry pauses with a dramatic klaxon and presents **2–4 tactical options** based on the step and hardware:
1. **Manual Override** *(Crew Skill Check)*: Hand control to the Commander/Pilot. Rolls against their **Capsule** or **LM** skill (with a clear `%` chance shown). Success recovers the step cleanly! Failure escalates severity.
2. **Push Through / Backup System** *(Hardware Check)*: Risk the secondary system to keep the primary mission objective alive. High reward (keeps full Prestige), higher catastrophe risk.
3. **Mid-Flight Downgrade**: Immediately pivot to a safer fallback mission from `downgrades.json` (e.g., abort Lunar Descent and convert to a safe Lunar Orbit flyby — salvaging partial Prestige and bringing the crew home).
4. **Emergency Abort**: Trigger the Launch Escape System or immediate de-orbit burn. Forfeits Prestige, dramatically maximizes crew survival.

> Players who prefer the classic hands-off tension can toggle **Classic Pure Dice** at any time in Campaign Settings.

---

## 5. Deepened Systems

### A. Smarter, Personality-Driven Rival AI
Instead of the predictable original AI, choose (or randomize) the rival Director's doctrine:
- **Historical**: Mirrors real-world NASA/Soviet pacing and milestones.
- **Lunar Rush**: Prioritizes fast R&D and bold, high-risk leaps to beat you to the Moon early.
- **Methodical Engineer**: Grinds high safety ratings, rarely loses crews, dominates late-game reliability.
- **Opportunistic Saboteur**: Invests heavily in Intelligence, mirrors your weak spots, and snipes unclaimed Prestige Firsts.

### B. Active Intelligence & Espionage Desk (CIA / KGB)
Upgrade the passive original intel screen into a light strategic sub-system:
- Allocate a small optional **Intel Budget** each season across 3 postures:
  - **Reconnaissance**: Reveals rival scheduled missions, hardware safety ranges, and lunar path.
  - **Counter-Intelligence**: Shields your R&D from theft and prevents rival sabotage events.
  - **Covert Ops** *(High Risk)*: Attempt to acquire rival R&D data (+safety boost on a matching hardware category) or delay a rival pad — risking a Prestige scandal if exposed.

### C. Crew Personalities, Morale & Legacy
- Keep the rich 5-skill system (`Capsule`, `LM`, `EVA`, `Docking`, `Endurance`) and crew compatibility matrix.
- Add **Veteran Perks** earned from surviving real flights (e.g., *Steely-Eyed Missile Man*: +8% on Manual Override checks; *Orbital Ace*: +5% Docking safety; *National Hero*: +2 Prestige whenever flying).
- Full **Astronaut Hall of Fame & Memorial Wall** tracking every flight, EVA, lunar footstep, and fallen hero.

---

## 6. Optional Expansion: "Beyond the Moon" (1957–1985+)

When toggled on, landing on the Moon is no longer the mandatory game-over screen — it opens **Phase II: Deep Space Supremacy** (or a Victory Points race to 1985):
- **Orbital Space Stations** (*Skylab* / *Salyut* / *Mir*): Multi-season docking hubs that grant passive R&D bonuses and endurance training.
- **Reusable Spaceplanes** (*Space Shuttle* / *Buran*): High upfront R&D cost, dramatically lower per-launch cost for orbital missions.
- **Grand Tour Deep Space Probes** (*Pioneer*, *Voyager*, *Venera*, *Viking*): High-prestige unmanned missions to Venus, Mars, Jupiter, and Saturn.
- **Ultimate Victory: Crewed Mars Landing**: Requires heavy-lift rockets, orbital assembly, long-duration life support, and a Mars Excursion Module.

---

## 7. HomeLab Multiplayer Modes

Designed specifically for Liam's HomeLab network (`192.168.1.234`):
1. **Hotseat (Local 2-Player)**: Pass-and-play on one browser with a clean "Hand Off to Soviet/US Director" privacy interstitial so neither player sees the other's VAB or Intel.
2. **LAN Simultaneous-Turn PvP (WebSocket `:3006`)**:
   - Both players plan their Spring/Fall turn **at the same time** (no waiting 5 minutes for the other player!).
   - Once both click **Ready for Launch**, the server locks the turn and transitions both browsers into **Synchronized Mission Control**, where both players watch each other's launches unfold live with real-time telemetry and shared drama.
   - Supports **Async Play-by-Turn** too (save state persisted in SQLite so you can take turns over days).
