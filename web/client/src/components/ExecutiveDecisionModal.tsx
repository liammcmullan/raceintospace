import { FileWarning, ChevronRight } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';

export function ExecutiveDecisionModal() {
  const { game, chooseExecutiveDecision } = useGameStore();
  const decision = game.pendingDecision;

  if (!decision || game.activeMission || game.hotseatAwaitingHandoff) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="console-panel w-full max-w-xl rounded-2xl overflow-hidden border-2 border-amber-400/50 shadow-2xl">
        <div className="px-6 py-4 bg-amber-500/15 border-b border-amber-400/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileWarning className="w-5 h-5 text-amber-400" />
            <span className="font-mono-tabular text-xs uppercase tracking-[0.2em] text-amber-300 font-bold">
              {decision.source} • {decision.season.toUpperCase()} {decision.year}
            </span>
          </div>
          <span className="text-[10px] font-mono-tabular px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 uppercase">
            Director Decision Required
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <h2 className="font-display font-bold text-xl text-white uppercase tracking-wide">
              {decision.headline}
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">{decision.body}</p>
          </div>

          <div className="space-y-3">
            {decision.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  audioManager.playQuindar();
                  chooseExecutiveDecision(opt.id);
                }}
                className="w-full p-4 rounded-xl bg-slate-950/90 hover:bg-sky-500/15 border border-slate-700 hover:border-sky-400 text-left transition-all flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div>
                  <div className="font-display font-bold text-sm text-white group-hover:text-sky-200 uppercase">
                    {opt.label}
                  </div>
                  <div className="text-xs font-mono-tabular text-amber-300 mt-1">{opt.effectSummary}</div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-sky-300 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
