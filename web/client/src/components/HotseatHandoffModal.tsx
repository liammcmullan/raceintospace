import { Shield, ArrowRight } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';

export function HotseatHandoffModal() {
  const { game, confirmHandoff } = useGameStore();
  if (game.settings.playMode !== 'hotseat' || !game.hotseatAwaitingHandoff) return null;

  const nextAgency = game.agencies[game.activePlayer];
  const isUS = nextAgency.id === 'usa';

  return (
    <div className="fixed inset-0 z-50 bg-[#050811] flex items-center justify-center p-6">
      <div className="console-panel max-w-md w-full rounded-2xl p-8 text-center space-y-5 border border-amber-400/40">
        <div
          className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center border ${
            isUS
              ? 'bg-sky-500/15 border-sky-400/50 text-sky-300'
              : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
          }`}
        >
          <Shield className="w-8 h-8" />
        </div>

        <div>
          <div className="font-mono-tabular text-xs uppercase tracking-widest text-amber-400">
            Classified Turn Handoff • {game.season.toUpperCase()} {game.year}
          </div>
          <h2 className="font-display font-bold text-2xl text-white mt-1 uppercase">
            {nextAgency.name} Command Ready
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Pass controls to the <strong>{isUS ? 'United States' : 'Soviet Union'}</strong> Flight Director before revealing VAB, R&amp;D, and Intelligence screens.
          </p>
        </div>

        <button
          onClick={() => {
            audioManager.playQuindar();
            confirmHandoff();
          }}
          className={`w-full py-3 rounded-xl font-display font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer ${
            isUS
              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
          }`}
        >
          <span>Assume Command ({nextAgency.name})</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
