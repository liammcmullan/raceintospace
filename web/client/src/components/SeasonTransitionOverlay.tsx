import { useEffect, useRef, useState } from 'react';
import { Sun, Sunset, Calendar } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function SeasonTransitionOverlay() {
  const { game, started } = useGameStore();
  const prevTurnRef = useRef(game.turnNumber);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!started) {
      prevTurnRef.current = game.turnNumber;
      return;
    }
    if (game.turnNumber > prevTurnRef.current) {
      prevTurnRef.current = game.turnNumber;
      setVisible(true);
      const t = window.setTimeout(() => setVisible(false), 1800);
      return () => window.clearTimeout(t);
    }
    prevTurnRef.current = game.turnNumber;
  }, [game.turnNumber, started]);

  if (!visible || game.hotseatAwaitingHandoff) return null;

  const isSpring = game.season === 'spring';
  const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
  const player = game.agencies[actingId];

  return (
    <div
      onClick={() => setVisible(false)}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-sm cursor-pointer animate-fade-in"
    >
      <div
        className={`console-panel px-8 py-6 rounded-2xl text-center space-y-2 border-2 max-w-md w-full mx-4 shadow-2xl ${
          isSpring
            ? 'border-sky-400/70 bg-gradient-to-b from-[#0b1f3a] to-[#080f1d]'
            : 'border-amber-400/70 bg-gradient-to-b from-[#331914] to-[#120b0d]'
        }`}
      >
        <div className="flex items-center justify-center gap-2 font-mono-tabular text-xs uppercase tracking-[0.25em]">
          {isSpring ? (
            <>
              <Sun className="w-4 h-4 text-sky-300" />
              <span className="text-sky-300">New Fiscal Year Begins</span>
            </>
          ) : (
            <>
              <Sunset className="w-4 h-4 text-amber-300" />
              <span className="text-amber-300">Autumn Launch Window</span>
            </>
          )}
        </div>

        <div className="font-display font-bold text-3xl sm:text-4xl text-white tracking-wider uppercase flex items-center justify-center gap-3">
          <Calendar className={`w-7 h-7 ${isSpring ? 'text-sky-400' : 'text-amber-400'}`} />
          <span>
            {game.season.toUpperCase()} {game.year}
          </span>
        </div>

        <p className="text-xs font-mono-tabular text-slate-300 pt-1">
          {isSpring
            ? `Annual ${player.id === 'usa' ? 'Congressional' : 'Politburo'} budget approved • Treasury: ${player.budget} MB • +1–2% passive R&D`
            : `6-month baseline R&D (+1–2%) applied to active programs • Prepare launches before ${game.year + 1}`}
        </p>
      </div>
    </div>
  );
}
