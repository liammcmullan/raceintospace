import { DOCTRINES } from './catalog.js';
import { rollPercent } from './rng.js';
import type { AgencyId, GameState, HardwareItem } from './types.js';

interface AiObjective {
  missionId: number;
  missionName: string;
  milestoneId: string;
  requiredHwIds: string[];
  manned: boolean;
  basePrestige: number;
}

const AI_LADDER: AiObjective[] = [
  {
    missionId: 1,
    missionName: 'ORBITAL SATELLITE',
    milestoneId: 'orbital_sat',
    requiredHwIds: ['probe_orbital', 'rocket_1stage'],
    manned: false,
    basePrestige: 3,
  },
  {
    missionId: 2,
    missionName: 'MANNED SUBORBITAL',
    milestoneId: 'manned_suborbital',
    requiredHwIds: ['manned_1man', 'rocket_1stage'],
    manned: true,
    basePrestige: 4,
  },
  {
    missionId: 4,
    missionName: 'MANNED ORBITAL',
    milestoneId: 'manned_orbital',
    requiredHwIds: ['manned_1man', 'rocket_1stage'],
    manned: true,
    basePrestige: 5,
  },
  {
    missionId: 7,
    missionName: 'LUNAR FLYBY',
    milestoneId: 'lunar_flyby',
    requiredHwIds: ['probe_interplanetary', 'rocket_2stage'],
    manned: false,
    basePrestige: 6,
  },
  {
    missionId: 15,
    missionName: 'MANNED ORBITAL EVA',
    milestoneId: 'eva',
    requiredHwIds: ['manned_2man', 'rocket_2stage', 'misc_eva'],
    manned: true,
    basePrestige: 8,
  },
  {
    missionId: 20,
    missionName: 'ORBITAL DOCKING',
    milestoneId: 'docking',
    requiredHwIds: ['manned_2man', 'rocket_2stage', 'misc_docking'],
    manned: true,
    basePrestige: 9,
  },
  {
    missionId: 48,
    missionName: 'LUNAR ORBITAL',
    milestoneId: 'lunar_orbit',
    requiredHwIds: ['manned_3man', 'rocket_3stage', 'misc_kicker_a'],
    manned: true,
    basePrestige: 14,
  },
  {
    missionId: 53,
    missionName: 'HISTORICAL LUNAR LANDING',
    milestoneId: 'lunar_landing',
    requiredHwIds: ['manned_3man', 'manned_lm2', 'rocket_3stage', 'misc_kicker_a'],
    manned: true,
    basePrestige: 22,
  },
];

export function getNextAiObjective(state: GameState, aiAgencyId: AgencyId): AiObjective {
  const ai = state.agencies[aiAgencyId];
  const personality = state.settings.aiPersonality;

  // Opportunistic AI prefers unclaimed milestones
  if (personality === 'opportunistic') {
    const unclaimed = AI_LADDER.find(
      (obj) =>
        !ai.completedMissionIds.includes(obj.missionId) &&
        !state.milestones.find((m) => m.id === obj.milestoneId)?.claimedByFirst
    );
    if (unclaimed) return unclaimed;
  }

  return AI_LADDER.find((obj) => !ai.completedMissionIds.includes(obj.missionId)) ?? AI_LADDER[AI_LADDER.length - 1];
}

/**
 * Runs a full strategic turn for the AI superpower:
 * 1. Picks next objective along the Lunar ladder
 * 2. Unlocks & buys required hardware
 * 3. Invests R&D up to its personality's safety threshold
 * 4. Launches the mission once hardware is ready & safe enough, claiming milestones & prestige
 */
export function runRivalAiTurn(
  next: GameState,
  aiAgencyId: AgencyId,
  investRdFn: (s: GameState, ag: AgencyId, hwId: string, teams: number) => { state: GameState; gain: number }
): GameState {
  let state = next;
  const personality = state.settings.aiPersonality;
  const safetyThreshold =
    personality === 'lunar_rush'
      ? 60
      : personality === 'opportunistic'
        ? 68
        : personality === 'methodical'
          ? 80
          : 72;

  const objective = getNextAiObjective(state, aiAgencyId);
  const ai = state.agencies[aiAgencyId];

  // 1. Unlock & stock required hardware
  for (const hwId of objective.requiredHwIds) {
    const hw = ai.hardware.find((h) => h.id === hwId);
    if (!hw) continue;
    if (!hw.unlocked && ai.budget >= hw.initCost) {
      ai.budget -= hw.initCost;
      hw.unlocked = true;
      hw.inventory += 1;
    } else if (hw.unlocked && hw.inventory < 1 && ai.budget >= hw.unitCost) {
      ai.budget -= hw.unitCost;
      hw.inventory += 1;
    }
  }

  // 2. Invest R&D in any unlocked required hardware below safety threshold
  for (const hwId of objective.requiredHwIds) {
    const hw = state.agencies[aiAgencyId].hardware.find((h) => h.id === hwId);
    if (!hw || !hw.unlocked || hw.safety >= Math.min(hw.maxRD, safetyThreshold)) continue;
    const desiredTeams = personality === 'lunar_rush' ? 4 : 3;
    const affordableTeams = Math.floor(state.agencies[aiAgencyId].budget / hw.rdCost);
    const teams = Math.min(desiredTeams, affordableTeams, DOCTRINES[state.agencies[aiAgencyId].doctrine].maxRdTeams);
    if (teams > 0) {
      state = investRdFn(state, aiAgencyId, hwId, teams).state;
    }
  }

  // 3. Check if ready to launch (skip turn 1 so player gets a fair first-turn shot too)
  if (state.turnNumber < 2) return state;

  const agAfterRd = state.agencies[aiAgencyId];
  const reqItems = objective.requiredHwIds
    .map((id) => agAfterRd.hardware.find((h) => h.id === id))
    .filter(Boolean) as HardwareItem[];

  const allStocked = reqItems.length === objective.requiredHwIds.length && reqItems.every((h) => h.unlocked && h.inventory >= 1);
  const avgSafety = reqItems.length > 0 ? reqItems.reduce((s, h) => s + h.safety, 0) / reqItems.length : 0;

  if (!allStocked || avgSafety < safetyThreshold - 6) return state;

  // Consume hardware & roll mission checks
  for (const hw of reqItems) {
    hw.inventory -= 1;
    hw.usedCount += 1;
  }

  let succeeded = true;
  let rng = state.rngState;
  for (const hw of reqItems) {
    const roll = rollPercent(rng);
    rng = roll.nextState;
    if (roll.value > hw.safety) {
      hw.failures += 1;
      succeeded = false;
      break;
    }
  }
  state.rngState = rng;

  let prestigeDelta = 0;
  const milestonesClaimed: string[] = [];

  if (succeeded) {
    prestigeDelta += objective.basePrestige;
    if (!agAfterRd.completedMissionIds.includes(objective.missionId)) {
      agAfterRd.completedMissionIds.push(objective.missionId);
    }
    for (const hw of reqItems) {
      hw.safety = Math.min(hw.maxSafety, hw.safety + 2);
      hw.safetyHistory.push(hw.safety);
    }

    const ms = state.milestones.find((m) => m.id === objective.milestoneId);
    if (ms) {
      if (!ms.claimedByFirst) {
        ms.claimedByFirst = aiAgencyId;
        ms.yearClaimed = state.year;
        ms.seasonClaimed = state.season;
        prestigeDelta += ms.firstPrestige;
        milestonesClaimed.push(`${ms.name} (1st)`);
        if (ms.id === 'lunar_landing' && state.settings.eraScope === 'lunar_1977' && !state.winner) {
          state.winner = aiAgencyId;
          state.endReason = `${agAfterRd.name} beat you to the Moon in ${state.season.toUpperCase()} ${state.year}!`;
        }
      } else if (ms.claimedByFirst !== aiAgencyId && !ms.claimedBySecond) {
        ms.claimedBySecond = aiAgencyId;
        prestigeDelta += ms.secondPrestige;
        milestonesClaimed.push(`${ms.name} (2nd)`);
      }
    }
  } else {
    prestigeDelta -= objective.manned ? 7 : 3;
  }

  agAfterRd.prestige = Math.max(-50, agAfterRd.prestige + prestigeDelta);

  state.history.unshift({
    id: `hist-ai-${state.turnNumber}-${objective.missionId}`,
    year: state.year,
    season: state.season,
    agency: aiAgencyId,
    missionId: objective.missionId,
    missionName: objective.missionName,
    outcome: succeeded ? 'success' : 'catastrophe',
    prestigeDelta,
    milestonesClaimed,
    crewNames: [],
  });

  state.news.unshift({
    id: `news-ai-${state.turnNumber}-${objective.missionId}`,
    year: state.year,
    season: state.season,
    headline: succeeded
      ? milestonesClaimed.length > 0
        ? `${agAfterRd.name} CLAIMS ${milestonesClaimed[0].toUpperCase()}!`
        : `${agAfterRd.name} LAUNCHES ${objective.missionName}`
      : `${agAfterRd.name} SUFFERS LAUNCH FAILURE ON ${objective.missionName}`,
    body: succeeded
      ? `Foreign tracking stations confirmed ${agAfterRd.name} completed ${objective.missionName} (+${prestigeDelta} Prestige).`
      : `Intelligence radar tracked a booster anomaly during ${agAfterRd.name}'s ${objective.missionName} attempt.`,
    tone: succeeded ? (milestonesClaimed.length > 0 ? 'historic' : 'neutral') : 'positive',
  });

  return state;
}
