import { create } from 'zustand';
import {
  createNewCampaign,
  investRD,
  purchaseHardware,
  buildLaunchPad,
  recruitAstronautGroup,
  trainAstronaut,
  createFlightCrew,
  disbandFlightCrew,
  scheduleMission,
  scrubMission,
  beginPadLaunch,
  stepActiveMission,
  resolveFlightDirectorDecision,
  clearActiveMission,
  advanceSeason,
  confirmHotseatHandoff,
  resolveExecutiveDecision,
  setIntelPolicy,
  executeCovertOp,
  type AgencyId,
  type CampaignSettings,
  type FlightDirectorChoiceId,
  type GameState,
  type IntelPosture,
  type SkillKey,
  type VehicleStack,
} from '@ris/engine';

export type NavTab = 'spaceport' | 'rd' | 'vab' | 'crew' | 'missions' | 'intel' | 'museum';

interface LanPeer {
  agency: AgencyId;
  directorName: string;
}

interface GameStore {
  started: boolean;
  activeTab: NavTab;
  game: GameState;
  undoStack: GameState[];
  lastRdToast: string | null;
  aboutOpen: boolean;
  settingsOpen: boolean;
  saveModalOpen: boolean;

  // LAN Multiplayer state
  lanRoomCode: string | null;
  lanConnected: boolean;
  lanPeers: LanPeer[];

  setActiveTab: (tab: NavTab) => void;
  setAboutOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setSaveModalOpen: (open: boolean) => void;
  startCampaign: (settings: Partial<CampaignSettings>, lanRoomCode?: string) => void;
  returnToTitle: () => void;
  undo: () => void;
  clearToast: () => void;
  confirmHandoff: () => void;

  // Player actions (operate on active agency)
  buyHardware: (hwId: string) => void;
  runRD: (hwId: string, teams: number) => void;
  buildPad: (padIndex: 0 | 1 | 2) => void;
  recruitCrew: () => void;
  trainCrew: (astroId: string, focus: SkillKey) => void;
  formFlightCrew: (programId: string, memberIds: string[]) => void;
  removeFlightCrew: (crewId: string) => void;
  schedulePadMission: (padIndex: 0 | 1 | 2, missionId: number, vehicle: VehicleStack, crewIds: string[]) => void;
  scrubPadMission: (padIndex: 0 | 1 | 2) => void;
  launchPad: (padIndex: 0 | 1 | 2) => void;
  stepMission: () => void;
  decideAnomaly: (choice: FlightDirectorChoiceId) => void;
  closeMissionControl: () => void;
  endSeason: () => void;
  chooseExecutiveDecision: (optionId: string) => void;
  updateIntelPolicy: (budget: number, posture: IntelPosture) => void;
  runCovertOp: (op: 'tech_theft' | 'sabotage') => void;
  saveToServer: (slotName?: string) => Promise<boolean>;
  loadFromState: (loaded: GameState) => void;
  recordHallOfFame: () => Promise<void>;
}

const STORAGE_KEY = 'ris-mission-control-autosave-v1';
let activeSocket: WebSocket | null = null;

function loadAutosave(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed.activePlayer) parsed.activePlayer = parsed.settings.playerAgency;
    if (!parsed.settings.playMode) parsed.settings.playMode = 'solo';
    return parsed;
  } catch {
    return null;
  }
}

function persistAutosave(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function broadcastIfLan(state: GameState, fromAgency: AgencyId): void {
  if (activeSocket && activeSocket.readyState === WebSocket.OPEN) {
    activeSocket.send(JSON.stringify({ type: 'sync_state', state, fromAgency }));
  }
}

function disconnectSocket(): void {
  if (activeSocket) {
    activeSocket.close();
    activeSocket = null;
  }
}

function getActingAgency(game: GameState): AgencyId {
  return game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
}

export const useGameStore = create<GameStore>((set, get) => ({
  started: false,
  activeTab: 'spaceport',
  game: loadAutosave() ?? createNewCampaign(),
  undoStack: [],
  lastRdToast: null,
  aboutOpen: false,
  settingsOpen: false,
  saveModalOpen: false,
  lanRoomCode: null,
  lanConnected: false,
  lanPeers: [],

  setActiveTab: (tab) => set({ activeTab: tab }),
  setAboutOpen: (open) => set({ aboutOpen: open }),
  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setSaveModalOpen: (open) => set({ saveModalOpen: open }),
  clearToast: () => set({ lastRdToast: null }),

  startCampaign: (settings, roomCode) => {
    disconnectSocket();
    const fresh = createNewCampaign(settings);
    persistAutosave(fresh);

    if (fresh.settings.playMode === 'lan' && roomCode) {
      const code = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'MOON';
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      activeSocket = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'join',
            roomCode: code,
            agency: fresh.settings.playerAgency,
            directorName: fresh.settings.directorName,
            state: fresh,
          })
        );
        set({ lanConnected: true, lanRoomCode: code, lastRdToast: `Connected to LAN Room ${code}` });
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as {
            type: string;
            roster?: LanPeer[];
            state?: GameState;
            fromAgency?: AgencyId;
          };
          if (msg.type === 'joined' || msg.type === 'roster') {
            set({ lanPeers: msg.roster ?? [] });
            if (msg.type === 'joined' && msg.state) {
              // Preserve our own local playerAgency choice when joining an existing LAN room
              const localAgency = get().game.settings.playerAgency;
              const synced: GameState = {
                ...msg.state,
                settings: { ...msg.state.settings, playerAgency: localAgency, playMode: 'lan' },
              };
              persistAutosave(synced);
              set({ game: synced });
            }
          } else if (msg.type === 'state_update' && msg.state) {
            const localAgency = get().game.settings.playerAgency;
            const synced: GameState = {
              ...msg.state,
              settings: { ...msg.state.settings, playerAgency: localAgency, playMode: 'lan' },
            };
            persistAutosave(synced);
            set({
              game: synced,
              lastRdToast: `LAN sync from ${(msg.fromAgency ?? 'rival').toUpperCase()}`,
            });
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        set({ lanConnected: false });
      };
    }

    set({
      started: true,
      activeTab: 'spaceport',
      game: fresh,
      undoStack: [],
      lastRdToast: null,
      lanRoomCode: fresh.settings.playMode === 'lan' ? roomCode ?? 'MOON' : null,
    });
  },

  returnToTitle: () => {
    disconnectSocket();
    set({ started: false, lanConnected: false, lanRoomCode: null, lanPeers: [] });
  },

  confirmHandoff: () => {
    const { game } = get();
    const next = confirmHotseatHandoff(game);
    persistAutosave(next);
    set({ game: next, activeTab: 'spaceport' });
  },

  undo: () => {
    const { undoStack } = get();
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    persistAutosave(prev);
    broadcastIfLan(prev, getActingAgency(prev));
    set({ game: prev, undoStack: undoStack.slice(0, -1), lastRdToast: 'Action undone.' });
  },

  buyHardware: (hwId) => {
    const { game, undoStack } = get();
    const ag = getActingAgency(game);
    const next = purchaseHardware(game, ag, hwId);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({ game: next, undoStack: [...undoStack.slice(-15), game] });
  },

  runRD: (hwId, teams) => {
    const { game, undoStack } = get();
    const ag = getActingAgency(game);
    const { state: next, gain } = investRD(game, ag, hwId, teams);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({
      game: next,
      undoStack: [...undoStack.slice(-15), game],
      lastRdToast: gain > 0 ? `R&D complete: +${gain}% Safety Factor!` : 'R&D reached Max R&D cap.',
    });
  },

  buildPad: (padIndex) => {
    const { game, undoStack } = get();
    const ag = getActingAgency(game);
    const next = buildLaunchPad(game, ag, padIndex);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({ game: next, undoStack: [...undoStack.slice(-15), game] });
  },

  recruitCrew: () => {
    const { game, undoStack } = get();
    const ag = getActingAgency(game);
    const next = recruitAstronautGroup(game, ag);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({ game: next, undoStack: [...undoStack.slice(-15), game] });
  },

  trainCrew: (astroId, focus) => {
    const { game, undoStack } = get();
    const ag = getActingAgency(game);
    const next = trainAstronaut(game, ag, astroId, focus);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({ game: next, undoStack: [...undoStack.slice(-15), game] });
  },

  formFlightCrew: (programId, memberIds) => {
    const { game, undoStack } = get();
    const ag = getActingAgency(game);
    const next = createFlightCrew(game, ag, programId, memberIds);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({
      game: next,
      undoStack: [...undoStack.slice(-15), game],
      lastRdToast: 'Flight Crew certified and assigned to capsule program!',
    });
  },

  removeFlightCrew: (crewId) => {
    const { game, undoStack } = get();
    const ag = getActingAgency(game);
    const next = disbandFlightCrew(game, ag, crewId);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({ game: next, undoStack: [...undoStack.slice(-15), game], lastRdToast: 'Flight Crew disbanded.' });
  },

  schedulePadMission: (padIndex, missionId, vehicle, crewIds) => {
    const { game, undoStack } = get();
    const ag = getActingAgency(game);
    const next = scheduleMission(game, ag, padIndex, missionId, vehicle, crewIds);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({
      game: next,
      undoStack: [...undoStack.slice(-15), game],
      lastRdToast: `Mission scheduled on Pad ${['A', 'B', 'C'][padIndex]}!`,
    });
  },

  scrubPadMission: (padIndex) => {
    const { game, undoStack } = get();
    const ag = getActingAgency(game);
    const next = scrubMission(game, ag, padIndex);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({ game: next, undoStack: [...undoStack.slice(-15), game] });
  },

  launchPad: (padIndex) => {
    const { game } = get();
    const ag = getActingAgency(game);
    const next = beginPadLaunch(game, ag, padIndex);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({ game: next, undoStack: [] });
  },

  stepMission: () => {
    const { game } = get();
    const next = stepActiveMission(game);
    persistAutosave(next);
    broadcastIfLan(next, getActingAgency(next));
    set({ game: next });
    if (next.winner && !game.winner) {
      void get().recordHallOfFame();
    }
  },

  decideAnomaly: (choice) => {
    const { game } = get();
    const next = resolveFlightDirectorDecision(game, choice);
    persistAutosave(next);
    broadcastIfLan(next, getActingAgency(next));
    set({ game: next });
    if (next.winner && !game.winner) {
      void get().recordHallOfFame();
    }
  },

  closeMissionControl: () => {
    const { game } = get();
    const next = clearActiveMission(game);
    persistAutosave(next);
    broadcastIfLan(next, getActingAgency(next));
    set({ game: next });
  },

  endSeason: () => {
    const { game } = get();
    const next = advanceSeason(game);
    persistAutosave(next);
    broadcastIfLan(next, getActingAgency(game));
    set({
      game: next,
      undoStack: [],
      lastRdToast: next.hotseatAwaitingHandoff
        ? `Handoff to ${next.agencies[next.activePlayer].name}`
        : `Advanced to ${next.season.toUpperCase()} ${next.year}.`,
    });
  },

  chooseExecutiveDecision: (optionId) => {
    const { game } = get();
    const ag = getActingAgency(game);
    const { state: next, summary } = resolveExecutiveDecision(game, ag, optionId);
    if (next === game) return;
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({ game: next, lastRdToast: `Directive executed: ${summary}` });
  },

  updateIntelPolicy: (budget, posture) => {
    const { game } = get();
    const ag = getActingAgency(game);
    const next = setIntelPolicy(game, ag, budget, posture);
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({ game: next });
  },

  runCovertOp: (op) => {
    const { game } = get();
    const ag = getActingAgency(game);
    const { state: next, message } = executeCovertOp(game, ag, op);
    if (next === game) {
      set({ lastRdToast: message });
      return;
    }
    persistAutosave(next);
    broadcastIfLan(next, ag);
    set({ game: next, lastRdToast: message });
  },

  saveToServer: async (slotName = 'autosave') => {
    try {
      const { game } = get();
      const res = await fetch('/api/saves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot: slotName, state: game }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  loadFromState: (loaded) => {
    if (!loaded.activePlayer) loaded.activePlayer = loaded.settings.playerAgency;
    if (!loaded.settings.playMode) loaded.settings.playMode = 'solo';
    persistAutosave(loaded);
    set({ started: true, activeTab: 'spaceport', game: loaded, undoStack: [] });
  },

  recordHallOfFame: async () => {
    const { game } = get();
    if (!game.winner) return;
    const winnerAg = game.agencies[game.winner];
    try {
      await fetch('/api/hall-of-fame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agencyName: winnerAg.name,
          directorName: winnerAg.directorName,
          agency: winnerAg.id,
          prestige: winnerAg.prestige,
          year: game.year,
          season: game.season,
          endReason: game.endReason ?? 'Space Race Victory',
        }),
      });
    } catch {
      // ignore network failure
    }
  },
}));
