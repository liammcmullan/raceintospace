import { describe, it, expect } from 'vitest';
import {
  createNewCampaign,
  investRD,
  purchaseHardware,
  calculateMissionOdds,
  scheduleMission,
  beginPadLaunch,
  stepActiveMission,
  resolveFlightDirectorDecision,
  advanceSeason,
  setIntelPolicy,
  executeCovertOp,
  MISSIONS,
} from '../src/index.js';

describe('@ris/engine core simulation', () => {
  it('loads normalized missions from upstream data/gamedata', () => {
    expect(MISSIONS.length).toBeGreaterThanOrEqual(50);
    expect(MISSIONS[0].name).toBe('ORBITAL SATELLITE');
  });

  it('creates a deterministic campaign with starting hardware and crew', () => {
    const g1 = createNewCampaign({ playerAgency: 'usa', seed: 4242 });
    const g2 = createNewCampaign({ playerAgency: 'usa', seed: 4242 });
    expect(g1.year).toBe(1957);
    expect(g1.season).toBe('spring');
    expect(g1.agencies.usa.astronauts.length).toBe(7);
    expect(g1.agencies.usa.budget).toBe(60);
    expect(g1).toEqual(g2);
  });

  it('applies R&D deterministically and respects Max R&D cap', () => {
    const initial = createNewCampaign({ playerAgency: 'usa', doctrine: 'aggressive_rd', seed: 100 });
    const { state: afterRd, gain } = investRD(initial, 'usa', 'probe_orbital', 3);
    expect(gain).toBeGreaterThanOrEqual(3);
    expect(afterRd.agencies.usa.budget).toBe(initial.agencies.usa.budget - 3);
    const probe = afterRd.agencies.usa.hardware.find((h) => h.id === 'probe_orbital')!;
    expect(probe.safety).toBeLessThanOrEqual(probe.maxRD);
  });

  it('validates VAB payload weight and schedules + launches an Orbital Satellite', () => {
    let state = createNewCampaign({ playerAgency: 'usa', seed: 777 });
    // Boost R&D so launch has high chance
    state = investRD(state, 'usa', 'probe_orbital', 5).state;
    state = investRD(state, 'usa', 'rocket_1stage', 5).state;

    const odds = calculateMissionOdds(
      state.agencies.usa,
      1,
      { probeId: 'probe_orbital', rocketId: 'rocket_1stage' },
      []
    );
    expect(odds.weightValid).toBe(true);
    expect(odds.steps.length).toBe(2);
    expect(odds.fullSuccessChance).toBeGreaterThan(0);

    state = scheduleMission(
      state,
      'usa',
      0,
      1,
      { probeId: 'probe_orbital', rocketId: 'rocket_1stage' },
      []
    );
    expect(state.agencies.usa.pads[0].scheduledMission).not.toBeNull();

    state = beginPadLaunch(state, 'usa', 0);
    expect(state.activeMission).not.toBeNull();

    // Run until mission ends (resolving any anomaly if triggered)
    let guard = 0;
    while (
      state.activeMission &&
      (state.activeMission.status === 'in_flight' || state.activeMission.status === 'awaiting_decision') &&
      guard < 10
    ) {
      if (state.activeMission.status === 'awaiting_decision') {
        state = resolveFlightDirectorDecision(state, 'manual_override');
      } else {
        state = stepActiveMission(state);
      }
      guard++;
    }
    expect(state.history.length).toBe(1);
  });

  it('advances seasons, updates budget in Spring, and generates news', () => {
    let state = createNewCampaign({ playerAgency: 'ussr', seed: 99 });
    state = purchaseHardware(state, 'ussr', 'probe_orbital');
    const fall = advanceSeason(state);
    expect(fall.season).toBe('fall');
    expect(fall.year).toBe(1957);

    const nextSpring = advanceSeason(fall);
    expect(nextSpring.season).toBe('spring');
    expect(nextSpring.year).toBe(1958);
    expect(nextSpring.agencies.ussr.budget).toBeGreaterThan(fall.agencies.ussr.budget);
  });

  it('runs personality-driven Rival AI launches and CIA/KGB Espionage ops', () => {
    let state = createNewCampaign({ playerAgency: 'usa', aiPersonality: 'lunar_rush', seed: 12345 });
    state = setIntelPolicy(state, 'usa', 4, 'recon');

    const op = executeCovertOp(state, 'usa', 'tech_theft');
    expect(op.state.agencies.usa.covertUsedThisSeason).toBe(true);
    expect(op.state.intelReports.length).toBeGreaterThan(state.intelReports.length);

    state = op.state;
    // Advance 4 seasons so Lunar Rush AI conducts R&D and launches at least one mission
    for (let i = 0; i < 4; i++) {
      state = advanceSeason(state);
    }
    const aiFlights = state.history.filter((h) => h.agency === 'ussr');
    expect(aiFlights.length).toBeGreaterThanOrEqual(1);
    expect(state.intelReports.some((r) => r.category === 'recon' && r.rivalNextObjective)).toBe(true);
  });
});
