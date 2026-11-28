import { Trophy, CheckCircle2, Circle, Compass, ArrowRight } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';

interface ArchitecturePath {
  id: string;
  name: string;
  subtitle: string;
  requiredHwIds: string[];
  recommendedNote: string;
}

export function RoadmapView() {
  const { game, setActiveTab } = useGameStore();
  const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
  const player = game.agencies[actingId];

  const paths: ArchitecturePath[] = [
    {
      id: 'lor',
      name: 'Lunar Orbit Rendezvous (LOR)',
      subtitle: 'Historical Apollo / Soyuz-L3 Architecture — Lowest Mass, Balanced Cost',
      requiredHwIds: ['rocket_3stage', 'manned_3man', 'manned_lm2', 'misc_kicker_a'],
      recommendedNote: 'Unlock Saturn V / N-1, 3-Crew Capsule, Lunar Module, and Kicker.',
    },
    {
      id: 'direct',
      name: 'Direct Ascent (Heavy Lift)',
      subtitle: 'Brute-Force Super-Heavy Architecture — No Lunar Module Docking Needed',
      requiredHwIds: ['rocket_mega', 'manned_3man', 'misc_kicker_a'],
      recommendedNote: 'High upfront R&D for Nova / Vulkan, fewer orbital rendezvous steps.',
    },
  ];

  if (game.settings.eraScope === 'mars_1985') {
    paths.push({
      id: 'mars',
      name: 'Beyond the Moon: Mars 1985',
      subtitle: 'Interplanetary Deep-Space Architecture — Ultimate Victory (+60 PR)',
      requiredHwIds: ['rocket_mega', 'manned_3man', 'manned_mars_lander', 'misc_station'],
      recommendedNote: 'Requires Mega-Lift rocket, Space Station ops, and Mars Excursion Lander.',
    });
  }

  return (
    <div className="space-y-6">
      {/* Interactive Moon-Path Architecture Planner */}
      <div className="console-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-lg text-white uppercase tracking-wider flex items-center gap-2">
              <Compass className="w-5 h-5 text-sky-400" />
              Lunar &amp; Deep-Space Architecture Planner
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Compare your real-time hardware readiness across strategic paths to the Moon (and Mars).
            </p>
          </div>
          <button
            onClick={() => {
              audioManager.playClick();
              setActiveTab('rd');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/40 text-sky-300 hover:bg-sky-500/25 text-xs font-semibold cursor-pointer"
          >
            Open R&amp;D Lab
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {paths.map((path) => {
            const reqItems = path.requiredHwIds
              .map((id) => player.hardware.find((h) => h.id === id))
              .filter((h): h is NonNullable<typeof h> => Boolean(h));

            const readinessPts = reqItems.reduce((sum, hw) => {
              if (!hw.unlocked) return sum;
              return sum + (hw.safety >= 70 ? 100 : 50);
            }, 0);
            const readinessPct = reqItems.length > 0 ? Math.round(readinessPts / reqItems.length) : 0;

            return (
              <div
                key={path.id}
                className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-white uppercase">{path.name}</h3>
                    <span
                      className={`font-mono-tabular text-xs font-bold px-2 py-0.5 rounded ${
                        readinessPct >= 80
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : readinessPct >= 40
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {readinessPct}% Ready
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{path.subtitle}</p>

                  {/* Readiness bar */}
                  <div className="mt-2.5 h-1.5 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-500"
                      style={{ width: `${readinessPct}%` }}
                    />
                  </div>

                  {/* Hardware Requirement Pills */}
                  <div className="mt-3 space-y-1.5">
                    {reqItems.map((hw) => {
                      const status = !hw.unlocked ? 'locked' : hw.safety >= 70 ? 'ready' : 'rd';
                      return (
                        <div
                          key={hw.id}
                          className="flex items-center justify-between text-xs font-mono-tabular px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800/80"
                        >
                          <span className="text-slate-200">{hw.name}</span>
                          <span
                            className={`text-[10px] font-bold uppercase ${
                              status === 'ready'
                                ? 'text-emerald-400'
                                : status === 'rd'
                                  ? 'text-amber-300'
                                  : 'text-rose-400'
                            }`}
                          >
                            {status === 'ready'
                              ? `READY (${hw.safety}%)`
                              : status === 'rd'
                                ? `R&D (${hw.safety}%)`
                                : `LOCKED (${hw.initCost} MB)`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/70">
                  {path.recommendedNote}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Historic Firsts Milestones Grid */}
      <div className="console-panel rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display font-bold text-lg text-white uppercase tracking-wider flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              Historic Firsts &amp; Prestige Milestones
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Claim Historic Firsts before your rival to surge ahead in Prestige and Congressional / Politburo funding.
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-sky-400">
            ERA: 1957–{game.settings.eraScope === 'mars_1985' ? '1985' : '1977'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {game.milestones.map((m, idx) => {
            const mine = m.claimedByFirst === player.id;
            const rivalClaimed = m.claimedByFirst && m.claimedByFirst !== player.id;
            return (
              <div
                key={m.id}
                className={`p-4 rounded-xl border ${
                  mine
                    ? 'bg-emerald-500/10 border-emerald-400/50'
                    : rivalClaimed
                      ? 'bg-rose-500/10 border-rose-400/40'
                      : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono-tabular mb-2">
                  <span className="text-slate-500">STEP {String(idx + 1).padStart(2, '0')}</span>
                  <span className="text-amber-300 font-bold">+{m.firstPrestige} PR</span>
                </div>
                <div className="font-display font-bold text-sm text-white flex items-start gap-2">
                  {mine ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  )}
                  <span>{m.name}</span>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] font-mono-tabular text-slate-400">
                  {m.claimedByFirst ? (
                    <span>
                      1st: <strong className="text-white uppercase">{m.claimedByFirst}</strong> ({m.seasonClaimed}{' '}
                      {m.yearClaimed})
                    </span>
                  ) : (
                    <span>Unclaimed — Open Objective</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
