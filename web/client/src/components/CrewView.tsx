import { useMemo, useState } from 'react';
import { UserPlus, GraduationCap, Award, Users, Trash2, HeartHandshake } from 'lucide-react';
import { evaluateCrewCompatibility, type SkillKey } from '@ris/engine';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';
import { AstronautPortraitSvg } from './AstronautPortraitSvg';

const SKILLS: Array<{ key: SkillKey; label: string }> = [
  { key: 'capsule', label: 'CAP' },
  { key: 'lunar', label: 'LM' },
  { key: 'eva', label: 'EVA' },
  { key: 'docking', label: 'DOC' },
  { key: 'endurance', label: 'END' },
];

export function CrewView() {
  const { game, recruitCrew, trainCrew, formFlightCrew, removeFlightCrew } = useGameStore();
  const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
  const player = game.agencies[actingId];

  const unlockedCapsules = player.hardware.filter(
    (h) => h.category === 'manned' && h.unlocked && (h.crewCapacity ?? 0) > 0 && !h.id.includes('lm') && !h.id.includes('mars_lander')
  );
  const [selectedProgramId, setSelectedProgramId] = useState<string>(unlockedCapsules[0]?.id ?? '');
  const [pickedIds, setPickedIds] = useState<string[]>([]);

  const activeProg = unlockedCapsules.find((c) => c.id === selectedProgramId) ?? unlockedCapsules[0];
  const reqSize = activeProg?.crewCapacity ?? 1;

  const unassignedActive = player.astronauts.filter((a) => a.status === 'active' && !a.crewId);
  const pickedMembers = pickedIds
    .map((id) => player.astronauts.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const compatPreview = useMemo(
    () => (pickedMembers.length > 0 ? evaluateCrewCompatibility(pickedMembers) : null),
    [pickedMembers]
  );

  const togglePick = (id: string) => {
    audioManager.playClick();
    setPickedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= reqSize) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleFormCrew = () => {
    if (!activeProg || pickedIds.length !== reqSize) return;
    audioManager.playQuindar();
    formFlightCrew(activeProg.id, pickedIds);
    setPickedIds([]);
  };

  const flightCrews = player.flightCrews ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-white uppercase tracking-wider">
            {player.id === 'usa' ? 'Astronaut Corps & Flight Crews' : 'Cosmonaut Detachment & Crews'}
          </h2>
          <p className="text-xs text-slate-400">
            New recruits complete 3 seasons of Basic Training. Assign graduated astronauts to Capsule Program Flight Crews for compatibility bonuses.
          </p>
        </div>

        <button
          onClick={() => {
            audioManager.playClick();
            recruitCrew();
          }}
          disabled={player.budget < 5 || player.nextRecruitGroup > 5}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Recruit Group {player.nextRecruitGroup} (5 MB • 3-Season Basic)
        </button>
      </div>

      {/* Capsule Program Flight Crew Builder */}
      <div className="console-panel rounded-2xl p-5 space-y-4 border border-sky-500/25">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-400" />
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-white">
              Capsule Program Flight Crews ({flightCrews.length} Active)
            </h3>
          </div>
          {unlockedCapsules.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Program:</span>
              <select
                value={activeProg?.id ?? ''}
                onChange={(e) => {
                  setSelectedProgramId(e.target.value);
                  setPickedIds([]);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                {unlockedCapsules.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.crewCapacity}-Person Crew)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {unlockedCapsules.length === 0 ? (
          <p className="text-xs text-slate-400">
            Unlock a Manned Capsule program (e.g., Mercury/Vostok or Gemini/Voskhod) in the <strong>R&amp;D Lab</strong> to form certified Flight Crews.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Builder Left */}
            <div className="lg:col-span-6 space-y-3">
              <div className="text-xs text-slate-300 font-semibold">
                Select {reqSize} unassigned astronaut{reqSize > 1 ? 's' : ''} for{' '}
                <span className="text-sky-300">{activeProg?.name}</span> ({pickedIds.length}/{reqSize}):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {unassignedActive.map((a) => {
                  const picked = pickedIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      onClick={() => togglePick(a.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono-tabular transition-colors cursor-pointer ${
                        picked
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {a.name} (CAP {a.skills.capsule})
                    </button>
                  );
                })}
                {unassignedActive.length === 0 && (
                  <span className="text-xs text-slate-500">All active astronauts are currently assigned to crews.</span>
                )}
              </div>

              {compatPreview && (
                <div className="p-3 rounded-xl bg-slate-950/85 border border-slate-800 flex items-center justify-between text-xs font-mono-tabular">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <HeartHandshake className="w-4 h-4 text-sky-400" />
                    Crew Chemistry:
                  </span>
                  <span
                    className={`font-bold ${
                      compatPreview.label === 'High'
                        ? 'text-emerald-400'
                        : compatPreview.label === 'Nominal'
                          ? 'text-amber-300'
                          : 'text-rose-400'
                    }`}
                  >
                    {compatPreview.score}% {compatPreview.label} (
                    {compatPreview.safetyModifier >= 0
                      ? `+${compatPreview.safetyModifier}%`
                      : `${compatPreview.safetyModifier}%`}{' '}
                    Safety)
                  </span>
                </div>
              )}

              <button
                onClick={handleFormCrew}
                disabled={pickedIds.length !== reqSize}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Certify {activeProg?.name} Flight Crew
              </button>
            </div>

            {/* Active Crews Right */}
            <div className="lg:col-span-6 space-y-2">
              {flightCrews.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No Flight Crews certified yet.</p>
              ) : (
                flightCrews.map((crew) => {
                  const names = crew.memberIds
                    .map((id) => player.astronauts.find((a) => a.id === id)?.name ?? id)
                    .join(', ');
                  return (
                    <div
                      key={crew.id}
                      className="p-3 rounded-xl bg-slate-950/85 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-display font-bold text-sm text-white">{crew.name}</div>
                        <div className="text-xs font-mono-tabular text-slate-400">{names}</div>
                        <div
                          className={`text-[11px] font-mono-tabular font-semibold mt-0.5 ${
                            crew.compatibilityLabel === 'High'
                              ? 'text-emerald-400'
                              : crew.compatibilityLabel === 'Nominal'
                                ? 'text-amber-300'
                                : 'text-rose-400'
                          }`}
                        >
                          Compatibility: {crew.compatibilityScore}% ({crew.compatibilityLabel} •{' '}
                          {crew.safetyModifier >= 0 ? `+${crew.safetyModifier}%` : `${crew.safetyModifier}%`} Safety)
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          audioManager.playClick();
                          removeFlightCrew(crew.id);
                        }}
                        className="p-2 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                        title="Disband Flight Crew"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Individual Astronaut Roster */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {player.astronauts.map((a) => {
          const assignedCrew = flightCrews.find((c) => c.id === a.crewId);
          return (
            <div key={a.id} className="console-panel rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <AstronautPortraitSvg astro={a} agency={player.id} />
                  <div>
                    <h3 className="font-display font-bold text-base text-white">{a.name}</h3>
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      Group {a.group} • {a.missionsFlown} Flights • Morale {a.morale}%
                    </span>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono-tabular uppercase font-bold ${
                    a.status === 'active'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : a.status === 'assigned'
                        ? 'bg-sky-500/20 text-sky-300'
                        : a.status === 'training'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {a.status === 'training' && a.inBasicTraining
                    ? `Basic (${a.trainingSeasonsLeft}s)`
                    : a.status}
                </span>
              </div>

              {assignedCrew && (
                <div className="px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-400/30 text-[11px] font-mono-tabular text-sky-300">
                  Assigned: <strong>{assignedCrew.name}</strong> ({assignedCrew.compatibilityLabel})
                </div>
              )}

              {/* Veteran Perks */}
              {a.perks.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {a.perks.map((perk) => (
                    <span
                      key={perk}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[10px] font-semibold"
                    >
                      <Award className="w-3 h-3 text-amber-400" />
                      {perk}
                    </span>
                  ))}
                </div>
              )}

              {/* 5 Skill Bars */}
              <div className="space-y-1.5 font-mono-tabular text-xs">
                {SKILLS.map((s) => (
                  <div key={s.key} className="flex items-center gap-2">
                    <span className="w-8 text-slate-400 text-[11px]">{s.label}</span>
                    <div className="flex-1 h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-500 to-cyan-300"
                        style={{ width: `${(a.skills[s.key] / 4) * 100}%` }}
                      />
                    </div>
                    <span className="w-4 text-right text-slate-200">{a.skills[s.key]}</span>
                    {a.status === 'active' && a.skills[s.key] < 4 && (
                      <button
                        onClick={() => {
                          audioManager.playClick();
                          trainCrew(a.id, s.key);
                        }}
                        disabled={player.budget < 3}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-30 text-[10px] cursor-pointer"
                        title={`Train ${s.label} (+1 next season, 3 MB)`}
                      >
                        <GraduationCap className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
