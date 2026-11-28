import { AlertTriangle, FastForward, Rocket, FlaskConical, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';

export interface ReadinessWarning {
  id: string;
  label: string;
  actionLabel: string;
  targetTab: 'vab' | 'rd' | 'spaceport';
}

interface Props {
  open: boolean;
  warnings: ReadinessWarning[];
  onClose: () => void;
  onConfirmEnd: () => void;
}

export function PreTurnChecklistModal({ open, warnings, onClose, onConfirmEnd }: Props) {
  const { setActiveTab, game } = useGameStore();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="console-panel w-full max-w-md rounded-2xl p-6 space-y-4 border border-amber-400/45"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="font-display font-bold text-base uppercase tracking-wider text-white">
              Pre-Turn Readiness Check
            </h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300">
          Before advancing past <strong>{game.season.toUpperCase()} {game.year}</strong>, Flight Control flagged {warnings.length} item{warnings.length > 1 ? 's' : ''}:
        </p>

        <div className="space-y-2">
          {warnings.map((w) => (
            <div
              key={w.id}
              className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-between gap-3"
            >
              <span className="text-xs text-amber-100">{w.label}</span>
              <button
                onClick={() => {
                  audioManager.playClick();
                  setActiveTab(w.targetTab);
                  onClose();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-sky-500 hover:text-slate-950 text-sky-300 text-[11px] font-bold shrink-0 flex items-center gap-1 cursor-pointer"
              >
                {w.targetTab === 'rd' ? <FlaskConical className="w-3 h-3" /> : <Rocket className="w-3 h-3" />}
                {w.actionLabel}
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            onClick={() => {
              audioManager.playClick();
              onClose();
            }}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
          >
            Stay in Turn
          </button>
          <button
            onClick={() => {
              audioManager.playQuindar();
              onConfirmEnd();
            }}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <span>Proceed Anyway</span>
            <FastForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
