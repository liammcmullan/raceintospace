import { useEffect, useState } from 'react';
import { AlertOctagon, CheckCircle2, Radio, Rocket, XCircle, Trophy, Newspaper, Tv, Play, Pause } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';
import { FlightVisualizerCanvas } from './FlightVisualizerCanvas';
import { TelemetryOscilloscope } from './TelemetryOscilloscope';
import { NewspaperModal, type NewspaperEdition } from './NewspaperModal';

export function MissionControlModal() {
  const { game, stepMission, decideAnomaly, closeMissionControl } = useGameStore();
  const active = game.activeMission;
  const [newspaper, setNewspaper] = useState<NewspaperEdition | null>(null);
  const [showArchivalPip, setShowArchivalPip] = useState(true);
  const [autoRun, setAutoRun] = useState(true);
  const [countdown, setCountdown] = useState<number>(3);

  // Reset T-3 countdown whenever a brand-new mission launches
  useEffect(() => {
    if (active && active.results.length === 0 && active.status === 'in_flight') {
      setCountdown(3);
    } else if (!active) {
      setCountdown(0);
    }
  }, [active?.missionId, active?.padIndex, Boolean(active)]);

  // Tick T-3 -> T-2 -> T-1 -> 0 (IGNITION)
  useEffect(() => {
    if (!active || active.status !== 'in_flight' || countdown <= 0) return;
    audioManager.playQuindar();
    const timer = window.setTimeout(() => {
      setCountdown((c) => {
        const next = c - 1;
        if (next === 0) audioManager.playSfxFile('vthrust');
        return next;
      });
    }, 850);
    return () => window.clearTimeout(timer);
  }, [active?.status, countdown]);

  // Auto-Run flight steps cinematically (pauses automatically on Anomaly!)
  useEffect(() => {
    if (!active || !autoRun || countdown > 0 || active.status !== 'in_flight') return;
    const timer = window.setTimeout(() => {
      audioManager.playQuindar();
      stepMission();
    }, 1650);
    return () => window.clearTimeout(timer);
  }, [active, autoRun, countdown, stepMission]);

  useEffect(() => {
    if (!active) return;
    if (active.status === 'in_flight') {
      audioManager.playMusic('liftoff');
    } else if (active.status === 'awaiting_decision') {
      audioManager.playAlarm();
    } else if (active.status === 'completed') {
      audioManager.playMusic(game.winner ? 'ending' : 'success');
    } else if (active.status === 'failed') {
      audioManager.playSfxFile('vcrash');
      audioManager.playMusic('unsucc');
    }
  }, [active?.status, game.winner]);

  if (!active) return null;

  const progressPct =
    active.steps.length > 0
      ? Math.round((active.results.length / active.steps.length) * 100)
      : 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#050811]/95 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="console-panel w-full max-w-5xl rounded-2xl overflow-hidden border border-sky-500/30">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Rocket className="w-6 h-6 text-sky-400" />
            <div>
              <div className="text-[11px] font-mono-tabular uppercase tracking-widest text-amber-400">
                Mission Control Center — Live Flight Telemetry
              </div>
              <h2 className="font-display font-bold text-xl text-white uppercase">
                {active.missionName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                audioManager.playClick();
                setAutoRun((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono-tabular text-[11px] cursor-pointer ${
                autoRun
                  ? 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
              title="Automatically advance flight steps every 1.6s (pauses on anomalies)"
            >
              {autoRun ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              Auto-Run {autoRun ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => {
                audioManager.playClick();
                setShowArchivalPip((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono-tabular text-[11px] cursor-pointer ${
                showArchivalPip
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
              title="Toggle Archival CRT Footage Picture-in-Picture"
            >
              <Tv className="w-3.5 h-3.5" />
              CRT PiP {showArchivalPip ? 'ON' : 'OFF'}
            </button>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-700 font-mono-tabular text-xs">
              <Radio
                className={`w-3.5 h-3.5 ${
                  active.status === 'awaiting_decision'
                    ? 'text-rose-400 animate-ping'
                    : 'text-emerald-400 animate-pulse'
                }`}
              />
              {active.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>
        </div>

        {/* Live 2D Canvas Flight Stage + Archival CRT PiP + Orbital Trajectory Visualizer */}
        <div className="p-5 blueprint-grid border-b border-slate-800 space-y-4">
          <div className="relative">
            <FlightVisualizerCanvas active={active} agency={active.agency} />

            {showArchivalPip && (
              <div className="hidden sm:block absolute top-3 right-3 w-44 rounded-lg overflow-hidden border-2 border-emerald-400/50 bg-black shadow-[0_0_20px_rgba(16,185,129,0.25)]">
                <div className="px-2 py-0.5 bg-slate-950/90 text-[9px] font-mono-tabular text-emerald-300 flex items-center justify-between border-b border-emerald-500/30">
                  <span>ARCHIVAL FEED</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="relative">
                  {(() => {
                    const isManned = active.crewIds.length > 0;
                    const stepLabel = (active.steps[active.currentStepIndex]?.label ?? '').toLowerCase();
                    const clipFile =
                      active.status === 'failed'
                        ? 'failure.mp4'
                        : active.currentStepIndex === 0 && active.status !== 'completed'
                          ? active.agency === 'usa'
                            ? 'liftoff_usa.mp4'
                            : 'liftoff_ussr.mp4'
                          : !isManned
                            ? active.agency === 'usa'
                              ? 'satellite_usa.mp4'
                              : 'satellite_ussr.mp4'
                            : stepLabel.includes('lunar')
                              ? 'lunar_surface.mp4'
                              : stepLabel.includes('re-entry')
                                ? 'recovery.mp4'
                                : 'orbit.mp4';
                    return (
                      <video
                        key={clipFile}
                        src={`/assets/video/mission/${clipFile}`}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-24 object-cover block contrast-110"
                      />
                    );
                  })()}
                  <div className="absolute inset-0 crt-scanlines pointer-events-none" />
                </div>
              </div>
            )}

            {/* T-3 Launch Countdown Overlay */}
            {countdown > 0 && active.status === 'in_flight' && (
              <div
                onClick={() => setCountdown(0)}
                className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px] flex flex-col items-center justify-center cursor-pointer rounded-xl"
                title="Click to skip countdown"
              >
                <div className="font-mono-tabular text-xs uppercase tracking-[0.35em] text-amber-300">
                  Main Engine Sequence Start
                </div>
                <div className="font-display font-bold text-6xl text-white drop-shadow-[0_0_24px_rgba(56,189,248,0.85)] mt-1">
                  T-{countdown}
                </div>
                <div className="text-[11px] font-mono-tabular text-slate-300 mt-2">Click to launch immediately</div>
              </div>
            )}
          </div>

          <TelemetryOscilloscope active={active} />

          <div className="relative h-24 rounded-xl bg-[#07101f] border border-slate-800 px-6 flex items-center justify-between overflow-hidden">
            {/* Orbital Line */}
            <div className="absolute left-12 right-12 top-1/2 h-0.5 bg-slate-800" />
            <div
              className="absolute left-12 top-1/2 h-0.5 bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-500"
              style={{ width: `calc(${progressPct}% - 3rem)` }}
            />

            {active.steps.map((step, idx) => {
              const res = active.results[idx];
              const isCurrent = idx === active.currentStepIndex && active.status === 'in_flight';
              return (
                <div key={step.index} className="relative z-10 flex flex-col items-center gap-1.5">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center border-2 font-mono-tabular text-xs font-bold transition-all ${
                      res?.outcome === 'success' || res?.outcome === 'recovered'
                        ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                        : res?.outcome === 'catastrophe'
                          ? 'bg-rose-500 border-rose-300 text-white'
                          : isCurrent
                            ? 'bg-sky-500 border-white text-slate-950 scale-110 shadow-[0_0_20px_rgba(56,189,248,0.8)]'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <span className="text-[10px] font-mono-tabular text-slate-300 max-w-24 text-center truncate">
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Body: Telemetry Log & Flight Director Call */}
        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Telemetry Log */}
          <div className="lg:col-span-7 space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {active.results.length === 0 && (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-sm text-slate-300 font-mono-tabular">
                T-00:00 — Ignition sequence ready. Click <strong>Execute Next Flight Step</strong> to begin telemetry checks.
              </div>
            )}
            {active.results.map((r) => (
              <div
                key={r.stepIndex}
                className={`p-3 rounded-xl border font-mono-tabular text-xs flex items-start justify-between gap-3 ${
                  r.outcome === 'success' || r.outcome === 'recovered'
                    ? 'bg-emerald-950/30 border-emerald-500/30'
                    : r.outcome === 'catastrophe'
                      ? 'bg-rose-950/40 border-rose-500/40'
                      : 'bg-amber-950/30 border-amber-500/30'
                }`}
              >
                <div>
                  <div className="font-bold text-white">
                    STEP 0{r.stepIndex + 1}: {r.label} ({r.hardwareName})
                  </div>
                  <div className="text-slate-300 mt-0.5">{r.note}</div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-slate-400">Roll {r.roll} / {r.targetSafety}%</span>
                </div>
              </div>
            ))}
          </div>

          {/* Right Action Console */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            {active.status === 'in_flight' && (
              <div className="p-5 rounded-xl bg-slate-950/85 border border-sky-500/30 space-y-4">
                <div className="text-xs font-mono-tabular text-sky-400 uppercase">
                  Next Telemetry Check
                </div>
                <div className="font-display font-bold text-lg text-white">
                  {active.steps[active.currentStepIndex]?.label}
                </div>
                <div className="text-xs font-mono-tabular text-slate-300">
                  Hardware: <strong>{active.steps[active.currentStepIndex]?.hardwareName}</strong> • Target Safety:{' '}
                  <strong className="text-emerald-400">
                    {active.steps[active.currentStepIndex]?.effectiveSafety}%
                  </strong>
                </div>
                <button
                  onClick={() => {
                    audioManager.playQuindar();
                    stepMission();
                  }}
                  className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm uppercase tracking-wider cursor-pointer"
                >
                  Execute Flight Step
                </button>
              </div>
            )}

            {active.status === 'awaiting_decision' && active.pendingAnomaly && (
              <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/60 space-y-3">
                <div className="flex items-center gap-2 text-rose-300 font-display font-bold text-sm uppercase">
                  <AlertOctagon className="w-5 h-5 animate-pulse" />
                  {active.pendingAnomaly.headline}
                </div>
                <p className="text-xs text-slate-200 font-mono-tabular">
                  Rolled {active.pendingAnomaly.roll} vs {active.pendingAnomaly.step.effectiveSafety}%. Flight Director — make the call:
                </p>
                <div className="space-y-2">
                  {active.pendingAnomaly.options.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        audioManager.playClick();
                        decideAnomaly(opt.id);
                      }}
                      className="w-full p-2.5 rounded-lg bg-slate-950/90 hover:bg-slate-900 border border-slate-700 hover:border-amber-400 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>{opt.label}</span>
                        <span className="font-mono-tabular text-amber-300">{opt.successChance}%</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{opt.description}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(active.status === 'completed' || active.status === 'failed') && (
              <div
                className={`p-5 rounded-xl border space-y-3 ${
                  active.status === 'completed'
                    ? 'bg-emerald-950/30 border-emerald-400/40'
                    : 'bg-rose-950/30 border-rose-400/40'
                }`}
              >
                <div className="flex items-center gap-2 font-display font-bold text-lg text-white">
                  {active.status === 'completed' ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <XCircle className="w-6 h-6 text-rose-400" />
                  )}
                  {active.status === 'completed' ? 'MISSION ACCOMPLISHED' : 'MISSION FAILED'}
                </div>

                <div className="font-mono-tabular text-sm text-slate-200">
                  Prestige Impact:{' '}
                  <strong className={active.prestigeEarned >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {active.prestigeEarned >= 0 ? `+${active.prestigeEarned}` : active.prestigeEarned} PR
                  </strong>
                </div>

                {active.milestonesClaimed.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{active.milestonesClaimed.join(' • ')}</span>
                  </div>
                )}

                {game.winner && (
                  <div className="p-3 rounded-lg bg-sky-500/20 border border-sky-400 text-sky-100 text-xs font-semibold">
                    {game.endReason}
                  </div>
                )}

                {(active.milestonesClaimed.length > 0 || active.status === 'failed') && (
                  <button
                    onClick={() => {
                      audioManager.playClick();
                      const ag = game.agencies[active.agency];
                      setNewspaper({
                        agency: active.agency,
                        agencyName: ag.name,
                        year: game.year,
                        season: game.season,
                        headline:
                          active.status === 'failed'
                            ? `DISASTER ON ${active.missionName.toUpperCase()}`
                            : `${ag.name.toUpperCase()} CLAIMS ${active.milestonesClaimed[0].toUpperCase()}!`,
                        subhead:
                          active.status === 'failed'
                            ? `Flight controllers mourn setback as ${ag.name} launches immediate board of inquiry.`
                            : `World watches in awe as ${ag.name} achieves historic milestone in ${game.season.toUpperCase()} ${game.year}.`,
                        body:
                          active.status === 'failed'
                            ? `Telemetry was lost during ${active.missionName}. Engineers at ${ag.name} are reviewing flight recorder logs to strengthen hardware safety before the next launch window.`
                            : `In a triumph of Cold War aerospace engineering, ${ag.name} successfully executed ${active.missionName}. ${active.milestonesClaimed.join(', ')} earned ${active.prestigeEarned >= 0 ? '+' : ''}${active.prestigeEarned} Prestige.`,
                        missionName: active.missionName,
                        prestigeDelta: active.prestigeEarned,
                        milestones: active.milestonesClaimed,
                        isTragedy: active.status === 'failed',
                        isLunar: active.missionName.toLowerCase().includes('lunar'),
                        isManned: active.crewIds.length > 0,
                      });
                    }}
                    className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Newspaper className="w-4 h-4" />
                    Read Special Front Page
                  </button>
                )}

                <button
                  onClick={() => {
                    audioManager.playClick();
                    setNewspaper(null);
                    closeMissionControl();
                  }}
                  className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-200 text-slate-950 font-display font-bold text-sm uppercase tracking-wider cursor-pointer"
                >
                  Return to Spaceport
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <NewspaperModal edition={newspaper} onClose={() => setNewspaper(null)} />
    </div>
  );
}
