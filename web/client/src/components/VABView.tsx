import { useMemo, useState } from 'react';
import { Rocket, AlertTriangle, CheckCircle2, Trash2, Play, Sparkles, Plus } from 'lucide-react';
import { calculateMissionOdds, MISSIONS, type VehicleStack } from '@ris/engine';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';
import { VABRocketBlueprint } from './VABRocketBlueprint';

type MissionFilter = 'all' | 'unmanned' | 'orbital' | 'eva_dock' | 'lunar' | 'deep_space';

export function VABView() {
  const { game, buildPad, schedulePadMission, scrubPadMission, launchPad } = useGameStore();
  const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
  const player = game.agencies[actingId];

  const [padIndex, setPadIndex] = useState<0 | 1 | 2>(0);
  const [missionFilter, setMissionFilter] = useState<MissionFilter>('all');
  const [missionId, setMissionId] = useState<number>(1);
  const [vehicle, setVehicle] = useState<VehicleStack>({
    probeId: 'probe_orbital',
    rocketId: 'rocket_1stage',
  });
  const [crewIds, setCrewIds] = useState<string[]>([]);

  const curatedMissions = useMemo(() => {
    const pool = MISSIONS.filter((m) => (game.settings.eraScope === 'mars_1985' ? true : m.id < 70 || m.id >= 74));
    if (missionFilter === 'unmanned') return pool.filter((m) => m.minCrew === 0);
    if (missionFilter === 'orbital') return pool.filter((m) => m.minCrew > 0 && m.lunar === 0 && m.eva === 0 && m.docking === 0);
    if (missionFilter === 'eva_dock') return pool.filter((m) => m.eva > 0 || m.docking > 0);
    if (missionFilter === 'lunar') return pool.filter((m) => m.lunar > 0 && m.id < 70);
    if (missionFilter === 'deep_space') return pool.filter((m) => m.id >= 70);
    return pool;
  }, [game.settings.eraScope, missionFilter]);
  const mission = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];

  const availableHw = (cat: string) =>
    player.hardware.filter((h) => h.category === cat && h.unlocked && h.inventory - h.allocated > 0);

  const activeAstros = player.astronauts.filter((a) => a.status === 'active');

  const odds = useMemo(
    () => calculateMissionOdds(player, missionId, vehicle, crewIds),
    [player, missionId, vehicle, crewIds]
  );

  const selectedPad = player.pads[padIndex];

  const handleAutoAssemble = () => {
    audioManager.playClick();
    const rockets = availableHw('rocket').filter((h) => h.id !== 'rocket_booster');
    const probes = availableHw('probe');
    const capsules = availableHw('manned').filter((h) => (h.crewCapacity ?? 0) >= Math.max(1, mission.minCrew));
    const lms = availableHw('manned').filter((h) => h.id.includes('lm'));
    const nextVeh: VehicleStack = {};

    if (mission.minCrew === 0) {
      nextVeh.probeId = probes[0]?.id;
    } else {
      nextVeh.capsuleId = capsules[0]?.id;
    }
    if (mission.lm > 0) nextVeh.lmId = lms[0]?.id;
    if (mission.eva > 0) nextVeh.evaSuitId = availableHw('misc').find((h) => h.id === 'misc_eva')?.id;
    if (mission.docking > 0) nextVeh.dockingId = availableHw('misc').find((h) => h.id === 'misc_docking')?.id;
    if (mission.lunar > 0) nextVeh.kickerId = availableHw('misc').find((h) => h.id === 'misc_kicker_a')?.id;

    // Pick smallest rocket that fits payload
    const payloadWt = Object.values(nextVeh).reduce((sum, id) => {
      const hw = player.hardware.find((h) => h.id === id);
      return sum + (hw?.unitWeight ?? 0);
    }, 0);
    const fittingRocket = rockets.find((r) => r.maxPayload >= payloadWt) ?? rockets[rockets.length - 1];
    nextVeh.rocketId = fittingRocket?.id;

    setVehicle(nextVeh);
    if (mission.minCrew > 0) {
      setCrewIds(activeAstros.slice(0, mission.minCrew).map((a) => a.id));
    } else {
      setCrewIds([]);
    }
  };

  const toggleCrew = (id: string) => {
    audioManager.playClick();
    setCrewIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= Math.max(1, mission.minCrew)) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const canSchedule =
    selectedPad.built &&
    !selectedPad.scheduledMission &&
    odds.weightValid &&
    odds.warnings.filter((w) => !w.startsWith('Milestone')).length === 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left: Pad Selector & Vehicle Configuration */}
      <div className="xl:col-span-7 space-y-5">
        {/* Pads Strip */}
        <div className="grid grid-cols-3 gap-3">
          {player.pads.map((pad) => {
            const active = pad.index === padIndex;
            return (
              <div
                key={pad.index}
                onClick={() => {
                  audioManager.playClick();
                  setPadIndex(pad.index);
                }}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-500/15 border-sky-400'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-white">{pad.name}</span>
                  {pad.scheduledMission ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                  ) : pad.built ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
                  )}
                </div>
                {!pad.built ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      audioManager.playClick();
                      buildPad(pad.index);
                    }}
                    disabled={player.budget < pad.buildCost}
                    className="mt-2 w-full py-1 rounded bg-slate-800 hover:bg-sky-500 hover:text-slate-950 disabled:opacity-40 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Build ({pad.buildCost} MB)
                  </button>
                ) : pad.scheduledMission ? (
                  <div className="mt-1.5 space-y-1.5">
                    <div className="text-xs text-amber-300 font-semibold truncate">
                      {pad.scheduledMission.missionName}
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          audioManager.playSfxFile('vthrust');
                          launchPad(pad.index);
                        }}
                        className="flex-1 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        Launch
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          audioManager.playClick();
                          scrubPadMission(pad.index);
                        }}
                        className="p-1 rounded bg-slate-800 hover:bg-rose-500/30 text-slate-300 cursor-pointer"
                        title="Scrub Mission"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-1.5 text-xs text-slate-400">Ready for Assembly</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Mission & Hardware Assembly Form */}
        <div className="console-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base uppercase tracking-wider text-white">
              Vehicle Assembly — {selectedPad.name}
            </h2>
            <button
              onClick={handleAutoAssemble}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/40 text-sky-300 hover:bg-sky-500/25 text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Assemble
            </button>
          </div>

          {/* Mission Category Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', `All (${MISSIONS.length})`],
                ['unmanned', 'Unmanned'],
                ['orbital', 'Manned Orbital'],
                ['eva_dock', 'EVA & Docking'],
                ['lunar', 'Lunar'],
                ['deep_space', 'Bonus & Mars'],
              ] as Array<[MissionFilter, string]>
            ).map(([fId, label]) => (
              <button
                key={fId}
                onClick={() => {
                  audioManager.playClick();
                  setMissionFilter(fId);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                  missionFilter === fId
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Mission Profile Selector */}
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
              Mission Profile
            </span>
            <select
              value={missionId}
              onChange={(e) => {
                audioManager.playClick();
                setMissionId(Number(e.target.value));
              }}
              className="mt-1 w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            >
              {curatedMissions.map((m) => (
                <option key={m.id} value={m.id}>
                  #{m.id} — {m.name} {m.minCrew > 0 ? `(Crew: ${m.minCrew})` : '(Unmanned)'}
                </option>
              ))}
            </select>
          </label>

          {/* Hardware Slots */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-slate-400">Launch Rocket</span>
              <select
                value={vehicle.rocketId ?? ''}
                onChange={(e) => setVehicle({ ...vehicle, rocketId: e.target.value || undefined })}
                className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="">-- Select Rocket --</option>
                {availableHw('rocket')
                  .filter((h) => h.id !== 'rocket_booster')
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.safety}% • Max {h.maxPayload} kg • Stock {h.inventory - h.allocated})
                    </option>
                  ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-slate-400">Auxiliary Boosters (Optional)</span>
              <select
                value={vehicle.boosterId ?? ''}
                onChange={(e) => setVehicle({ ...vehicle, boosterId: e.target.value || undefined })}
                className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="">None</option>
                {availableHw('rocket')
                  .filter((h) => h.id === 'rocket_booster')
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} (+{h.maxPayload} kg • {h.safety}%)
                    </option>
                  ))}
              </select>
            </label>

            {mission.minCrew === 0 ? (
              <label className="block">
                <span className="text-xs text-slate-400">Probe / Satellite Payload</span>
                <select
                  value={vehicle.probeId ?? ''}
                  onChange={(e) => setVehicle({ ...vehicle, probeId: e.target.value || undefined, capsuleId: undefined })}
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="">-- Select Probe --</option>
                  {availableHw('probe').map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.safety}% • {h.unitWeight} kg)
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="block">
                <span className="text-xs text-slate-400">Manned Spacecraft Capsule</span>
                <select
                  value={vehicle.capsuleId ?? ''}
                  onChange={(e) => setVehicle({ ...vehicle, capsuleId: e.target.value || undefined, probeId: undefined })}
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="">-- Select Capsule --</option>
                  {availableHw('manned')
                    .filter((h) => !h.id.includes('lm'))
                    .map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.safety}% • {h.unitWeight} kg • {h.crewCapacity} crew)
                      </option>
                    ))}
                </select>
              </label>
            )}

            <label className="block">
              <span className="text-xs text-slate-400">Lunar Module / Kicker (Optional)</span>
              <select
                value={vehicle.lmId ?? ''}
                onChange={(e) => setVehicle({ ...vehicle, lmId: e.target.value || undefined })}
                className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="">None</option>
                {availableHw('manned')
                  .filter((h) => h.id.includes('lm') || h.id.includes('mars_lander'))
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.safety}% • {h.unitWeight} kg)
                    </option>
                  ))}
              </select>
            </label>
          </div>

          {/* Flight Crew Assignment (for manned missions) */}
          {mission.minCrew > 0 && (
            <div className="pt-2 border-t border-slate-800 space-y-2.5">
              <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                Assign Certified Program Flight Crew ({crewIds.length} / {mission.minCrew} required)
              </div>

              {/* One-Click Certified Capsule Crews */}
              {(player.flightCrews ?? []).filter((c) => !vehicle.capsuleId || c.programId === vehicle.capsuleId).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {(player.flightCrews ?? [])
                    .filter((c) => !vehicle.capsuleId || c.programId === vehicle.capsuleId)
                    .map((crew) => {
                      const allActive = crew.memberIds.every(
                        (id) => player.astronauts.find((a) => a.id === id)?.status === 'active'
                      );
                      const selected =
                        crew.memberIds.length === crewIds.length &&
                        crew.memberIds.every((id) => crewIds.includes(id));
                      return (
                        <button
                          key={crew.id}
                          disabled={!allActive}
                          onClick={() => {
                            audioManager.playClick();
                            setCrewIds(crew.memberIds);
                          }}
                          className={`px-3 py-2 rounded-xl border text-xs font-mono-tabular text-left transition-colors cursor-pointer disabled:opacity-40 ${
                            selected
                              ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                              : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-sky-400/60'
                          }`}
                        >
                          <div className="font-bold">{crew.name}</div>
                          <div className="text-[10px] text-emerald-300">
                            {crew.compatibilityScore}% {crew.compatibilityLabel} (
                            {crew.safetyModifier >= 0 ? `+${crew.safetyModifier}%` : `${crew.safetyModifier}%`})
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}

              <div className="text-[11px] text-slate-500">Or pick individual astronauts (ad-hoc -3%):</div>
              <div className="flex flex-wrap gap-2">
                {activeAstros.map((a) => {
                  const selected = crewIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      onClick={() => toggleCrew(a.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-mono-tabular transition-colors cursor-pointer ${
                        selected
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {a.name} (CAP {a.skills.capsule})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            onClick={() => {
              audioManager.playQuindar();
              schedulePadMission(padIndex, missionId, vehicle, crewIds);
            }}
            disabled={!canSchedule}
            className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Rocket className="w-4 h-4" />
            Roll Out to {selectedPad.name}
          </button>
        </div>
      </div>

      {/* Right: Live Mission Risk Analyzer & Blueprint Stack */}
      <div className="xl:col-span-5 console-panel rounded-2xl p-5 flex flex-col justify-between gap-4 blueprint-grid">
        <div>
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-sky-300">
              Live Telemetry &amp; Risk Audit
            </h3>
            <span
              className={`font-mono-tabular text-lg font-bold ${
                odds.fullSuccessChance >= 65
                  ? 'text-emerald-400'
                  : odds.fullSuccessChance >= 35
                    ? 'text-amber-300'
                    : 'text-rose-400'
              }`}
            >
              {odds.fullSuccessChance}% Success
            </span>
          </div>

          {/* Live Dynamic SVG Rocket Stack Blueprint */}
          <div className="mt-4">
            <VABRocketBlueprint agency={player.id} vehicle={vehicle} hardware={player.hardware} />
          </div>

          {/* Thrust-to-Weight Bar */}
          <div className="mt-4 p-3 rounded-xl bg-slate-950/85 border border-slate-800">
            <div className="flex items-center justify-between text-xs font-mono-tabular mb-1.5">
              <span className="text-slate-400">Payload vs Thrust Capacity</span>
              <span className={odds.weightValid ? 'text-emerald-400' : 'text-rose-400'}>
                {odds.payloadWeight} kg / {odds.rocketCapacity} kg
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
              <div
                className={`h-full transition-all ${odds.weightValid ? 'bg-emerald-400' : 'bg-rose-500'}`}
                style={{
                  width: `${
                    odds.rocketCapacity > 0
                      ? Math.min(100, Math.round((odds.payloadWeight / odds.rocketCapacity) * 100))
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          {/* Warnings */}
          {odds.warnings.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {odds.warnings.map((w, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Step-by-Step Probability Breakdown */}
          <div className="mt-4 space-y-2">
            <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
              Flight Step Breakdown ({odds.steps.length} checks)
            </div>
            {odds.steps.map((s) => (
              <div
                key={s.index}
                className="p-2.5 rounded-lg bg-slate-950/85 border border-slate-800 flex items-center justify-between text-xs font-mono-tabular"
              >
                <div>
                  <span className="text-slate-500 mr-2">0{s.index + 1}</span>
                  <span className="text-white font-semibold">{s.label}</span>
                  <span className="text-slate-400 block text-[11px] ml-6">
                    {s.hardwareName}
                    {s.crewBonus > 0 ? ` (+${s.crewBonus}% crew)` : ''}
                    {s.penalties > 0 ? ` (-${s.penalties}% penalty)` : ''}
                  </span>
                </div>
                <span
                  className={`font-bold ${
                    s.effectiveSafety >= 75
                      ? 'text-emerald-400'
                      : s.effectiveSafety >= 50
                        ? 'text-amber-300'
                        : 'text-rose-400'
                  }`}
                >
                  {s.effectiveSafety}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
          <span>
            Exact engine probabilities shown above — identical math runs in Mission Control.
          </span>
        </div>
      </div>
    </div>
  );
}
