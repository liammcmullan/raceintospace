import { Rocket, X, ShieldCheck, Calendar, Tag } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';

export function AboutModal() {
  const { aboutOpen, setAboutOpen } = useGameStore();
  if (!aboutOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={() => setAboutOpen(false)}
    >
      <div
        className="console-panel w-full max-w-md rounded-2xl p-6 text-slate-100 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400">
              <Rocket className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold tracking-wide text-white">
                Race Into Space: Mission Control
              </h2>
              <p className="text-xs uppercase tracking-widest text-sky-400 font-semibold">
                Modern Web Strategy Edition
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audioManager.playClick();
              setAboutOpen(false);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close About dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed mb-5">
          A modern widescreen reimagining of the Cold War Space Race with transparent telemetry,
          interactive Flight Director anomaly calls, Agency Doctrines, and adaptive Web Audio.
        </p>

        <div className="space-y-2.5 bg-slate-950/70 border border-slate-800 rounded-xl p-4 font-mono-tabular text-sm">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-400">
              <Tag className="w-4 h-4 text-sky-400" />
              Version
            </span>
            <span className="text-white font-semibold">v{__APP_VERSION__}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-400">
              <Calendar className="w-4 h-4 text-amber-400" />
              Build Date
            </span>
            <span className="text-white font-semibold">{__BUILD_DATE__}</span>
          </div>
          <div className="pt-2.5 mt-2.5 border-t border-slate-800 flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Attribution
            </span>
            <span className="text-emerald-300 font-semibold">A LIam&apos;s HomeLab App</span>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={() => {
              audioManager.playClick();
              setAboutOpen(false);
            }}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
