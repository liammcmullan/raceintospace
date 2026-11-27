import { create } from 'zustand';
import {
  createNewCampaign,
  investRD,
  purchaseHardware,
  buildLaunchPad,
  recruitAstronautGroup,
  trainAstronaut,
  scheduleMission,
  scrubMission,
  beginPadLaunch,
  stepActiveMission,
  resolveFlightDirectorDecision,
  clearActiveMission,
  advanceSeason,
  setIntelPolicy,
  executeCovertOp,
  type CampaignSettings,
  type FlightDirectorChoiceId,
  type GameState,
  type IntelPosture,
  type SkillKey,
  type VehicleStack,
} from '@ris/engine';

export type NavTab = 'spaceport' | 'rd' | 'vab' | 'crew' | 'missions' | 'intel' | 'museum';

interface GameStore {
  started: boolean;
  activeTab: NavTab;
  game: GameState;
  undoStack: GameState[];
  lastRdToast: string | null;
  aboutOpen: boolean;
  saveModalOpen: boolean;

  setActiveTab: (tab: NavTab) => void;
  setAboutOpen: (open: boolean) => void;
  setSaveModalOpen: (open: boolean) => void;
  startCampaign: (settings: Partial<CampaignSettings>) => void;
  returnToTitle: () => void;
  undo: () => void;
  clearToast: () => void;

  // Player actions
  buyHardware: (hwId: string) => void;
  runRD: (hwId: string, teams: number) => void;
  buildPad: (padIndex: 0 | 1 | 2) => void;
  recruitCrew: () => void;
  trainCrew: (astroId: string, focus: SkillKey) => void;
  schedulePadMission: (padIndex: 0 | 1 | 2, missionId: number, vehicle: VehicleStack, crewIds: string[]) => void;
  scrubPadMission: (padIndex: 0 | 1 | 2) => void;
  launchPad: (padIndex: 0 | 1 | 2) => void;
  stepMission: () => void;
  decideAnomaly: (choice: FlightDirectorChoiceId) => void;
  closeMissionControl: () => void;
  endSeason: () => void;
  updateIntelPolicy: (budget: number, posture: IntelPosture) => void;
  runCovertOp: (op: 'tech_theft' | 'sabotage') => void;
  saveToServer: (slotName?: string) => Promise<boolean>;
  loadFromState: (loaded: GameState) => void;
}

const STORAGE_KEY = 'ris-mission-control-autosave-v1';

function loadAutosave(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as GameState;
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

export const useGameStore = create<GameStore>((set, get) => ({
  started: false,
  activeTab: 'spaceport',
  game: loadAutosave() ?? createNewCampaign(),
  undoStack: [],
  lastRdToast: null,
  aboutOpen: false,
  saveModalOpen: false,

  setActiveTab: (tab) => set({ activeTab: tab }),
  setAboutOpen: (open) => set({ aboutOpen: open }),
  setSaveModalOpen: (open) => set({ saveModalOpen: open }),
  clearToast: () => set({ lastRdToast: null }),

  startCampaign: (settings) => {
    const fresh = createNewCampaign(settings);
    persistAutosave(fresh);
    set({ started: true, activeTab: 'spaceport', game: fresh, undoStack: [], lastRdToast: null });
  },

  returnToTitle: () => set({ started: false }),

  undo: () => {
    const { undoStack } = get();
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    persistAutosave(prev);
    set({ game: prev, undoStack: undoStack.slice(0, -1), lastRdToast: 'Action undone.' });
  },

  buyHardware: (hwId) => {
    const { game, undoStack } = get();
    const next = purchaseHardware(game, game.settings.playerAgency, hwId);
    if (next === game) return;
    persistAutosave(next);
    set({ game: next, undoStack: [...undoStack.slice(-15), game] });
  },

  runRD: (hwId, teams) => {
    const { game, undoStack } = get();
    const { state: next, gain } = investRD(game, game.settings.playerAgency, hwId, teams);
    if (next === game) return;
    persistAutosave(next);
    set({
      game: next,
      undoStack: [...undoStack.slice(-15), game],
      lastRdToast: gain > 0 ? `R&D complete: +${gain}% Safety Factor!` : 'R&D reached Max R&D cap.',
    });
  },

  buildPad: (padIndex) => {
    const { game, undoStack } = get();
    const next = buildLaunchPad(game, game.settings.playerAgency, padIndex);
    if (next === game) return;
    persistAutosave(next);
    set({ game: next, undoStack: [...undoStack.slice(-15), game] });
  },

  recruitCrew: () => {
    const { game, undoStack } = get();
    const next = recruitAstronautGroup(game, game.settings.playerAgency);
    if (next === game) return;
    persistAutosave(next);
    set({ game: next, undoStack: [...undoStack.slice(-15), game] });
  },

  trainCrew: (astroId, focus) => {
    const { game, undoStack } = get();
    const next = trainAstronaut(game, game.settings.playerAgency, astroId, focus);
    if (next === game) return;
    persistAutosave(next);
    set({ game: next, undoStack: [...undoStack.slice(-15), game] });
  },

  schedulePadMission: (padIndex, missionId, vehicle, crewIds) => {
    const { game, undoStack } = get();
    const next = scheduleMission(game, game.settings.playerAgency, padIndex, missionId, vehicle, crewIds);
    if (next === game) return;
    persistAutosave(next);
    set({
      game: next,
      undoStack: [...undoStack.slice(-15), game],
      lastRdToast: `Mission scheduled on Pad ${['A', 'B', 'C'][padIndex]}!`,
    });
  },

  scrubPadMission: (padIndex) => {
    const { game, undoStack } = get();
    const next = scrubMission(game, game.settings.playerAgency, padIndex);
    if (next === game) return;
    persistAutosave(next);
    set({ game: next, undoStack: [...undoStack.slice(-15), game] });
  },

  launchPad: (padIndex) => {
    const { game } = get();
    const next = beginPadLaunch(game, game.settings.playerAgency, padIndex);
    if (next === game) return;
    persistAutosave(next);
    set({ game: next, undoStack: [] });
  },

  stepMission: () => {
    const { game } = get();
    const next = stepActiveMission(game);
    persistAutosave(next);
    set({ game: next });
  },

  decideAnomaly: (choice) => {
    const { game } = get();
    const next = resolveFlightDirectorDecision(game, choice);
    persistAutosave(next);
    set({ game: next });
  },

  closeMissionControl: () => {
    const { game } = get();
    const next = clearActiveMission(game);
    persistAutosave(next);
    set({ game: next });
  },

  endSeason: () => {
    const { game } = get();
    const next = advanceSeason(game);
    persistAutosave(next);
    set({ game: next, undoStack: [], lastRdToast: `Advanced to ${next.season.toUpperCase()} ${next.year}.` });
  },

  updateIntelPolicy: (budget, posture) => {
    const { game } = get();
    const next = setIntelPolicy(game, game.settings.playerAgency, budget, posture);
    persistAutosave(next);
    set({ game: next });
  },

  runCovertOp: (op) => {
    const { game } = get();
    const { state: next, message } = executeCovertOp(game, game.settings.playerAgency, op);
    if (next === game) {
      set({ lastRdToast: message });
      return;
    }
    persistAutosave(next);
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
    persistAutosave(loaded);
    set({ started: true, activeTab: 'spaceport', game: loaded, undoStack: [] });
  },
}));
