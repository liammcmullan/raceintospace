import { useEffect, useState } from 'react';
import { History, Newspaper, TrendingUp, Trophy } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { NewspaperModal, type NewspaperEdition } from './NewspaperModal';
import { MissionPatchSvg } from './MissionPatchSvg';
import { audioManager } from '../audio/audioManager';

interface HofEntry {
  id: string;
  agencyName: string;
  directorName: string;
  agency: 'usa' | 'ussr';
  prestige: number;
  year: number;
  season: string;
  endReason: string;
}

export function MuseumView() {
  const { game } = useGameStore();
  const [edition, setEdition] = useState<NewspaperEdition | null>(null);
  const [hof, setHof] = useState<HofEntry[]>([]);

  useEffect(() => {
    fetch('/api/hall-of-fame')
      .then((r) => (r.ok ? r.json() : { entries: [] }))
      .then((d: { entries?: HofEntry[] }) => setHof(d.entries ?? []))
      .catch(() => {});
  }, []);

  const usaHist = game.agencies.usa.prestigeHistory;
  const ussrHist = game.agencies.ussr.prestigeHistory;
  const maxPoints = Math.max(20, ...usaHist, ...ussrHist);
  const minPoints = Math.min(0, ...usaHist, ...ussrHist);
  const span = Math.max(1, maxPoints - minPoints);

  const toPolyline = (arr: number[]) =>
    arr
      .map((val, idx) => {
        const x = arr.length <= 1 ? 20 : 20 + (idx / (arr.length - 1)) * 560;
        const y = 125 - ((val - minPoints) / span) * 105;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="space-y-6">
      {/* Prestige Race Chart */}
      <div className="console-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-display font-bold text-base uppercase tracking-wider text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-sky-400" />
            Prestige Race Telemetry (USA vs. USSR)
          </h2>
          <div className="flex items-center gap-4 text-xs font-mono-tabular">
            <span className="flex items-center gap-1.5 text-sky-400">
              <span className="w-3 h-0.5 bg-sky-400 inline-block" />
              {game.agencies.usa.name}: {game.agencies.usa.prestige} PR
            </span>
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-3 h-0.5 bg-emerald-400 inline-block" />
              {game.agencies.ussr.name}: {game.agencies.ussr.prestige} PR
            </span>
          </div>
        </div>

        <svg viewBox="0 0 600 140" className="w-full h-36 bg-slate-950/70 rounded-xl border border-slate-800">
          <line x1="20" y1="20" x2="580" y2="20" stroke="#1e293b" strokeDasharray="3 3" />
          <line x1="20" y1="72" x2="580" y2="72" stroke="#1e293b" strokeDasharray="3 3" />
          <line x1="20" y1="125" x2="580" y2="125" stroke="#334155" />
          <polyline fill="none" stroke="#38bdf8" strokeWidth="2.5" points={toPolyline(usaHist)} />
          <polyline fill="none" stroke="#34d399" strokeWidth="2.5" points={toPolyline(ussrHist)} />
        </svg>
      </div>

      {/* Mission Patch Wall + History + News */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 console-panel rounded-2xl p-5">
          <h2 className="font-display font-bold text-base uppercase tracking-wider text-white flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-sky-400" />
            Flight History &amp; Mission Patch Wall ({game.history.length})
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
                  <div className="flex items-center gap-3">
                    <MissionPatchSvg
                      missionId={h.missionId}
                      missionName={h.missionName}
                      agency={h.agency}
                      outcome={h.outcome}
                    />
                    <div>
                      <div className="text-[11px] font-mono-tabular text-slate-400 uppercase">
                        {h.season} {h.year} • {h.agency}
                      </div>
                      <div className="font-display font-bold text-sm text-white">{h.missionName}</div>
                      {h.milestonesClaimed.length > 0 && (
                        <div className="text-xs text-amber-300 mt-0.5">{h.milestonesClaimed.join(' • ')}</div>
                      )}
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular shrink-0">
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
                    <button
                      onClick={() => {
                        audioManager.playClick();
                        const ag = game.agencies[h.agency];
                        setEdition({
                          agency: h.agency,
                          agencyName: ag.name,
                          year: h.year,
                          season: h.season,
                          headline:
                            h.outcome === 'catastrophe'
                              ? `TRAGEDY ON ${h.missionName.toUpperCase()}`
                              : h.milestonesClaimed.length > 0
                                ? `${ag.name.toUpperCase()} CLAIMS ${h.milestonesClaimed[0].toUpperCase()}!`
                                : `${ag.name.toUpperCase()} COMPLETES ${h.missionName.toUpperCase()}`,
                          subhead: `Archival Front Page from ${h.season.toUpperCase()} ${h.year}.`,
                          body: `${ag.name} conducted ${h.missionName} with outcome: ${h.outcome.toUpperCase()}. Prestige impact: ${h.prestigeDelta >= 0 ? '+' : ''}${h.prestigeDelta} PR.${h.crewNames.length > 0 ? ` Flight Crew: ${h.crewNames.join(', ')}.` : ''}`,
                          missionName: h.missionName,
                          prestigeDelta: h.prestigeDelta,
                          milestones: h.milestonesClaimed,
                          isTragedy: h.outcome === 'catastrophe',
                          isLunar: h.missionName.toLowerCase().includes('lunar'),
                          isManned: h.crewNames.length > 0,
                        });
                      }}
                      className="mt-1.5 text-[11px] text-amber-300 hover:text-amber-200 underline cursor-pointer"
                    >
                      Front Page
                    </button>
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

      {/* HomeLab Hall of Fame Leaderboard */}
      <div className="console-panel rounded-2xl p-5">
        <h2 className="font-display font-bold text-base uppercase tracking-wider text-white flex items-center gap-2 mb-3">
          <Trophy className="w-4 h-4 text-amber-400" />
          HomeLab Hall of Fame Leaderboard
        </h2>
        {hof.length === 0 ? (
          <p className="text-xs text-slate-400">
            No completed campaigns recorded yet. Land on the Moon (or Mars!) to enshrine your agency on devbox3.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {hof.slice(0, 6).map((entry, idx) => (
              <div key={entry.id} className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-mono-tabular text-amber-400">
                    #{idx + 1} • {entry.season.toUpperCase()} {entry.year}
                  </div>
                  <div className="font-display font-bold text-sm text-white">
                    {entry.agencyName} ({entry.directorName})
                  </div>
                  <div className="text-[11px] text-slate-400 truncate max-w-52">{entry.endReason}</div>
                </div>
                <div className="font-mono-tabular text-sm font-bold text-emerald-400">{entry.prestige} PR</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <NewspaperModal edition={edition} onClose={() => setEdition(null)} />
    </div>
  );
}
