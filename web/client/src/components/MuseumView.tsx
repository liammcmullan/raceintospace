import { History, Newspaper } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function MuseumView() {
  const { game } = useGameStore();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 console-panel rounded-2xl p-5">
        <h2 className="font-display font-bold text-base uppercase tracking-wider text-white flex items-center gap-2 mb-4">
          <History className="w-4 h-4 text-sky-400" />
          Flight History Log ({game.history.length} Missions)
        </h2>

        {game.history.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">
            No launches recorded yet. Assemble a rocket in the VAB and launch from Pad A!
          </p>
        ) : (
          <div className="space-y-2.5">
            {game.history.map((h) => (
              <div
                key={h.id}
                className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[11px] font-mono-tabular text-slate-400 uppercase">
                    {h.season} {h.year} • {h.agency}
                  </div>
                  <div className="font-display font-bold text-sm text-white">{h.missionName}</div>
                  {h.milestonesClaimed.length > 0 && (
                    <div className="text-xs text-amber-300 mt-0.5">{h.milestonesClaimed.join(' • ')}</div>
                  )}
                </div>
                <div className="text-right font-mono-tabular">
                  <span
                    className={`text-xs uppercase font-bold px-2 py-0.5 rounded ${
                      h.outcome === 'success'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : h.outcome === 'partial'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {h.outcome}
                  </span>
                  <div className="text-xs text-slate-300 mt-1">
                    {h.prestigeDelta >= 0 ? `+${h.prestigeDelta}` : h.prestigeDelta} PR
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 console-panel rounded-2xl p-5">
        <h2 className="font-display font-bold text-base uppercase tracking-wider text-white flex items-center gap-2 mb-4">
          <Newspaper className="w-4 h-4 text-amber-400" />
          Historical News Archive
        </h2>
        <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
          {game.news.map((n) => (
            <div key={n.id} className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] font-mono-tabular text-amber-400 uppercase">
                {n.season} {n.year}
              </div>
              <div className="font-editorial font-bold text-sm text-white mt-0.5">{n.headline}</div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{n.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
