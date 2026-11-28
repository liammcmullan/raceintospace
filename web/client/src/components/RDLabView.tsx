import { useState } from 'react';
import { FlaskConical, ShoppingCart, Lock, CheckCircle2 } from 'lucide-react';
import { DOCTRINES, type HardwareCategory } from '@ris/engine';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';
import { HardwareBlueprintSvg } from './HardwareBlueprintSvg';

const CATEGORIES: Array<{ id: HardwareCategory; label: string }> = [
  { id: 'probe', label: 'Probes & Satellites' },
  { id: 'rocket', label: 'Rockets & Boosters' },
  { id: 'manned', label: 'Capsules & Landers' },
  { id: 'misc', label: 'EVA, Docking & Kickers' },
];

export function RDLabView() {
  const { game, buyHardware, runRD } = useGameStore();
  const [cat, setCat] = useState<HardwareCategory>('probe');
  const [teamsByHw, setTeamsByHw] = useState<Record<string, number>>({});

  const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
  const player = game.agencies[actingId];
  const doc = DOCTRINES[player.doctrine];
  const items = player.hardware.filter((h) => h.category === cat);

  return (
    <div className="space-y-5">
      {/* Category Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                audioManager.playClick();
                setCat(c.id);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-display font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                cat === c.id
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="font-mono-tabular text-xs text-slate-400">
          Passive R&amp;D: <strong className="text-emerald-300">+1–2% / Season</strong> • Max Active Teams:{' '}
          <strong className="text-amber-300">{doc.maxRdTeams}</strong>
        </div>
      </div>

      {/* Hardware Blueprint Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {items.map((hw) => {
          const remainingTeams = doc.maxRdTeams - hw.rdTeamsThisSeason;
          const selectedTeams = Math.min(remainingTeams, teamsByHw[hw.id] ?? Math.min(2, remainingTeams));
          const rdTotalCost = selectedTeams * hw.rdCost;
          const available = hw.inventory - hw.allocated;

          return (
            <div key={hw.id} className="console-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <HardwareBlueprintSvg hw={hw} agency={player.id} />
                    <div>
                      <span className="font-mono-tabular text-[11px] text-sky-400">{hw.code}</span>
                      <h3 className="font-display font-bold text-lg text-white leading-tight">{hw.name}</h3>
                    </div>
                  </div>
                  {hw.unlocked ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-mono-tabular">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Stock: {available}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 text-xs font-mono-tabular">
                      <Lock className="w-3 h-3" />
                      Locked
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{hw.description}</p>

                {/* Specs Strip */}
                <div className="mt-4 grid grid-cols-3 gap-2 font-mono-tabular text-xs">
                  <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">
                      {hw.category === 'rocket' ? 'MAX PAYLOAD' : 'WEIGHT'}
                    </span>
                    <span className="text-slate-200 font-semibold">
                      {hw.category === 'rocket' ? `${hw.maxPayload} kg` : `${hw.unitWeight} kg`}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">UNIT COST</span>
                    <span className="text-emerald-300 font-semibold">{hw.unitCost} MB</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">R&amp;D / TEAM</span>
                    <span className="text-amber-300 font-semibold">{hw.rdCost} MB</span>
                  </div>
                </div>

                {/* Safety Progress Bar + Reliability History Sparkline */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-mono-tabular mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-300">Safety Factor</span>
                      {hw.safetyHistory.length > 1 && (
                        <svg viewBox="0 0 60 16" className="w-14 h-4 overflow-visible" aria-label="Safety trend">
                          <polyline
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth="1.6"
                            points={hw.safetyHistory
                              .slice(-10)
                              .map((val, idx, arr) => {
                                const x = (idx / Math.max(1, arr.length - 1)) * 58 + 1;
                                const y = 15 - (val / 100) * 14;
                                return `${x.toFixed(1)},${y.toFixed(1)}`;
                              })
                              .join(' ')}
                          />
                        </svg>
                      )}
                    </div>
                    <span>
                      <strong
                        className={
                          hw.safety >= 75
                            ? 'text-emerald-400'
                            : hw.safety >= 50
                              ? 'text-amber-300'
                              : 'text-rose-400'
                        }
                      >
                        {hw.safety}%
                      </strong>
                      <span className="text-slate-500"> / R&amp;D {hw.maxRD}% / Max {hw.maxSafety}%</span>
                    </span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                    {/* Max R&D marker */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-amber-400/70 z-10"
                      style={{ left: `${hw.maxRD}%` }}
                      title={`Max R&D Cap: ${hw.maxRD}%`}
                    />
                    <div
                      className={`h-full transition-all duration-500 ${
                        hw.safety >= 75
                          ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                          : hw.safety >= 50
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                            : 'bg-gradient-to-r from-rose-500 to-amber-500'
                      }`}
                      style={{ width: `${hw.safety}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              {!hw.unlocked ? (
                <button
                  onClick={() => {
                    audioManager.playClick();
                    buyHardware(hw.id);
                  }}
                  disabled={player.budget < hw.initCost}
                  className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Start Program ({hw.initCost} MB — Includes 1 Unit)
                </button>
              ) : (
                <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                  {/* R&D Controls */}
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedTeams}
                      onChange={(e) =>
                        setTeamsByHw((prev) => ({ ...prev, [hw.id]: Number(e.target.value) }))
                      }
                      disabled={remainingTeams <= 0 || hw.safety >= hw.maxRD}
                      className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono-tabular text-white"
                    >
                      {Array.from({ length: Math.max(1, remainingTeams) }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Team' : 'Teams'} ({n * hw.rdCost} MB)
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => {
                        audioManager.playClick();
                        runRD(hw.id, selectedTeams);
                      }}
                      disabled={
                        remainingTeams <= 0 ||
                        hw.safety >= hw.maxRD ||
                        player.budget < rdTotalCost
                      }
                      className="flex-1 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-bold text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      {hw.safety >= hw.maxRD ? 'Max R&D' : 'Research'}
                    </button>
                  </div>

                  {/* Buy Unit */}
                  <button
                    onClick={() => {
                      audioManager.playClick();
                      buyHardware(hw.id);
                    }}
                    disabled={player.budget < hw.unitCost}
                    className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5 text-emerald-400" />
                    Purchase +1 Unit ({hw.unitCost} MB)
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
