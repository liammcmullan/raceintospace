import { useEffect } from 'react';
import { FlaskConical, Rocket, Users, Map, Newspaper, Radio, Play } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';

export function SpaceportView() {
  const { game, setActiveTab, launchPad } = useGameStore();
  const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
  const player = game.agencies[actingId];
  const isUS = player.id === 'usa';
  const isFall = game.season === 'fall';

  const unlockedCount = player.hardware.filter((h) => h.unlocked).length;
  const activeCrew = player.astronauts.filter((a) => a.status === 'active').length;
  const scheduledPads = player.pads.filter((p) => p.scheduledMission !== null);

  useEffect(() => {
    audioManager.startSpaceportAmbience(player.id, scheduledPads.length > 0);
    return () => audioManager.stopSpaceportAmbience();
  }, [player.id, scheduledPads.length]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Main Widescreen Interactive Spaceport Canvas/SVG */}
      <div className="xl:col-span-8 console-panel rounded-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-white tracking-wider uppercase text-sm">
              {isUS ? 'Cape Canaveral Launch Complex' : 'Baikonur Cosmodrome — Site 1'}
            </h2>
            <p className="text-xs text-slate-400">
              Select any facility to enter, or launch scheduled rockets directly from active pads.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono-tabular font-bold uppercase border ${
                isFall
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                  : 'bg-sky-500/15 border-sky-400/40 text-sky-300'
              }`}
            >
              {isFall ? `FALL ${game.year} • AUTUMN DUSK` : `SPRING ${game.year} • CLEAR DAWN`}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-emerald-400">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              NOMINAL
            </span>
          </div>
        </div>

        {/* Illustrated Vector Spaceport Scene */}
        <div className="relative h-[430px] w-full overflow-hidden select-none">
          {/* Stars & Moon */}
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 900 430" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isFall ? '#1b0e1f' : isUS ? '#07152c' : '#0a1224'} />
                <stop offset="55%" stopColor={isFall ? '#4c2432' : isUS ? '#143357' : '#1b2b42'} />
                <stop offset="100%" stopColor={isFall ? '#9c4b2b' : isUS ? '#23516e' : '#2d404f'} />
              </linearGradient>
              <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isFall ? '#33221c' : isUS ? '#193036' : '#232824'} />
                <stop offset="100%" stopColor={isFall ? '#140c0b' : '#0c141d'} />
              </linearGradient>
            </defs>
            <rect width="900" height="430" fill="url(#sky)" />

            {/* Seasonal Atmospheric Clouds / Sunset Band (Drifting) */}
            {isFall ? (
              <g opacity="0.34" className="animate-cloud-slow">
                <ellipse cx="240" cy="215" rx="140" ry="18" fill="#fb923c" />
                <ellipse cx="640" cy="235" rx="180" ry="22" fill="#f97316" />
              </g>
            ) : (
              <g opacity="0.2" className="animate-cloud-slow">
                <ellipse cx="290" cy="180" rx="120" ry="14" fill="#bae6fd" />
                <ellipse cx="660" cy="195" rx="150" ry="16" fill="#7dd3fc" />
              </g>
            )}

            {/* High-Altitude Recon Jet / Satellite Flyby */}
            <g className="animate-jet">
              <line x1="0" y1="118" x2="36" y2="118" stroke="#e2e8f0" strokeOpacity="0.4" strokeWidth="1.5" />
              <polygon points="36,115 46,118 36,121" fill="#f8fafc" />
            </g>

            {/* Starfield */}
            {[
              [80, 42], [160, 28], [240, 68], [320, 35], [470, 52],
              [590, 24], [710, 60], [820, 38], [640, 88], [130, 96],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={i % 3 === 0 ? 1.6 : 1.1} fill={isFall ? '#fde68a' : '#e2e8f0'} opacity="0.7" />
            ))}

            {/* Glowing Moon (Silver in Spring, Harvest Gold in Fall) */}
            <circle cx="775" cy="82" r="34" fill={isFall ? '#fcd34d' : '#f8fafc'} opacity="0.92" />
            <circle cx="765" cy="74" r="7" fill={isFall ? '#d97706' : '#cbd5e1'} opacity="0.5" />
            <circle cx="786" cy="92" r="9" fill={isFall ? '#d97706' : '#cbd5e1'} opacity="0.4" />

            {/* Distant Horizon & Ocean / Steppe */}
            <rect y="270" width="900" height="160" fill="url(#ground)" />
            <line x1="0" y1="270" x2="900" y2="270" stroke={isFall ? '#fb923c' : '#38bdf8'} strokeOpacity="0.35" strokeWidth="1.5" />

            {/* Crawlerway Road + Animated Crawler-Transporter */}
            <path d="M 210 350 L 660 295" stroke="#475569" strokeWidth="14" strokeLinecap="round" opacity="0.5" />
            <path d="M 210 350 L 660 295" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="8 8" opacity="0.45" />
            {scheduledPads.length > 0 && (
              <g className="animate-crawler">
                <rect x="255" y="330" width="28" height="10" rx="2" fill="#f59e0b" stroke="#0f172a" strokeWidth="1" />
                <circle cx="261" cy="342" r="3" fill="#1e293b" />
                <circle cx="277" cy="342" r="3" fill="#1e293b" />
              </g>
            )}

            {/* Era Evolution: Deep Space Tracking Dish (1966+) */}
            {game.year >= 1966 && (
              <g transform="translate(525, 226)">
                <line x1="20" y1="44" x2="20" y2="24" stroke="#94a3b8" strokeWidth="3" />
                <path d="M 4 14 Q 20 32 36 14" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                <line x1="20" y1="22" x2="24" y2="8" stroke="#e2e8f0" strokeWidth="1.5" />
                <circle cx="24" cy="8" r="2" fill="#38bdf8" className="animate-pulse" />
              </g>
            )}

            {/* Era Evolution: VAB High-Bay Expansion (1962+) & Floodlights */}
            {game.year >= 1962 && (
              <g opacity="0.18">
                <polygon points="629,295 595,120 665,120" fill="#fde68a" />
              </g>
            )}

            {/* VAB Building Silhouette + Blinking Roof Beacon */}
            <g transform="translate(105, 215)">
              <rect x="0" y="0" width="115" height="125" rx="4" fill="#1e293b" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.5" />
              <rect x="14" y="18" width="22" height="92" fill="#0f172a" stroke="#334155" />
              <rect x="46" y="18" width="22" height="92" fill="#0f172a" stroke="#334155" />
              <rect x="78" y="18" width="22" height="92" fill="#0f172a" stroke="#334155" />
              <rect x="0" y="0" width="115" height="10" fill={isUS ? '#0284c7' : '#059669'} opacity="0.8" />
              <line x1="102" y1="0" x2="102" y2="-16" stroke="#94a3b8" strokeWidth="1.5" />
              <circle cx="102" cy="-16" r="3" fill="#ef4444" className="animate-pulse" />
            </g>

            {/* R&D Lab Dome */}
            <g transform="translate(275, 290)">
              <rect x="0" y="25" width="120" height="52" rx="4" fill="#1e293b" stroke="#94a3b8" strokeOpacity="0.35" />
              <path d="M 18 25 A 42 32 0 0 1 102 25 Z" fill="#0f172a" stroke="#38bdf8" strokeOpacity="0.5" />
              <rect x="16" y="42" width="18" height="10" fill="#38bdf8" opacity="0.65" />
              <rect x="44" y="42" width="18" height="10" fill="#38bdf8" opacity="0.65" />
              <rect x="72" y="42" width="18" height="10" fill="#f59e0b" opacity="0.7" />
            </g>

            {/* Astronaut Training Complex */}
            <g transform="translate(450, 315)">
              <rect x="0" y="12" width="110" height="46" rx="4" fill="#1e293b" stroke="#94a3b8" strokeOpacity="0.35" />
              <circle cx="88" cy="12" r="16" fill="#0f172a" stroke="#34d399" strokeOpacity="0.55" />
            </g>

            {/* Launch Pads A, B, C */}
            {player.pads.map((pad, idx) => {
              const x = 620 + idx * 82;
              const y = 215 + idx * 14;
              const hasRocket = pad.scheduledMission !== null;
              return (
                <g key={pad.index} transform={`translate(${x}, ${y})`} opacity={pad.built ? 1 : 0.35}>
                  {/* Concrete Pad */}
                  <polygon points="-24,78 44,78 54,92 -34,92" fill="#334155" stroke="#64748b" />
                  {/* Gantry Tower */}
                  <rect x="20" y="0" width="14" height="78" fill="none" stroke={hasRocket ? '#f59e0b' : '#64748b'} strokeWidth="2" />
                  <line x1="20" y1="20" x2="34" y2="20" stroke="#64748b" />
                  <line x1="20" y1="40" x2="34" y2="40" stroke="#64748b" />
                  <line x1="20" y1="60" x2="34" y2="60" stroke="#64748b" />
                  {/* Rocket on Pad if scheduled + LOX Vent Steam */}
                  {hasRocket && (
                    <g>
                      <circle cx="18" cy="48" r="5" fill="#e2e8f0" className="animate-steam" />
                      <circle cx="2" cy="60" r="4" fill="#bae6fd" className="animate-steam" />
                      <rect x="4" y="16" width="10" height="60" rx="2" fill="#f8fafc" />
                      <polygon points="4,16 9,2 14,16" fill="#ef4444" />
                      <circle cx="9" cy="76" r="6" fill="#f59e0b" opacity="0.7" />
                      <circle cx="27" cy="-2" r="2.5" fill="#ef4444" className="animate-pulse" />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Animated Radar Sweep Indicator */}
          <div className="absolute top-4 left-4 w-16 h-16 rounded-full border border-emerald-400/35 bg-emerald-950/40 overflow-hidden flex items-center justify-center">
            <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400/60 to-emerald-300 animate-radar" />
            <div className="absolute w-1.5 h-1.5 rounded-full bg-emerald-400" />
          </div>

          {/* Interactive Floating Facility Pills */}
          <button
            onClick={() => {
              audioManager.playClick();
              setActiveTab('vab');
            }}
            className="absolute left-[10%] top-[44%] px-3 py-2 rounded-xl bg-slate-950/90 border border-sky-400/50 hover:border-sky-300 hover:scale-105 transition-all text-left shadow-xl cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-sky-300 text-xs font-display font-bold uppercase">
              <Rocket className="w-3.5 h-3.5" />
              VAB &amp; Pads
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-300">
              {scheduledPads.length} Ready to Launch
            </div>
          </button>

          <button
            onClick={() => {
              audioManager.playClick();
              setActiveTab('rd');
            }}
            className="absolute left-[31%] top-[62%] px-3 py-2 rounded-xl bg-slate-950/90 border border-amber-400/50 hover:border-amber-300 hover:scale-105 transition-all text-left shadow-xl cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-amber-300 text-xs font-display font-bold uppercase">
              <FlaskConical className="w-3.5 h-3.5" />
              R&amp;D Lab
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-300">
              {unlockedCount} Active Programs
            </div>
          </button>

          <button
            onClick={() => {
              audioManager.playClick();
              setActiveTab('crew');
            }}
            className="absolute left-[50%] top-[71%] px-3 py-2 rounded-xl bg-slate-950/90 border border-emerald-400/50 hover:border-emerald-300 hover:scale-105 transition-all text-left shadow-xl cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-display font-bold uppercase">
              <Users className="w-3.5 h-3.5" />
              Astronaut Complex
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-300">
              {activeCrew} Flight-Ready
            </div>
          </button>

          <button
            onClick={() => {
              audioManager.playClick();
              setActiveTab('missions');
            }}
            className="absolute right-[5%] top-[14%] px-3 py-2 rounded-xl bg-slate-950/90 border border-cyan-400/50 hover:border-cyan-300 hover:scale-105 transition-all text-left shadow-xl cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-cyan-300 text-xs font-display font-bold uppercase">
              <Map className="w-3.5 h-3.5" />
              Lunar Roadmap
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-300">
              {game.milestones.filter((m) => m.claimedByFirst === player.id).length} Firsts Claimed
            </div>
          </button>
        </div>
      </div>

      {/* Right Column: Launch Queue & Seasonal Briefing */}
      <div className="xl:col-span-4 space-y-5">
        {/* Scheduled Launches Card */}
        <div className="console-panel rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-white">
              Active Launch Pads
            </h3>
            <button
              onClick={() => {
                audioManager.playClick();
                setActiveTab('vab');
              }}
              className="text-xs text-sky-400 hover:text-sky-300 cursor-pointer"
            >
              Configure VAB →
            </button>
          </div>

          <div className="space-y-2.5">
            {player.pads.map((pad) => (
              <div
                key={pad.index}
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-mono-tabular text-slate-400">{pad.name}</div>
                  {!pad.built ? (
                    <div className="text-xs text-slate-500">Unbuilt ({pad.buildCost} MB)</div>
                  ) : pad.scheduledMission ? (
                    <div className="text-sm font-semibold text-amber-300">
                      {pad.scheduledMission.missionName}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400">Standby — No rocket assigned</div>
                  )}
                </div>

                {pad.scheduledMission && (
                  <button
                    onClick={() => {
                      audioManager.playSfxFile('vthrust');
                      launchPad(pad.index);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs uppercase cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Launch
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Latest News Briefing */}
        <div className="console-panel rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-white flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-amber-400" />
              Latest Wire Briefing
            </h3>
            <button
              onClick={() => {
                audioManager.playClick();
                setActiveTab('museum');
              }}
              className="text-xs text-sky-400 hover:text-sky-300 cursor-pointer"
            >
              Archive →
            </button>
          </div>
          <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
            {game.news.slice(0, 4).map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                <div className="text-[10px] font-mono-tabular text-amber-400 uppercase">
                  {item.season} {item.year}
                </div>
                <div className="font-editorial font-bold text-sm text-white mt-0.5">{item.headline}</div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
