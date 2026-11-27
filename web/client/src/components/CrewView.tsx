import { UserPlus, GraduationCap, Award } from 'lucide-react';
import type { SkillKey } from '@ris/engine';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';

const SKILLS: Array<{ key: SkillKey; label: string }> = [
  { key: 'capsule', label: 'CAP' },
  { key: 'lunar', label: 'LM' },
  { key: 'eva', label: 'EVA' },
  { key: 'docking', label: 'DOC' },
  { key: 'endurance', label: 'END' },
];

export function CrewView() {
  const { game, recruitCrew, trainCrew } = useGameStore();
  const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
  const player = game.agencies[actingId];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-white uppercase tracking-wider">
            {player.id === 'usa' ? 'Astronaut Corps' : 'Cosmonaut Detachment'}
          </h2>
          <p className="text-xs text-slate-400">
            Train specialists (+1 skill next season for 3 MB) or recruit the next historical class (5 MB).
          </p>
        </div>

        <button
          onClick={() => {
            audioManager.playClick();
            recruitCrew();
          }}
          disabled={player.budget < 5 || player.nextRecruitGroup > 5}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Recruit Group {player.nextRecruitGroup} (5 MB)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {player.astronauts.map((a) => (
          <div key={a.id} className="console-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-white">{a.name}</h3>
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  Group {a.group} • {a.missionsFlown} Flights • Morale {a.morale}%
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono-tabular uppercase font-bold ${
                  a.status === 'active'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : a.status === 'assigned'
                      ? 'bg-sky-500/20 text-sky-300'
                      : a.status === 'training'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {a.status}
              </span>
            </div>

            {/* Veteran Perks */}
            {a.perks.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {a.perks.map((perk) => (
                  <span
                    key={perk}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[10px] font-semibold"
                    title={
                      perk === 'Steely-Eyed Missile Man'
                        ? '+6% Manual Override chance during anomalies'
                        : perk === 'Orbital Ace'
                          ? '+4% EVA & Docking step safety'
                          : perk === 'National Hero'
                            ? '+2 bonus Prestige on successful flights'
                            : '+5% Lunar Descent & Ascent safety'
                    }
                  >
                    <Award className="w-3 h-3 text-amber-400" />
                    {perk}
                  </span>
                ))}
              </div>
            )}

            {/* 5 Skill Bars */}
            <div className="space-y-1.5 font-mono-tabular text-xs">
              {SKILLS.map((s) => (
                <div key={s.key} className="flex items-center gap-2">
                  <span className="w-8 text-slate-400 text-[11px]">{s.label}</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-cyan-300"
                      style={{ width: `${(a.skills[s.key] / 4) * 100}%` }}
                    />
                  </div>
                  <span className="w-4 text-right text-slate-200">{a.skills[s.key]}</span>
                  {a.status === 'active' && a.skills[s.key] < 4 && (
                    <button
                      onClick={() => {
                        audioManager.playClick();
                        trainCrew(a.id, s.key);
                      }}
                      disabled={player.budget < 3}
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-30 text-[10px] cursor-pointer"
                      title={`Train ${s.label} (+1 next season, 3 MB)`}
                    >
                      <GraduationCap className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
