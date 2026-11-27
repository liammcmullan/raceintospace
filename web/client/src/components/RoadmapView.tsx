import { Trophy, CheckCircle2, Circle } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function RoadmapView() {
  const { game } = useGameStore();
  const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
  const player = game.agencies[actingId];

  return (
    <div className="space-y-6">
      <div className="console-panel rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display font-bold text-lg text-white uppercase tracking-wider flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              Lunar Roadmap &amp; Historic Firsts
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
                  <span className="text-slate-500">STEP 0{idx + 1}</span>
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
