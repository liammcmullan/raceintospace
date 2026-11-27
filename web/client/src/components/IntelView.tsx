import { Eye, ShieldAlert, Crosshair, FileText } from 'lucide-react';
import type { IntelPosture } from '@ris/engine';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';

const POSTURES: Array<{ id: IntelPosture; label: string; desc: string }> = [
  { id: 'recon', label: 'Reconnaissance', desc: 'Tighter ±4% estimates on rival hardware & next launch.' },
  { id: 'counter', label: 'Counter-Intel', desc: 'Hardens your R&D against foreign leaks & sabotage.' },
  { id: 'covert', label: 'Covert Ops', desc: '+12% success chance on Tech Theft & Sabotage missions.' },
];

export function IntelView() {
  const { game, updateIntelPolicy, runCovertOp } = useGameStore();
  const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
  const player = game.agencies[actingId];
  const agencyLabel = player.id === 'usa' ? 'CIA Directorate of Science & Tech' : 'KGB First Chief Directorate';
  const reports = game.intelReports ?? [];

  const postureBonus = player.intelPosture === 'covert' ? 12 : 0;
  const budgetBonus = Math.min(15, player.intelBudget * 2);
  const theftChance = Math.min(88, 58 + postureBonus + budgetBonus);
  const sabotageChance = Math.min(88, 48 + postureBonus + budgetBonus);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left: Intel Policy & Covert Ops */}
      <div className="xl:col-span-5 space-y-5">
        <div className="console-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <span className="text-[11px] font-mono-tabular text-amber-400 uppercase tracking-widest">
                Top Secret // Eyes Only
              </span>
              <h2 className="font-display font-bold text-lg text-white uppercase">{agencyLabel}</h2>
            </div>
            <Eye className="w-6 h-6 text-amber-400" />
          </div>

          {/* Seasonal Budget Allocation */}
          <div>
            <div className="flex items-center justify-between text-xs font-mono-tabular mb-1.5">
              <span className="text-slate-300 uppercase">Seasonal Intel Budget</span>
              <span className="text-amber-300 font-bold">{player.intelBudget} MB / Season</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              value={player.intelBudget}
              onChange={(e) => updateIntelPolicy(Number(e.target.value), player.intelPosture)}
              className="w-full accent-amber-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono-tabular text-slate-500 mt-0.5">
              <span>0 MB (Dark)</span>
              <span>5 MB (Active)</span>
              <span>10 MB (Full Network)</span>
            </div>
          </div>

          {/* Posture Selector */}
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold block">
              Operational Posture
            </span>
            {POSTURES.map((p) => {
              const active = player.intelPosture === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    audioManager.playClick();
                    updateIntelPolicy(player.intelBudget, p.id);
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="font-display font-bold text-xs uppercase">{p.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{p.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Direct Covert Operations */}
        <div className="console-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-white flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-rose-400" />
              Direct Covert Operations
            </h3>
            <span className="text-[11px] font-mono-tabular text-slate-400">1 Op / Season</span>
          </div>
          <p className="text-xs text-slate-400">
            High-stakes clandestine actions. Failure triggers a diplomatic scandal (-4 Prestige).
          </p>

          <button
            onClick={() => {
              audioManager.playQuindar();
              runCovertOp('tech_theft');
            }}
            disabled={player.covertUsedThisSeason || player.budget < 6}
            className="w-full p-3.5 rounded-xl bg-slate-950 hover:bg-sky-500/15 border border-sky-500/40 disabled:opacity-40 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-bold text-sky-300">
              <span>ACQUIRE RIVAL BLUEPRINTS (6 MB)</span>
              <span className="font-mono-tabular">{theftChance}% Chance</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Boosts one of your active hardware programs by up to +6% Safety Factor.
            </div>
          </button>

          <button
            onClick={() => {
              audioManager.playQuindar();
              runCovertOp('sabotage');
            }}
            disabled={player.covertUsedThisSeason || player.budget < 8}
            className="w-full p-3.5 rounded-xl bg-slate-950 hover:bg-rose-500/15 border border-rose-500/40 disabled:opacity-40 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-bold text-rose-300">
              <span>SABOTAGE RIVAL HARDWARE (8 MB)</span>
              <span className="font-mono-tabular">{sabotageChance}% Chance</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Degrades a rival active rocket or capsule by -8% Safety Factor.
            </div>
          </button>
        </div>
      </div>

      {/* Right: Classified Intelligence Dossiers */}
      <div className="xl:col-span-7 console-panel rounded-2xl p-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <h3 className="font-display font-bold text-base uppercase tracking-wider text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-400" />
            Intelligence Dossiers ({reports.length})
          </h3>
          <span className="text-xs font-mono-tabular text-slate-400">
            Rival AI: <strong className="text-amber-300 uppercase">{game.settings.aiPersonality.replace('_', ' ')}</strong>
          </span>
        </div>

        <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
          {reports.map((rep) => (
            <div
              key={rep.id}
              className="p-4 rounded-xl bg-slate-950/85 border border-slate-800 space-y-2.5"
            >
              <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold">
                  {rep.source} • {rep.category.toUpperCase()}
                </span>
                <span className="text-slate-400 uppercase">
                  {rep.season} {rep.year}
                </span>
              </div>

              <div className="font-display font-bold text-sm text-white">{rep.headline}</div>
              <p className="text-xs text-slate-300 leading-relaxed">{rep.details}</p>

              {rep.rivalTopHardware && rep.rivalTopHardware.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-tabular text-[11px]">
                  {rep.rivalTopHardware.map((hw, i) => (
                    <div key={i} className="p-2 rounded bg-slate-900/90 border border-slate-800">
                      <div className="text-slate-400 truncate">{hw.name}</div>
                      <div className="text-amber-300 font-bold">{hw.safetyRange}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {reports.length === 0 && (
            <div className="py-12 text-center text-slate-500 text-sm flex flex-col items-center gap-2">
              <ShieldAlert className="w-6 h-6" />
              <span>No dossiers filed yet. Allocate Recon budget and end the season.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
