export type AgencyId = 'usa' | 'ussr';

export type Season = 'spring' | 'fall';

export type DoctrineId =
  | 'balanced'
  | 'safety_first'
  | 'skunkworks'
  | 'media_darling'
  | 'aggressive_rd';

export type HardwareCategory = 'probe' | 'rocket' | 'manned' | 'misc';

export type AstronautStatus = 'active' | 'training' | 'assigned' | 'injured' | 'retired' | 'deceased';

export type SkillKey = 'capsule' | 'lunar' | 'eva' | 'docking' | 'endurance';

export interface DoctrineConfig {
  id: DoctrineId;
  name: string;
  tagline: string;
  bonus: string;
  tradeoff: string;
  maxSafetyMod: number;
  rdMaxRollMod: number;
  initCostMultiplier: number;
  unitCostMultiplier: number;
  baseSafetyMod: number;
  prestigeBudgetMultiplier: number;
  firstPrestigeBonus: number;
  maxRdTeams: number;
}

export interface HardwareItem {
  id: string;
  category: HardwareCategory;
  name: string;
  code: string;
  description: string;
  initCost: number;
  unitCost: number;
  rdCost: number;
  unitWeight: number;
  maxPayload: number;
  baseSafety: number;
  safety: number;
  maxRD: number;
  maxSafety: number;
  unlocked: boolean;
  inventory: number;
  allocated: number;
  rdTeamsThisSeason: number;
  usedCount: number;
  failures: number;
  safetyHistory: number[];
  crewCapacity?: number;
  durationDays?: number;
}

export interface Astronaut {
  id: string;
  name: string;
  group: number;
  status: AstronautStatus;
  trainingSeasonsLeft: number;
  trainingFocus: SkillKey | null;
  inBasicTraining: boolean;
  compat: number; // 1..10 personality compatibility axis
  programId: string | null; // Assigned manned capsule program (e.g. manned_1man)
  crewId: string | null; // Assigned FlightCrew id
  morale: number;
  missionsFlown: number;
  skills: Record<SkillKey, number>;
  perks: string[];
}

export interface FlightCrew {
  id: string;
  name: string;
  programId: string;
  memberIds: string[];
  compatibilityScore: number; // 0..100
  compatibilityLabel: 'High' | 'Nominal' | 'Clash';
  safetyModifier: number; // +3, 0, or -4
}

export interface MissionDefinition {
  id: number;
  name: string;
  abbr: string;
  code: string;
  days: number;
  duration: number;
  docking: number;
  eva: number;
  lm: number;
  joint: number;
  lunar: number;
  minCrew: number;
  prestigeCategories: number[];
}

export interface VehicleStack {
  probeId?: string;
  rocketId?: string;
  boosterId?: string;
  capsuleId?: string;
  lmId?: string;
  kickerId?: string;
  evaSuitId?: string;
  dockingId?: string;
}

export interface MissionStepOdds {
  index: number;
  label: string;
  hardwareId: string;
  hardwareName: string;
  baseSafety: number;
  penalties: number;
  crewBonus: number;
  effectiveSafety: number;
  skillTested?: SkillKey;
}

export interface MissionOddsSummary {
  steps: MissionStepOdds[];
  fullSuccessChance: number;
  payloadWeight: number;
  rocketCapacity: number;
  weightValid: boolean;
  warnings: string[];
}

export interface LaunchPad {
  index: 0 | 1 | 2;
  name: 'Pad A' | 'Pad B' | 'Pad C';
  built: boolean;
  buildCost: number;
  damaged: boolean;
  scheduledMission: ScheduledMission | null;
}

export interface ScheduledMission {
  id: string;
  missionId: number;
  missionName: string;
  padIndex: 0 | 1 | 2;
  vehicle: VehicleStack;
  crewIds: string[];
  rushed: boolean;
}

export type FlightDirectorChoiceId =
  | 'manual_override'
  | 'push_through'
  | 'downgrade'
  | 'abort';

export interface FlightDirectorOption {
  id: FlightDirectorChoiceId;
  label: string;
  description: string;
  successChance: number;
  riskLabel: 'Low' | 'Moderate' | 'High';
}

export interface MissionStepResult {
  stepIndex: number;
  label: string;
  hardwareName: string;
  targetSafety: number;
  roll: number;
  outcome: 'success' | 'recovered' | 'downgraded' | 'aborted' | 'catastrophe';
  note: string;
}

export interface ActiveMissionState {
  agency: AgencyId;
  padIndex: 0 | 1 | 2;
  missionId: number;
  missionName: string;
  vehicle: VehicleStack;
  crewIds: string[];
  steps: MissionStepOdds[];
  currentStepIndex: number;
  results: MissionStepResult[];
  status: 'prelaunch' | 'in_flight' | 'awaiting_decision' | 'completed' | 'failed';
  pendingAnomaly: {
    step: MissionStepOdds;
    roll: number;
    headline: string;
    options: FlightDirectorOption[];
  } | null;
  prestigeEarned: number;
  milestonesClaimed: string[];
  crewLost: string[];
}

export interface MissionHistoryEntry {
  id: string;
  year: number;
  season: Season;
  agency: AgencyId;
  missionId: number;
  missionName: string;
  outcome: 'success' | 'partial' | 'aborted' | 'catastrophe';
  prestigeDelta: number;
  milestonesClaimed: string[];
  crewNames: string[];
}

export interface NewsItem {
  id: string;
  year: number;
  season: Season;
  headline: string;
  body: string;
  tone: 'neutral' | 'positive' | 'negative' | 'historic';
}

export type IntelPosture = 'recon' | 'counter' | 'covert';

export interface IntelReport {
  id: string;
  year: number;
  season: Season;
  source: 'CIA' | 'KGB';
  category: 'recon' | 'covert' | 'counter';
  headline: string;
  details: string;
  rivalBudgetEstimate?: number;
  rivalNextObjective?: string;
  rivalTopHardware?: Array<{ name: string; safetyRange: string; unlocked: boolean }>;
}

export interface AgencyState {
  id: AgencyId;
  name: string;
  directorName: string;
  doctrine: DoctrineId;
  budget: number;
  prestige: number;
  prestigeHistory: number[];
  hardware: HardwareItem[];
  astronauts: Astronaut[];
  flightCrews: FlightCrew[];
  nextRecruitGroup: number;
  pads: LaunchPad[];
  intelBudget: number;
  intelPosture: IntelPosture;
  covertUsedThisSeason: boolean;
  completedMissionIds: number[];
}

export interface MilestoneRecord {
  id: string;
  name: string;
  firstPrestige: number;
  secondPrestige: number;
  claimedByFirst: AgencyId | null;
  claimedBySecond: AgencyId | null;
  yearClaimed: number | null;
  seasonClaimed: Season | null;
}

export type PlayMode = 'solo' | 'hotseat' | 'lan';

export interface CampaignSettings {
  playMode: PlayMode;
  playerAgency: AgencyId;
  agencyName: string;
  directorName: string;
  doctrine: DoctrineId;
  flightDirectorMode: 'interactive' | 'classic';
  eraScope: 'lunar_1977' | 'mars_1985';
  aiPersonality: 'historical' | 'lunar_rush' | 'methodical' | 'opportunistic';
  seed: number;
}

export interface ExecutiveDecisionOption {
  id: string;
  label: string;
  effectSummary: string;
  budgetDelta?: number;
  prestigeDelta?: number;
  safetyDeltaAll?: number;
  intelBoost?: boolean;
}

export interface ExecutiveDecision {
  id: string;
  year: number;
  season: Season;
  source: string;
  headline: string;
  body: string;
  options: [ExecutiveDecisionOption, ExecutiveDecisionOption];
}

export interface GameState {
  version: string;
  settings: CampaignSettings;
  activePlayer: AgencyId;
  hotseatAwaitingHandoff: boolean;
  rngState: number;
  year: number;
  season: Season;
  turnNumber: number;
  agencies: Record<AgencyId, AgencyState>;
  milestones: MilestoneRecord[];
  activeMission: ActiveMissionState | null;
  pendingDecision: ExecutiveDecision | null;
  history: MissionHistoryEntry[];
  news: NewsItem[];
  intelReports: IntelReport[];
  winner: AgencyId | null;
  endReason: string | null;
}
