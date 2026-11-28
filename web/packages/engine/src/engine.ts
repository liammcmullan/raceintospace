import { DOCTRINES, createHardwareCatalog, createInitialMilestones } from './catalog.js';
import { getNextAiObjective, runRivalAiTurn } from './ai.js';
import { nextInt, rollPercent } from './rng.js';
import type {
  ActiveMissionState,
  AgencyId,
  AgencyState,
  Astronaut,
  CampaignSettings,
  ExecutiveDecision,
  FlightDirectorChoiceId,
  FlightDirectorOption,
  FlightCrew,
  GameState,
  HardwareItem,
  IntelPosture,
  MissionDefinition,
  MissionOddsSummary,
  MissionStepOdds,
  SkillKey,
  VehicleStack,
} from './types.js';

import missionsRaw from './data/missions.json' with { type: 'json' };
import rosterRaw from './data/roster.json' with { type: 'json' };
import eventsRaw from './data/events.json' with { type: 'json' };

const EXPANSION_MISSIONS: MissionDefinition[] = [
  {
    id: 70,
    name: 'ORBITAL SPACE STATION',
    abbr: 'SPACE STATION',
    code: 'STN',
    days: 30,
    duration: 4,
    docking: 1,
    eva: 0,
    lm: 0,
    joint: 0,
    lunar: 0,
    minCrew: 2,
    prestigeCategories: [],
  },
  {
    id: 71,
    name: 'REUSABLE SPACEPLANE FLIGHT',
    abbr: 'SHUTTLE STS',
    code: 'STS',
    days: 14,
    duration: 3,
    docking: 0,
    eva: 1,
    lm: 0,
    joint: 0,
    lunar: 0,
    minCrew: 3,
    prestigeCategories: [],
  },
  {
    id: 72,
    name: 'GRAND TOUR DEEP SPACE PROBE',
    abbr: 'GRAND TOUR',
    code: 'VOY',
    days: 0,
    duration: 0,
    docking: 0,
    eva: 0,
    lm: 0,
    joint: 0,
    lunar: 1,
    minCrew: 0,
    prestigeCategories: [],
  },
  {
    id: 73,
    name: 'CREWED MARS LANDING',
    abbr: 'MARS LANDING',
    code: 'MRS',
    days: 30,
    duration: 6,
    docking: 1,
    eva: 1,
    lm: 1,
    joint: 0,
    lunar: 1,
    minCrew: 3,
    prestigeCategories: [],
  },
  {
    id: 74,
    name: 'ORBITAL SPACE TELESCOPE',
    abbr: 'TELESCOPE',
    code: 'HST',
    days: 0,
    duration: 0,
    docking: 0,
    eva: 0,
    lm: 0,
    joint: 0,
    lunar: 0,
    minCrew: 0,
    prestigeCategories: [],
  },
  {
    id: 75,
    name: 'LUNAR ROVER EXPEDITION',
    abbr: 'LUNAR ROVER',
    code: 'LRV',
    days: 14,
    duration: 4,
    docking: 1,
    eva: 1,
    lm: 1,
    joint: 0,
    lunar: 1,
    minCrew: 3,
    prestigeCategories: [],
  },
  {
    id: 76,
    name: 'MARS SAMPLE RETURN PROBE',
    abbr: 'MARS SAMPLE',
    code: 'MSR',
    days: 0,
    duration: 0,
    docking: 0,
    eva: 0,
    lm: 0,
    joint: 0,
    lunar: 1,
    minCrew: 0,
    prestigeCategories: [],
  },
];

export const MISSIONS: MissionDefinition[] = [...(missionsRaw as MissionDefinition[]), ...EXPANSION_MISSIONS];

interface RawRosterGroup {
  group: number;
  entries: Array<{
    id: string;
    name: string;
    sex: number;
    capsule: number;
    lunar: number;
    eva: number;
    docking: number;
    endurance: number;
  }>;
}

const ROSTER = rosterRaw as { usa: RawRosterGroup[]; ussr: RawRosterGroup[] };
const EVENTS = eventsRaw as Array<{ id: number; text: string }>;

function computeCompatValue(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 1000;
  }
  return (hash % 10) + 1;
}

export function evaluateCrewCompatibility(members: Astronaut[]): {
  score: number;
  label: 'High' | 'Nominal' | 'Clash';
  safetyModifier: number;
} {
  if (members.length <= 1) {
    return { score: 90, label: 'High', safetyModifier: 2 };
  }
  let totalDiff = 0;
  let pairs = 0;
  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      const a = members[i].compat ?? 5;
      const b = members[j].compat ?? 5;
      const raw = Math.abs(a - b);
      const circular = Math.min(raw, 10 - raw); // 0..5
      totalDiff += circular;
      pairs++;
    }
  }
  const avgDiff = pairs > 0 ? totalDiff / pairs : 0; // 0 (best) .. 5 (worst)
  const score = Math.round(Math.max(30, Math.min(100, 100 - avgDiff * 14)));
  if (score >= 76) return { score, label: 'High', safetyModifier: 3 };
  if (score >= 54) return { score, label: 'Nominal', safetyModifier: 0 };
  return { score, label: 'Clash', safetyModifier: -4 };
}

function buildInitialAstronauts(agency: AgencyId): Astronaut[] {
  const firstGroup = ROSTER[agency]?.[0]?.entries ?? [];
  return firstGroup.slice(0, 7).map((entry) => ({
    id: entry.id,
    name: entry.name,
    group: 1,
    status: 'active',
    trainingSeasonsLeft: 0,
    trainingFocus: null,
    inBasicTraining: false,
    compat: computeCompatValue(entry.name),
    programId: null,
    crewId: null,
    morale: 82,
    missionsFlown: 0,
    skills: {
      capsule: entry.capsule,
      lunar: entry.lunar,
      eva: entry.eva,
      docking: entry.docking,
      endurance: entry.endurance,
    },
    perks: [],
  }));
}

function createAgencyState(
  id: AgencyId,
  name: string,
  directorName: string,
  doctrine: CampaignSettings['doctrine'],
  eraScope: CampaignSettings['eraScope']
): AgencyState {
  const hardware = createHardwareCatalog(id, doctrine, eraScope);
  // Give each superpower their starter satellite & 1-stage rocket program unlocked with 1 unit ready
  const starterProbe = hardware.find((h) => h.id === 'probe_orbital');
  const starterRocket = hardware.find((h) => h.id === 'rocket_1stage');
  if (starterProbe) {
    starterProbe.unlocked = true;
    starterProbe.inventory = 1;
  }
  if (starterRocket) {
    starterRocket.unlocked = true;
    starterRocket.inventory = 1;
  }

  return {
    id,
    name,
    directorName,
    doctrine,
    budget: 60,
    prestige: 0,
    prestigeHistory: [0],
    hardware,
    astronauts: buildInitialAstronauts(id),
    flightCrews: [],
    nextRecruitGroup: 2,
    pads: [
      { index: 0, name: 'Pad A', built: true, buildCost: 0, damaged: false, scheduledMission: null },
      { index: 1, name: 'Pad B', built: false, buildCost: 20, damaged: false, scheduledMission: null },
      { index: 2, name: 'Pad C', built: false, buildCost: 25, damaged: false, scheduledMission: null },
    ],
    intelBudget: 2,
    intelPosture: 'recon',
    covertUsedThisSeason: false,
    completedMissionIds: [],
  };
}

export function createNewCampaign(partial?: Partial<CampaignSettings>): GameState {
  const playerAgency: AgencyId = partial?.playerAgency ?? 'usa';
  const playMode = partial?.playMode ?? 'solo';
  const settings: CampaignSettings = {
    playMode,
    playerAgency,
    agencyName: partial?.agencyName ?? (playerAgency === 'usa' ? 'NASA' : 'OKB-1'),
    directorName: partial?.directorName ?? (playerAgency === 'usa' ? 'Flight Director' : 'Chief Designer'),
    doctrine: partial?.doctrine ?? 'balanced',
    flightDirectorMode: partial?.flightDirectorMode ?? 'interactive',
    eraScope: partial?.eraScope ?? 'lunar_1977',
    aiPersonality: partial?.aiPersonality ?? 'historical',
    seed: partial?.seed ?? 19570401,
  };

  const usa = createAgencyState(
    'usa',
    playerAgency === 'usa' ? settings.agencyName : 'NASA',
    playerAgency === 'usa' ? settings.directorName : 'James Webb',
    playerAgency === 'usa' ? settings.doctrine : 'balanced',
    settings.eraScope
  );
  const ussr = createAgencyState(
    'ussr',
    playerAgency === 'ussr' ? settings.agencyName : 'OKB-1',
    playerAgency === 'ussr' ? settings.directorName : 'Sergei Korolev',
    playerAgency === 'ussr' ? settings.doctrine : 'balanced',
    settings.eraScope
  );

  return {
    version: '1.0.0',
    settings,
    activePlayer: playMode === 'hotseat' ? 'usa' : playerAgency,
    hotseatAwaitingHandoff: false,
    rngState: settings.seed,
    year: 1957,
    season: 'spring',
    turnNumber: 1,
    agencies: { usa, ussr },
    milestones: createInitialMilestones(settings.eraScope),
    activeMission: null,
    pendingDecision: null,
    history: [],
    news: [
      {
        id: 'news-1957-spring',
        year: 1957,
        season: 'spring',
        headline: 'INTERNATIONAL GEOPHYSICAL YEAR BEGINS',
        body: 'Both Washington and Moscow announce ambitious orbital satellite programs. Congress and the Politburo approve initial 60 MB launch budgets.',
        tone: 'historic',
      },
    ],
    intelReports: [
      {
        id: 'intel-init-1957',
        year: 1957,
        season: 'spring',
        source: playerAgency === 'usa' ? 'CIA' : 'KGB',
        category: 'recon',
        headline: 'INITIAL FOREIGN SPACE PROGRAM ASSESSMENT',
        details:
          'Rival superpower has begun orbital satellite assembly and single-stage rocket testing. Allocate Recon budget to track their safety curves and upcoming launch windows.',
      },
    ],
    winner: null,
    endReason: null,
  };
}

function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

export function purchaseHardware(state: GameState, agencyId: AgencyId, hwId: string): GameState {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const hw = agency.hardware.find((h) => h.id === hwId);
  if (!hw) return state;

  if (!hw.unlocked) {
    if (agency.budget < hw.initCost) return state;
    agency.budget -= hw.initCost;
    hw.unlocked = true;
    hw.inventory += 1;
    return next;
  }

  if (agency.budget < hw.unitCost) return state;
  agency.budget -= hw.unitCost;
  hw.inventory += 1;
  return next;
}

export function investRD(
  state: GameState,
  agencyId: AgencyId,
  hwId: string,
  teams: number
): { state: GameState; gain: number } {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const hw = agency.hardware.find((h) => h.id === hwId);
  const doc = DOCTRINES[agency.doctrine];

  if (!hw || !hw.unlocked || teams <= 0) return { state, gain: 0 };
  const allowedTeams = Math.min(teams, doc.maxRdTeams - hw.rdTeamsThisSeason);
  if (allowedTeams <= 0) return { state, gain: 0 };

  const totalCost = allowedTeams * hw.rdCost;
  if (agency.budget < totalCost) return { state, gain: 0 };

  agency.budget -= totalCost;
  hw.rdTeamsThisSeason += allowedTeams;

  let rng = next.rngState;
  let totalGain = 0;
  const maxPerDie = Math.max(2, 5 + doc.rdMaxRollMod);
  for (let i = 0; i < allowedTeams; i++) {
    const roll = nextInt(rng, 1, maxPerDie);
    rng = roll.nextState;
    totalGain += roll.value;
  }

  const prevSafety = hw.safety;
  hw.safety = Math.min(hw.maxRD, hw.safety + totalGain);
  hw.safetyHistory.push(hw.safety);
  next.rngState = rng;

  return { state: next, gain: hw.safety - prevSafety };
}

export function buildLaunchPad(state: GameState, agencyId: AgencyId, padIndex: 0 | 1 | 2): GameState {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const pad = agency.pads[padIndex];
  if (!pad || pad.built || agency.budget < pad.buildCost) return state;
  agency.budget -= pad.buildCost;
  pad.built = true;
  return next;
}

export function recruitAstronautGroup(state: GameState, agencyId: AgencyId): GameState {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const recruitCost = 5;
  if (agency.budget < recruitCost) return state;

  const groupData = ROSTER[agencyId]?.[agency.nextRecruitGroup - 1];
  if (!groupData) return state;

  agency.budget -= recruitCost;
  const recruits: Astronaut[] = groupData.entries.slice(0, 7).map((entry) => ({
    id: entry.id,
    name: entry.name,
    group: agency.nextRecruitGroup,
    status: 'training',
    trainingSeasonsLeft: 3, // Classic BARIS 3-Season Basic Training
    trainingFocus: null,
    inBasicTraining: true,
    compat: computeCompatValue(entry.name),
    programId: null,
    crewId: null,
    morale: 80,
    missionsFlown: 0,
    skills: {
      capsule: entry.capsule,
      lunar: entry.lunar,
      eva: entry.eva,
      docking: entry.docking,
      endurance: entry.endurance,
    },
    perks: [],
  }));
  agency.astronauts.push(...recruits);
  agency.nextRecruitGroup += 1;
  return next;
}

export function createFlightCrew(
  state: GameState,
  agencyId: AgencyId,
  programId: string,
  memberIds: string[]
): GameState {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const hw = agency.hardware.find((h) => h.id === programId && h.category === 'manned' && h.unlocked);
  if (!hw || !hw.crewCapacity || memberIds.length !== hw.crewCapacity) return state;

  const members = memberIds
    .map((id) => agency.astronauts.find((a) => a.id === id))
    .filter(Boolean) as Astronaut[];
  if (members.length !== hw.crewCapacity) return state;
  if (members.some((m) => m.status !== 'active' || m.crewId !== null)) return state;

  const compat = evaluateCrewCompatibility(members);
  const existingForProg = (agency.flightCrews ?? []).filter((c) => c.programId === programId).length;
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'][existingForProg] ?? String(existingForProg + 1);
  const crew: FlightCrew = {
    id: `crew-${programId}-${Date.now()}-${existingForProg}`,
    name: `${hw.name} Crew ${roman}`,
    programId,
    memberIds: [...memberIds],
    compatibilityScore: compat.score,
    compatibilityLabel: compat.label,
    safetyModifier: compat.safetyModifier,
  };

  for (const m of members) {
    m.programId = programId;
    m.crewId = crew.id;
  }
  if (!agency.flightCrews) agency.flightCrews = [];
  agency.flightCrews.push(crew);
  return next;
}

export function disbandFlightCrew(state: GameState, agencyId: AgencyId, crewId: string): GameState {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const idx = (agency.flightCrews ?? []).findIndex((c) => c.id === crewId);
  if (idx === -1) return state;
  const crew = agency.flightCrews[idx];
  for (const mId of crew.memberIds) {
    const astro = agency.astronauts.find((a) => a.id === mId);
    if (astro) {
      astro.crewId = null;
      astro.programId = null;
    }
  }
  agency.flightCrews.splice(idx, 1);
  return next;
}

export function trainAstronaut(
  state: GameState,
  agencyId: AgencyId,
  astroId: string,
  focus: SkillKey
): GameState {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const astro = agency.astronauts.find((a) => a.id === astroId);
  if (!astro || astro.status !== 'active' || agency.budget < 3) return state;
  agency.budget -= 3;
  astro.status = 'training';
  astro.trainingSeasonsLeft = 1;
  astro.trainingFocus = focus;
  return next;
}

export function getMissionById(missionId: number): MissionDefinition | undefined {
  return MISSIONS.find((m) => m.id === missionId);
}

export function calculateMissionOdds(
  agency: AgencyState,
  missionId: number,
  vehicle: VehicleStack,
  crewIds: string[]
): MissionOddsSummary {
  const mission = getMissionById(missionId);
  const warnings: string[] = [];
  if (!mission) {
    return {
      steps: [],
      fullSuccessChance: 0,
      payloadWeight: 0,
      rocketCapacity: 0,
      weightValid: false,
      warnings: ['Unknown mission profile'],
    };
  }

  const byId = (id?: string): HardwareItem | undefined =>
    id ? agency.hardware.find((h) => h.id === id) : undefined;

  const rocket = byId(vehicle.rocketId);
  const booster = byId(vehicle.boosterId);
  const probe = byId(vehicle.probeId);
  const capsule = byId(vehicle.capsuleId);
  const lm = byId(vehicle.lmId);
  const kicker = byId(vehicle.kickerId);
  const evaSuit = byId(vehicle.evaSuitId);
  const docking = byId(vehicle.dockingId);

  const payloadParts = [probe, capsule, lm, kicker, evaSuit, docking].filter(Boolean) as HardwareItem[];
  const payloadWeight = payloadParts.reduce((sum, p) => sum + p.unitWeight, 0);
  const rocketCapacity = (rocket?.maxPayload ?? 0) + (booster?.maxPayload ?? 0);
  const weightValid = rocket !== undefined && rocketCapacity >= payloadWeight;

  if (!rocket) warnings.push('Select a launch rocket.');
  if (rocket && !weightValid) {
    warnings.push(`Payload (${payloadWeight} kg) exceeds rocket thrust (${rocketCapacity} kg).`);
  }
  if (mission.minCrew > 0 && !capsule) warnings.push('Manned mission requires a spacecraft capsule.');
  if (mission.minCrew > 0 && crewIds.length < mission.minCrew) {
    warnings.push(`Requires at least ${mission.minCrew} assigned crew.`);
  }
  if (mission.eva > 0 && !evaSuit) warnings.push('EVA mission requires pressurized EVA suits.');
  if (mission.docking > 0 && !docking) warnings.push('Docking mission requires a Docking System.');
  if (mission.lm > 0 && !lm) warnings.push('Lunar landing mission requires a Lunar Module.');

  const crewMembers = crewIds
    .map((id) => agency.astronauts.find((a) => a.id === id))
    .filter(Boolean) as Astronaut[];

  // Crew Compatibility & Program Assignment Modifier
  let compatBonus = 0;
  let uncertifiedPenalty = 0;
  if (mission.minCrew > 0 && crewMembers.length > 0) {
    const compat = evaluateCrewCompatibility(crewMembers);
    compatBonus = compat.safetyModifier;
    if (compat.label === 'Clash') {
      warnings.push(`Crew Compatibility Clash (${compat.score}%): ${compat.safetyModifier}% teamwork penalty.`);
    }
    const matchingCrew = (agency.flightCrews ?? []).find(
      (c) =>
        c.programId === vehicle.capsuleId &&
        c.memberIds.length === crewMembers.length &&
        c.memberIds.every((id) => crewIds.includes(id))
    );
    if (vehicle.capsuleId && !matchingCrew) {
      uncertifiedPenalty = 3;
      warnings.push('Ad-Hoc Crew (-3%): Assign a dedicated Flight Crew to this capsule in Astronaut Complex.');
    }
  }

  const avgSkill = (skill: SkillKey): number => {
    if (crewMembers.length === 0) return 0;
    const sum = crewMembers.reduce((acc, a) => acc + a.skills[skill], 0);
    let bonus = Math.round((sum / crewMembers.length) * 2) + compatBonus;
    if ((skill === 'eva' || skill === 'docking') && crewMembers.some((a) => a.perks.includes('Orbital Ace'))) {
      bonus += 4;
    }
    if (skill === 'lunar' && crewMembers.some((a) => a.perks.includes('Moonwalker'))) {
      bonus += 5;
    }
    return bonus;
  };

  // Milestone penalty if skipping Orbital Satellite before manned flight
  const hasOrbital = agency.completedMissionIds.length > 0;
  const milestonePenalty = (mission.minCrew > 0 && !hasOrbital ? 8 : 0) + uncertifiedPenalty;
  if (milestonePenalty > 0) {
    warnings.push(`Milestone Penalty (-${milestonePenalty}%): Fly an unmanned satellite first.`);
  }

  const steps: MissionStepOdds[] = [];
  const addStep = (label: string, hw: HardwareItem | undefined, skill?: SkillKey, extraPenalty = 0) => {
    if (!hw) return;
    const crewBonus = skill ? avgSkill(skill) : 0;
    const penalties = milestonePenalty + extraPenalty;
    const effectiveSafety = Math.max(5, Math.min(99, hw.safety + crewBonus - penalties));
    steps.push({
      index: steps.length,
      label,
      hardwareId: hw.id,
      hardwareName: hw.name,
      baseSafety: hw.safety,
      penalties,
      crewBonus,
      effectiveSafety,
      skillTested: skill,
    });
  };

  addStep('Liftoff & Ascent', rocket, undefined, 0);
  if (booster) addStep('Booster Separation', booster, undefined, 0);
  if (probe) addStep('Orbital Insertion & Telemetry', probe, undefined, 0);
  if (capsule) addStep('Orbital Operations', capsule, 'capsule', 0);
  if (kicker) addStep('Trans-Lunar Injection Burn', kicker, 'capsule', 0);
  if (mission.docking > 0 && docking) addStep('Orbital Rendezvous & Docking', docking, 'docking', 0);
  if (mission.eva > 0 && evaSuit) addStep('Extravehicular Spacewalk', evaSuit, 'eva', 0);
  if (mission.lunar > 0 && capsule) addStep('Lunar Orbit Insertion', capsule, 'capsule', 2);
  if (mission.lm > 0 && lm) {
    addStep('Powered Lunar Descent & Touchdown', lm, 'lunar', 3);
    addStep('Lunar Surface Ascent', lm, 'lunar', 2);
  }
  if (capsule) addStep('Atmospheric Re-Entry & Splashdown', capsule, 'endurance', 0);

  const fullSuccessChance =
    steps.length === 0
      ? 0
      : Math.round(steps.reduce((prod, s) => prod * (s.effectiveSafety / 100), 1) * 100);

  return {
    steps,
    fullSuccessChance,
    payloadWeight,
    rocketCapacity,
    weightValid,
    warnings,
  };
}

export function scheduleMission(
  state: GameState,
  agencyId: AgencyId,
  padIndex: 0 | 1 | 2,
  missionId: number,
  vehicle: VehicleStack,
  crewIds: string[]
): GameState {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const pad = agency.pads[padIndex];
  const mission = getMissionById(missionId);
  if (!pad || !pad.built || pad.scheduledMission || !mission) return state;

  const odds = calculateMissionOdds(agency, missionId, vehicle, crewIds);
  if (!odds.weightValid || (mission.minCrew > 0 && crewIds.length < mission.minCrew)) return state;

  // Verify inventory for each selected hardware item
  const hwIds = Object.values(vehicle).filter(Boolean) as string[];
  for (const id of hwIds) {
    const hw = agency.hardware.find((h) => h.id === id);
    if (!hw || hw.inventory - hw.allocated < 1) return state;
  }
  for (const id of hwIds) {
    const hw = agency.hardware.find((h) => h.id === id)!;
    hw.allocated += 1;
  }

  for (const astroId of crewIds) {
    const astro = agency.astronauts.find((a) => a.id === astroId);
    if (astro) astro.status = 'assigned';
  }

  pad.scheduledMission = {
    id: `mis-${next.year}-${next.season}-p${padIndex}`,
    missionId,
    missionName: mission.name,
    padIndex,
    vehicle,
    crewIds,
    rushed: false,
  };

  return next;
}

export function scrubMission(state: GameState, agencyId: AgencyId, padIndex: 0 | 1 | 2): GameState {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const pad = agency.pads[padIndex];
  if (!pad || !pad.scheduledMission) return state;

  const hwIds = Object.values(pad.scheduledMission.vehicle).filter(Boolean) as string[];
  for (const id of hwIds) {
    const hw = agency.hardware.find((h) => h.id === id);
    if (hw && hw.allocated > 0) hw.allocated -= 1;
  }
  for (const astroId of pad.scheduledMission.crewIds) {
    const astro = agency.astronauts.find((a) => a.id === astroId);
    if (astro && astro.status === 'assigned') astro.status = 'active';
  }

  pad.scheduledMission = null;
  return next;
}

export function beginPadLaunch(state: GameState, agencyId: AgencyId, padIndex: 0 | 1 | 2): GameState {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const pad = agency.pads[padIndex];
  if (!pad?.scheduledMission) return state;

  const sched = pad.scheduledMission;
  const odds = calculateMissionOdds(agency, sched.missionId, sched.vehicle, sched.crewIds);

  // Consume allocated hardware upon launch
  const hwIds = Object.values(sched.vehicle).filter(Boolean) as string[];
  for (const id of hwIds) {
    const hw = agency.hardware.find((h) => h.id === id);
    if (hw) {
      hw.inventory = Math.max(0, hw.inventory - 1);
      hw.allocated = Math.max(0, hw.allocated - 1);
      hw.usedCount += 1;
    }
  }
  pad.scheduledMission = null;

  next.activeMission = {
    agency: agencyId,
    padIndex,
    missionId: sched.missionId,
    missionName: sched.missionName,
    vehicle: sched.vehicle,
    crewIds: sched.crewIds,
    steps: odds.steps,
    currentStepIndex: 0,
    results: [],
    status: 'in_flight',
    pendingAnomaly: null,
    prestigeEarned: 0,
    milestonesClaimed: [],
    crewLost: [],
  };
  return next;
}

function finalizeMission(next: GameState, outcome: 'success' | 'partial' | 'aborted' | 'catastrophe'): void {
  const active = next.activeMission;
  if (!active) return;

  const agency = next.agencies[active.agency];
  const mission = getMissionById(active.missionId);
  const doc = DOCTRINES[agency.doctrine];

  let prestigeDelta = 0;
  const milestonesClaimed: string[] = [];

  if (outcome === 'success' || outcome === 'partial') {
    const basePrestige = mission ? Math.max(2, Math.round(mission.id / 6) + (mission.lunar > 0 ? 10 : 2)) : 3;
    prestigeDelta += outcome === 'success' ? basePrestige : Math.ceil(basePrestige / 2);

    if (outcome === 'success' && mission) {
      if (!agency.completedMissionIds.includes(mission.id)) {
        agency.completedMissionIds.push(mission.id);
      }

      // Award flight experience safety boost (+2% up to maxSafety)
      const hwIds = Object.values(active.vehicle).filter(Boolean) as string[];
      for (const id of hwIds) {
        const hw = agency.hardware.find((h) => h.id === id);
        if (hw) {
          hw.safety = Math.min(hw.maxSafety, hw.safety + 2);
          hw.safetyHistory.push(hw.safety);
        }
      }

      // Check key milestones
      const checkMilestone = (id: string, condition: boolean) => {
        if (!condition) return;
        const m = next.milestones.find((ms) => ms.id === id);
        if (!m) return;
        if (!m.claimedByFirst) {
          m.claimedByFirst = active.agency;
          m.yearClaimed = next.year;
          m.seasonClaimed = next.season;
          prestigeDelta += m.firstPrestige + doc.firstPrestigeBonus;
          milestonesClaimed.push(`${m.name} (1st)`);
          if (id === 'lunar_landing' && next.settings.eraScope === 'lunar_1977') {
            next.winner = active.agency;
            next.endReason = `${agency.name} achieved the First Crewed Lunar Landing in ${next.season.toUpperCase()} ${next.year}!`;
          }
        } else if (m.claimedByFirst !== active.agency && !m.claimedBySecond) {
          m.claimedBySecond = active.agency;
          prestigeDelta += m.secondPrestige;
          milestonesClaimed.push(`${m.name} (2nd)`);
        }
      };

      checkMilestone('orbital_sat', mission.id === 1);
      checkMilestone('lunar_flyby', mission.id === 7 || mission.id === 8);
      checkMilestone('manned_suborbital', mission.id === 2);
      checkMilestone('manned_orbital', mission.minCrew > 0 && mission.id >= 4);
      checkMilestone('eva', mission.eva > 0);
      checkMilestone('docking', mission.docking > 0);
      checkMilestone('lunar_orbit', mission.lunar > 0 && mission.minCrew > 0 && mission.id < 70);
      checkMilestone('lunar_landing', mission.lm > 0 && mission.lunar > 0 && mission.minCrew > 0 && mission.id < 70);
      checkMilestone('space_station', mission.id === 70);
      checkMilestone('reusable_shuttle', mission.id === 71);
      checkMilestone('deep_space_probe', mission.id === 72);
      checkMilestone('mars_landing', mission.id === 73);
      if (mission.id === 73 && !next.winner) {
        next.winner = active.agency;
        next.endReason = `${agency.name} achieved the First Crewed Mars Landing in ${next.season.toUpperCase()} ${next.year}!`;
      }
    }
  } else if (outcome === 'catastrophe') {
    prestigeDelta -= active.crewIds.length > 0 ? 10 : 4;
  }

  // Update crew statuses & award Veteran Perks
  const crewNames: string[] = [];
  let heroPrestigeBonus = 0;
  for (const astroId of active.crewIds) {
    const astro = agency.astronauts.find((a) => a.id === astroId);
    if (!astro) continue;
    crewNames.push(astro.name);
    if (outcome === 'catastrophe') {
      astro.status = 'deceased';
      active.crewLost.push(astro.name);
    } else {
      astro.status = 'active';
      astro.missionsFlown += 1;
      astro.morale = Math.min(100, astro.morale + (outcome === 'success' ? 8 : 2));
      if (astro.perks.includes('National Hero') && outcome === 'success') {
        heroPrestigeBonus += 2;
      }
      if (!astro.perks.includes('Steely-Eyed Missile Man')) {
        astro.perks.push('Steely-Eyed Missile Man');
      }
      if (outcome === 'success' && mission) {
        if ((mission.eva > 0 || mission.docking > 0) && !astro.perks.includes('Orbital Ace')) {
          astro.perks.push('Orbital Ace');
        }
        if (milestonesClaimed.length > 0 && !astro.perks.includes('National Hero')) {
          astro.perks.push('National Hero');
        }
        if (mission.lm > 0 && mission.lunar > 0 && !astro.perks.includes('Moonwalker')) {
          astro.perks.push('Moonwalker');
        }
      }
    }
  }

  prestigeDelta += heroPrestigeBonus;
  agency.prestige = Math.max(-50, agency.prestige + prestigeDelta);
  active.prestigeEarned = prestigeDelta;
  active.milestonesClaimed = milestonesClaimed;
  active.status = outcome === 'success' || outcome === 'partial' ? 'completed' : 'failed';

  next.history.unshift({
    id: `hist-${next.turnNumber}-${active.missionId}-${next.history.length}`,
    year: next.year,
    season: next.season,
    agency: active.agency,
    missionId: active.missionId,
    missionName: active.missionName,
    outcome,
    prestigeDelta,
    milestonesClaimed,
    crewNames,
  });

  if (milestonesClaimed.length > 0 || outcome === 'catastrophe') {
    next.news.unshift({
      id: `news-mis-${next.turnNumber}-${next.news.length}`,
      year: next.year,
      season: next.season,
      headline:
        outcome === 'catastrophe'
          ? `TRAGEDY ON ${active.missionName.toUpperCase()}`
          : `${agency.name} CLAIMS ${milestonesClaimed[0].toUpperCase()}!`,
      body:
        outcome === 'catastrophe'
          ? `${agency.name} suffered a catastrophic failure during ${active.missionName}. Inquiry underway.`
          : `${agency.name} successfully completed ${active.missionName}, earning +${prestigeDelta} Prestige.`,
      tone: outcome === 'catastrophe' ? 'negative' : 'historic',
    });
  }
}

export function stepActiveMission(state: GameState): GameState {
  const next = cloneState(state);
  const active = next.activeMission;
  if (!active || active.status !== 'in_flight') return state;

  const step = active.steps[active.currentStepIndex];
  if (!step) {
    finalizeMission(next, 'success');
    return next;
  }

  const rollRes = rollPercent(next.rngState);
  next.rngState = rollRes.nextState;
  const roll = rollRes.value;

  if (roll <= step.effectiveSafety) {
    active.results.push({
      stepIndex: step.index,
      label: step.label,
      hardwareName: step.hardwareName,
      targetSafety: step.effectiveSafety,
      roll,
      outcome: 'success',
      note: 'Telemetry nominal. All systems green.',
    });
    active.currentStepIndex += 1;
    if (active.currentStepIndex >= active.steps.length) {
      finalizeMission(next, 'success');
    }
    return next;
  }

  // Step failed! Record hardware failure counter
  const agency = next.agencies[active.agency];
  const hw = agency.hardware.find((h) => h.id === step.hardwareId);
  if (hw) hw.failures += 1;

  // Classic Purist mode resolves immediately without Flight Director modal
  if (next.settings.flightDirectorMode === 'classic' || roll > step.effectiveSafety + 30) {
    active.results.push({
      stepIndex: step.index,
      label: step.label,
      hardwareName: step.hardwareName,
      targetSafety: step.effectiveSafety,
      roll,
      outcome: 'catastrophe',
      note: `Critical ${step.hardwareName} failure (rolled ${roll} vs ${step.effectiveSafety}%).`,
    });
    finalizeMission(next, 'catastrophe');
    return next;
  }

  // Interactive Flight Director Anomaly Triage!
  const hasVeteran = active.crewIds.some((id) =>
    agency.astronauts.find((a) => a.id === id)?.perks.includes('Steely-Eyed Missile Man')
  );
  const overrideChance = Math.min(90, Math.max(35, 45 + step.crewBonus * 4 + (hasVeteran ? 6 : 0)));
  const abortChance = Math.min(96, agency.doctrine === 'safety_first' ? 94 : 84);
  const options: FlightDirectorOption[] = [
    {
      id: 'manual_override',
      label: 'Manual Override',
      description: 'Hand control to flight crew / ground guidance to recover the step.',
      successChance: overrideChance,
      riskLabel: 'Moderate',
    },
    {
      id: 'push_through',
      label: 'Push Through on Backup',
      description: 'Engage redundant circuits to keep full mission objectives alive.',
      successChance: Math.max(25, step.effectiveSafety - 20),
      riskLabel: 'High',
    },
    {
      id: 'downgrade',
      label: 'Downgrade Mission',
      description: 'Skip remaining high-risk objectives and bring the craft home safely.',
      successChance: 82,
      riskLabel: 'Low',
    },
    {
      id: 'abort',
      label: 'Emergency Abort',
      description: 'Trigger escape / immediate return to maximize crew survival.',
      successChance: abortChance,
      riskLabel: 'Low',
    },
  ];

  active.status = 'awaiting_decision';
  active.pendingAnomaly = {
    step,
    roll,
    headline: `ANOMALY: ${step.hardwareName.toUpperCase()} — ${step.label.toUpperCase()}`,
    options,
  };
  return next;
}

export function resolveFlightDirectorDecision(
  state: GameState,
  choice: FlightDirectorChoiceId
): GameState {
  const next = cloneState(state);
  const active = next.activeMission;
  if (!active || active.status !== 'awaiting_decision' || !active.pendingAnomaly) return state;

  const { step, options } = active.pendingAnomaly;
  const chosen = options.find((o) => o.id === choice);
  if (!chosen) return state;

  const rollRes = rollPercent(next.rngState);
  next.rngState = rollRes.nextState;
  const passed = rollRes.value <= chosen.successChance;

  active.pendingAnomaly = null;

  if (choice === 'manual_override' || choice === 'push_through') {
    if (passed) {
      active.results.push({
        stepIndex: step.index,
        label: step.label,
        hardwareName: step.hardwareName,
        targetSafety: chosen.successChance,
        roll: rollRes.value,
        outcome: 'recovered',
        note: `Flight Director call (${chosen.label}) succeeded! Mission continues.`,
      });
      active.currentStepIndex += 1;
      active.status = 'in_flight';
      if (active.currentStepIndex >= active.steps.length) {
        finalizeMission(next, 'success');
      }
      return next;
    }
    active.results.push({
      stepIndex: step.index,
      label: step.label,
      hardwareName: step.hardwareName,
      targetSafety: chosen.successChance,
      roll: rollRes.value,
      outcome: 'catastrophe',
      note: `${chosen.label} failed (${rollRes.value} vs ${chosen.successChance}%). Loss of vehicle.`,
    });
    finalizeMission(next, 'catastrophe');
    return next;
  }

  if (choice === 'downgrade') {
    active.results.push({
      stepIndex: step.index,
      label: step.label,
      hardwareName: step.hardwareName,
      targetSafety: chosen.successChance,
      roll: rollRes.value,
      outcome: passed ? 'downgraded' : 'catastrophe',
      note: passed
        ? 'Mission downgraded mid-flight. Partial telemetry salvaged.'
        : 'Downgrade burn failed catastrophically.',
    });
    finalizeMission(next, passed ? 'partial' : 'catastrophe');
    return next;
  }

  // Emergency abort
  active.results.push({
    stepIndex: step.index,
    label: step.label,
    hardwareName: step.hardwareName,
    targetSafety: chosen.successChance,
    roll: rollRes.value,
    outcome: passed ? 'aborted' : 'catastrophe',
    note: passed ? 'Emergency abort nominal — crew recovered safely.' : 'Abort sequence failed.',
  });
  finalizeMission(next, passed ? 'aborted' : 'catastrophe');
  return next;
}

export function clearActiveMission(state: GameState): GameState {
  if (!state.activeMission) return state;
  const next = cloneState(state);
  next.activeMission = null;
  return next;
}

export function setIntelPolicy(
  state: GameState,
  agencyId: AgencyId,
  budget: number,
  posture: IntelPosture
): GameState {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  agency.intelBudget = Math.max(0, Math.min(10, Math.round(budget)));
  agency.intelPosture = posture;
  return next;
}

export function executeCovertOp(
  state: GameState,
  agencyId: AgencyId,
  op: 'tech_theft' | 'sabotage'
): { state: GameState; message: string; success: boolean } {
  const next = cloneState(state);
  const agency = next.agencies[agencyId];
  const rivalId: AgencyId = agencyId === 'usa' ? 'ussr' : 'usa';
  const rival = next.agencies[rivalId];
  const cost = op === 'tech_theft' ? 6 : 8;

  if (agency.covertUsedThisSeason || agency.budget < cost) {
    return { state, message: 'Insufficient funds or covert op already attempted this season.', success: false };
  }

  agency.budget -= cost;
  agency.covertUsedThisSeason = true;

  const baseChance = op === 'tech_theft' ? 58 : 48;
  const postureBonus = agency.intelPosture === 'covert' ? 12 : 0;
  const budgetBonus = Math.min(15, agency.intelBudget * 2);
  const chance = Math.min(88, baseChance + postureBonus + budgetBonus);

  const roll = rollPercent(next.rngState);
  next.rngState = roll.nextState;
  const success = roll.value <= chance;
  const source: 'CIA' | 'KGB' = agencyId === 'usa' ? 'CIA' : 'KGB';

  let message = '';
  if (success) {
    if (op === 'tech_theft') {
      const targetHw = agency.hardware.find((h) => h.unlocked && h.safety < h.maxRD);
      if (targetHw) {
        const boost = Math.min(targetHw.maxRD - targetHw.safety, 6);
        targetHw.safety += boost;
        targetHw.safetyHistory.push(targetHw.safety);
        message = `${source} acquired rival blueprints! ${targetHw.name} safety increased by +${boost}%.`;
      } else {
        message = `${source} acquired rival telemetry schematics (+2 Prestige).`;
        agency.prestige += 2;
      }
    } else {
      const rivalHw = rival.hardware.find((h) => h.unlocked && h.safety > 25);
      if (rivalHw) {
        rivalHw.safety = Math.max(15, rivalHw.safety - 8);
        message = `${source} covert sabotage degraded rival ${rivalHw.name} reliability by -8%!`;
      } else {
        rival.budget = Math.max(0, rival.budget - 6);
        message = `${source} disrupted rival supply chain (-6 MB to rival).`;
      }
    }
  } else {
    agency.prestige = Math.max(-50, agency.prestige - 4);
    message = `${source} operation compromised! Diplomatic scandal costs -4 Prestige.`;
    next.news.unshift({
      id: `news-scandal-${next.turnNumber}-${next.news.length}`,
      year: next.year,
      season: next.season,
      headline: `ESPIONAGE SCANDAL ROCKS ${agency.name.toUpperCase()}`,
      body: `Foreign counter-intelligence exposed a covert ${source} operation, triggering international backlash (-4 Prestige).`,
      tone: 'negative',
    });
  }

  next.intelReports.unshift({
    id: `intel-op-${next.turnNumber}-${next.intelReports.length}`,
    year: next.year,
    season: next.season,
    source,
    category: 'covert',
    headline: success ? `COVERT OP SUCCESS (${op.replace('_', ' ').toUpperCase()})` : 'COVERT OP COMPROMISED',
    details: message,
  });

  return { state: next, message, success };
}

const DECISION_DECK: Array<Omit<ExecutiveDecision, 'id' | 'year' | 'season'>> = [
  {
    source: 'EXECUTIVE OFFICE',
    headline: 'EMERGENCY SUPPLEMENTAL SPACE GRANT',
    body: 'Leadership offers an immediate +12 MB emergency grant — but demands high-profile publicity that puts your Prestige on the line.',
    options: [
      {
        id: 'accept_grant',
        label: 'Accept Emergency Grant',
        effectSummary: '+12 MB Budget now, -2 Prestige from political strings',
        budgetDelta: 12,
        prestigeDelta: -2,
      },
      {
        id: 'decline_grant',
        label: 'Maintain Engineering Independence',
        effectSummary: '+3 Prestige for principled leadership',
        prestigeDelta: 3,
      },
    ],
  },
  {
    source: 'AEROSPACE CONTRACTORS',
    headline: 'CUT-RATE PROPULSION COMPONENTS OFFERED',
    body: 'A major subcontractor offers surplus valves and avionics at a steep discount, freeing +10 MB — though QA engineers warn of minor reliability slippage.',
    options: [
      {
        id: 'use_surplus',
        label: 'Use Discounted Components',
        effectSummary: '+10 MB Budget, -3% Safety on active programs',
        budgetDelta: 10,
        safetyDeltaAll: -3,
      },
      {
        id: 'strict_qa',
        label: 'Enforce Strict Aerospace QA',
        effectSummary: '-4 MB Budget, +3% Safety on all unlocked hardware',
        budgetDelta: -4,
        safetyDeltaAll: 3,
      },
    ],
  },
  {
    source: 'CHIEF SCIENTIST',
    headline: 'DEFECTING ROCKET ENGINEER SEEKS ASYLUM',
    body: 'A veteran propulsion specialist has offered classified wind-tunnel data in exchange for relocation funding.',
    options: [
      {
        id: 'fund_defector',
        label: 'Fund Relocation & Integrate Data',
        effectSummary: '-6 MB Budget, +4% Safety on all unlocked hardware',
        budgetDelta: -6,
        safetyDeltaAll: 4,
      },
      {
        id: 'pass_defector',
        label: 'Decline — Avoid Diplomatic Incident',
        effectSummary: '+2 Prestige, keep treasury intact',
        prestigeDelta: 2,
      },
    ],
  },
  {
    source: 'SAFETY REVIEW BOARD',
    headline: 'MANDATORY PAD & TELEMETRY AUDIT',
    body: 'Flight directors recommend a 6-month deep audit of launch procedures before your next major milestone.',
    options: [
      {
        id: 'run_audit',
        label: 'Authorize Full Safety Audit',
        effectSummary: '-5 MB Budget, +3% Safety on all unlocked hardware',
        budgetDelta: -5,
        safetyDeltaAll: 3,
      },
      {
        id: 'waive_audit',
        label: 'Waive Audit & Keep Momentum',
        effectSummary: '+4 MB saved, +1 Prestige for bold schedule',
        budgetDelta: 4,
        prestigeDelta: 1,
      },
    ],
  },
];

export function resolveExecutiveDecision(
  state: GameState,
  agencyId: AgencyId,
  optionId: string
): { state: GameState; summary: string } {
  if (!state.pendingDecision) return { state, summary: '' };
  const option = state.pendingDecision.options.find((o) => o.id === optionId);
  if (!option) return { state, summary: '' };

  const next = cloneState(state);
  const agency = next.agencies[agencyId];

  if (option.budgetDelta) {
    agency.budget = Math.max(0, agency.budget + option.budgetDelta);
  }
  if (option.prestigeDelta) {
    agency.prestige = Math.max(-50, agency.prestige + option.prestigeDelta);
  }
  if (option.safetyDeltaAll) {
    for (const hw of agency.hardware) {
      if (hw.unlocked) {
        hw.safety = Math.max(10, Math.min(hw.maxRD, hw.safety + option.safetyDeltaAll));
        hw.safetyHistory.push(hw.safety);
      }
    }
  }

  next.news.unshift({
    id: `news-dec-${next.turnNumber}-${next.news.length}`,
    year: next.year,
    season: next.season,
    headline: `${agency.name.toUpperCase()}: ${option.label.toUpperCase()}`,
    body: `${state.pendingDecision.headline} — Director chose "${option.label}" (${option.effectSummary}).`,
    tone: 'neutral',
  });

  next.pendingDecision = null;
  return { state: next, summary: option.effectSummary };
}

export function confirmHotseatHandoff(state: GameState): GameState {
  if (!state.hotseatAwaitingHandoff) return state;
  const next = cloneState(state);
  next.hotseatAwaitingHandoff = false;
  return next;
}

export function advanceSeason(state: GameState): GameState {
  let next = cloneState(state);

  // Hotseat 2P flow: USA finishes -> handoff to USSR -> USSR finishes -> advance season & handoff back to USA
  if (next.settings.playMode === 'hotseat' && next.activePlayer === 'usa') {
    next.activePlayer = 'ussr';
    next.hotseatAwaitingHandoff = true;
    return next;
  }

  // Full Personality-Driven Rival AI turn (solo mode only)
  const aiAgencyId: AgencyId = next.settings.playerAgency === 'usa' ? 'ussr' : 'usa';
  if (next.settings.playMode === 'solo') {
    next = runRivalAiTurn(next, aiAgencyId, investRD);
  } else if (next.settings.playMode === 'hotseat') {
    next.activePlayer = 'usa';
    next.hotseatAwaitingHandoff = true;
  }

  // Deduct player's seasonal Intel budget & generate Recon briefing
  const playerId = next.settings.playerAgency;
  const playerAg = next.agencies[playerId];
  const rivalAg = next.agencies[aiAgencyId];
  const intelSpend = Math.min(playerAg.budget, playerAg.intelBudget);
  playerAg.budget -= intelSpend;
  playerAg.covertUsedThisSeason = false;
  rivalAg.covertUsedThisSeason = false;

  if (intelSpend > 0) {
    const nextAiObj = getNextAiObjective(next, aiAgencyId);
    const unlockedRivalHw = rivalAg.hardware
      .filter((h) => h.unlocked)
      .slice(-4)
      .map((h) => {
        const margin = playerAg.intelPosture === 'recon' ? 4 : 10;
        const low = Math.max(5, h.safety - margin);
        const high = Math.min(99, h.safety + margin);
        return { name: h.name, safetyRange: `${low}%–${high}%`, unlocked: true };
      });
    next.intelReports.unshift({
      id: `intel-recon-${next.turnNumber}`,
      year: next.year,
      season: next.season,
      source: playerId === 'usa' ? 'CIA' : 'KGB',
      category: 'recon',
      headline: `${next.season.toUpperCase()} ${next.year} RIVAL INTELLIGENCE DOSSIER`,
      details: `${rivalAg.name} is currently preparing for ${nextAiObj.missionName} with an estimated budget of ~${rivalAg.budget} MB and ${rivalAg.prestige} Prestige.`,
      rivalBudgetEstimate: rivalAg.budget,
      rivalNextObjective: nextAiObj.missionName,
      rivalTopHardware: unlockedRivalHw,
    });
  }

  // Advance calendar
  if (next.season === 'spring') {
    next.season = 'fall';
  } else {
    next.season = 'spring';
    next.year += 1;
  }
  next.turnNumber += 1;

  // Per-agency seasonal updates (training, R&D reset, annual budget in Spring)
  for (const id of ['usa', 'ussr'] as AgencyId[]) {
    const ag = next.agencies[id];
    const doc = DOCTRINES[ag.doctrine];

    for (const hw of ag.hardware) {
      hw.rdTeamsThisSeason = 0;
      // Passive 6-month baseline engineering progress on unlocked programs below Max R&D
      if (hw.unlocked && hw.safety < hw.maxRD) {
        const passiveRoll = nextInt(next.rngState, 1, 2);
        next.rngState = passiveRoll.nextState;
        const passiveGain = Math.min(hw.maxRD - hw.safety, passiveRoll.value);
        if (passiveGain > 0) {
          hw.safety += passiveGain;
          hw.safetyHistory.push(hw.safety);
        }
      }
    }

    for (const astro of ag.astronauts) {
      if (astro.status === 'training') {
        astro.trainingSeasonsLeft -= 1;
        if (astro.trainingSeasonsLeft <= 0) {
          astro.status = 'active';
          if (astro.inBasicTraining) {
            astro.inBasicTraining = false;
            // Graduating 3-season Basic Training boosts capsule readiness
            astro.skills.capsule = Math.min(4, astro.skills.capsule + 1);
          } else if (astro.trainingFocus) {
            astro.skills[astro.trainingFocus] = Math.min(4, astro.skills[astro.trainingFocus] + 1);
            astro.trainingFocus = null;
          }
        }
      }
    }

    if (next.season === 'spring') {
      const baseGrant = 42;
      const prestigeBonus = Math.round(Math.max(0, ag.prestige) * 0.65 * doc.prestigeBudgetMultiplier);
      ag.budget = Math.min(180, ag.budget + baseGrant + prestigeBonus);
    }
    ag.prestigeHistory.push(ag.prestige);
  }

  // Pull a seasonal news event from normalized events.json
  if (EVENTS.length > 0) {
    const evRoll = nextInt(next.rngState, 0, EVENTS.length - 1);
    next.rngState = evRoll.nextState;
    const ev = EVENTS[evRoll.value];
    if (ev && ev.text) {
      next.news.unshift({
        id: `news-${next.year}-${next.season}`,
        year: next.year,
        season: next.season,
        headline: `${next.season.toUpperCase()} ${next.year} BRIEFING`,
        body: ev.text,
        tone: 'neutral',
      });
    }
  }

  // Trigger an interactive Executive Decision every even turn (starting turn 2)
  if (!next.winner && next.turnNumber >= 2 && next.turnNumber % 2 === 0 && DECISION_DECK.length > 0) {
    const decRoll = nextInt(next.rngState, 0, DECISION_DECK.length - 1);
    next.rngState = decRoll.nextState;
    const tpl = DECISION_DECK[decRoll.value];
    next.pendingDecision = {
      ...tpl,
      id: `dec-${next.year}-${next.season}`,
      year: next.year,
      season: next.season,
    };
  }

  // Check end-of-era cap
  const maxYear = next.settings.eraScope === 'mars_1985' ? 1985 : 1977;
  if (!next.winner && next.year > maxYear) {
    const usaP = next.agencies.usa.prestige;
    const ussrP = next.agencies.ussr.prestige;
    next.winner = usaP >= ussrP ? 'usa' : 'ussr';
    next.endReason = `Era concluded in ${maxYear}. ${next.agencies[next.winner].name} wins on Prestige (${Math.max(usaP, ussrP)} to ${Math.min(usaP, ussrP)}).`;
  }

  return next;
}
