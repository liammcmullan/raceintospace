import { useEffect, useState } from 'react';
import { Rocket, Volume2, VolumeX, Info, Play, Shield, Sparkles, Wifi, Settings } from 'lucide-react';
import { DOCTRINES, type AgencyId, type DoctrineId, type PlayMode } from '@ris/engine';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';
import { TitleBackdropCanvas } from './TitleBackdropCanvas';

export function TitleScreen() {
  const { startCampaign, setAboutOpen, setSettingsOpen, game } = useGameStore();
  const [playMode, setPlayMode] = useState<PlayMode>('solo');
  const [roomCode, setRoomCode] = useState('MOON');
  const [agency, setAgency] = useState<AgencyId>('usa');
  const [agencyName, setAgencyName] = useState('NASA');
  const [directorName, setDirectorName] = useState('Liam');
  const [doctrine, setDoctrine] = useState<DoctrineId>('balanced');
  const [flightDirectorMode, setFlightDirectorMode] = useState<'interactive' | 'classic'>('interactive');
  const [eraScope, setEraScope] = useState<'lunar_1977' | 'mars_1985'>('lunar_1977');
  const [aiPersonality, setAiPersonality] = useState<'historical' | 'lunar_rush' | 'methodical' | 'opportunistic'>('historical');
  const [muted, setMuted] = useState(audioManager.isMuted());

  useEffect(() => {
    audioManager.playMusic('intro');
  }, []);

  const handleSelectAgency = (next: AgencyId) => {
    audioManager.unlock();
    audioManager.playClick();
    setAgency(next);
    setAgencyName(next === 'usa' ? 'NASA' : 'OKB-1');
  };

  const toggleMute = () => {
    audioManager.unlock();
    const next = !muted;
    audioManager.setMuted(next);
    setMuted(next);
  };

  const handleLaunch = () => {
    audioManager.unlock();
    audioManager.playQuindar();
    startCampaign(
      {
        playMode,
        playerAgency: agency,
        agencyName: agencyName.trim() || (agency === 'usa' ? 'NASA' : 'OKB-1'),
        directorName: directorName.trim() || 'Flight Director',
        doctrine,
        flightDirectorMode,
        eraScope,
        aiPersonality,
        seed: Math.floor(Date.now() % 10000000),
      },
      playMode === 'lan' ? roomCode : undefined
    );
  };

  const bgPhoto = agency === 'usa' ? '/assets/photos/lunar_eva.jpg' : '/assets/photos/lunar_eva_soyuz.jpg';

  return (
    <div
      className="min-h-screen relative flex flex-col justify-between overflow-hidden bg-[#060911]"
      onClick={() => audioManager.unlock()}
    >
      {/* Background Lunar EVA Photo + Atmospheric Gradient + Live Animated Orbital Canvas */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20 transition-all duration-700 scale-105"
        style={{ backgroundImage: `url(${bgPhoto})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#050812]/80 via-[#060911]/65 to-[#060911]/95" />
      <div className="absolute inset-0 blueprint-grid opacity-25" />
      <TitleBackdropCanvas agency={agency} />

      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-slate-800/70 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400">
            <Rocket className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display text-sm uppercase tracking-[0.22em] text-sky-400 font-semibold block">
              Cold War Space Program Command
            </span>
            <span className="text-xs text-slate-400">1957–1977+ • Interactive Mission Control</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleMute}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700/80 text-xs text-slate-200 hover:border-sky-400/50 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            {muted ? 'Music Muted' : 'Intro Music On'}
          </button>
          <button
            onClick={() => {
              audioManager.unlock();
              audioManager.playClick();
              setSettingsOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700/80 text-xs text-slate-200 hover:border-sky-400/50 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-amber-400" />
            Settings
          </button>
          <button
            onClick={() => {
              audioManager.playClick();
              setAboutOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700/80 text-xs text-slate-200 hover:border-sky-400/50 transition-colors cursor-pointer"
          >
            <Info className="w-4 h-4 text-sky-400" />
            About
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Hero Pitch */}
        <div className="lg:col-span-5 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-semibold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            Modern Reimagining
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]">
            RACE INTO SPACE
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 mt-1">
              MISSION CONTROL
            </span>
          </h1>
          <p className="text-slate-300 text-base leading-relaxed">
            Command NASA or OKB-1 from Sputnik to Tranquility Base — and beyond. Research experimental
            rockets, train legendary crews, analyze live step-by-step telemetry, and make split-second
            Flight Director calls when anomalies strike in orbit.
          </p>

          {game.turnNumber > 1 && (
            <button
              onClick={() => {
                audioManager.unlock();
                audioManager.playQuindar();
                useGameStore.setState({ started: true });
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30 font-semibold text-sm transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Resume Autosave ({game.agencies[game.settings.playerAgency].name} • {game.season.toUpperCase()} {game.year})
            </button>
          )}
        </div>

        {/* Right Campaign Setup Console */}
        <div className="lg:col-span-7 console-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="font-display text-lg font-bold tracking-wide text-white uppercase">
              New Campaign Configuration
            </h2>
            <span className="font-mono-tabular text-xs text-sky-400">SPRING 1957 • 60 MB GRANT</span>
          </div>

          {/* Play Mode Selector (Solo / Hotseat 2P / LAN Multiplayer) */}
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['solo', 'Solo vs AI'],
                ['hotseat', 'Hotseat 2P'],
                ['lan', 'LAN PvP (:3006)'],
              ] as Array<[PlayMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => {
                  audioManager.playClick();
                  setPlayMode(mode);
                }}
                className={`py-2 px-3 rounded-lg border text-xs font-display font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  playMode === mode
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {playMode === 'lan' && (
            <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-400/40 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-sky-200">
                <Wifi className="w-4 h-4 text-sky-400" />
                <span>Join or host a shared HomeLab LAN Room (pick USA on one screen, USSR on the other):</span>
              </div>
              <input
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                maxLength={8}
                placeholder="ROOM CODE"
                className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-sky-400/50 text-center font-mono-tabular font-bold text-xs text-white uppercase"
              />
            </div>
          )}

          {/* Superpower Selector */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleSelectAgency('usa')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                agency === 'usa'
                  ? 'bg-sky-500/15 border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.18)]'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-white text-lg">UNITED STATES</span>
                <span className="text-xs font-mono-tabular px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">
                  CAPE CANAVERAL
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1.5">
                Explorer, Atlas, Mercury, Gemini, Apollo &amp; Saturn V.
              </p>
            </button>

            <button
              onClick={() => handleSelectAgency('ussr')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                agency === 'ussr'
                  ? 'bg-emerald-500/15 border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.18)]'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-white text-lg">SOVIET UNION</span>
                <span className="text-xs font-mono-tabular px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                  BAIKONUR
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1.5">
                Sputnik, R-7, Vostok, Voskhod, Soyuz-LOK &amp; N-1.
              </p>
            </button>
          </div>

          {/* Custom Branding */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Agency Name</span>
              <input
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                maxLength={24}
                className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-950/90 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Flight Director</span>
              <input
                value={directorName}
                onChange={(e) => setDirectorName(e.target.value)}
                maxLength={24}
                className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-950/90 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </label>
          </div>

          {/* Agency Doctrine */}
          <div>
            <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5 mb-2">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              Agency Doctrine
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(Object.keys(DOCTRINES) as DoctrineId[]).map((id) => {
                const doc = DOCTRINES[id];
                const active = doctrine === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      audioManager.playClick();
                      setDoctrine(id);
                    }}
                    className={`px-2.5 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {doc.name.split(' ')[0]}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 p-3 rounded-lg bg-slate-950/70 border border-slate-800/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-emerald-300">
                <strong>Bonus:</strong> {DOCTRINES[doctrine].bonus}
              </span>
              <span className="text-amber-300/90">
                <strong>Trade-off:</strong> {DOCTRINES[doctrine].tradeoff}
              </span>
            </div>
          </div>

          {/* Ruleset Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block mb-1.5">
                Mission Resolution
              </span>
              <div className="flex gap-1.5">
                {(['interactive', 'classic'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      audioManager.playClick();
                      setFlightDirectorMode(mode);
                    }}
                    className={`flex-1 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                      flightDirectorMode === mode
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {mode === 'interactive' ? 'Flight Dir' : 'Classic'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block mb-1.5">
                Campaign Era
              </span>
              <div className="flex gap-1.5">
                {(['lunar_1977', 'mars_1985'] as const).map((era) => (
                  <button
                    key={era}
                    onClick={() => {
                      audioManager.playClick();
                      setEraScope(era);
                    }}
                    className={`flex-1 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                      eraScope === era
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {era === 'lunar_1977' ? 'Moon 77' : 'Mars 85'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block mb-1.5">
                Rival AI Style
              </span>
              <select
                value={aiPersonality}
                onChange={(e) => setAiPersonality(e.target.value as typeof aiPersonality)}
                className="w-full py-1.5 px-2 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="historical">Historical</option>
                <option value="lunar_rush">Lunar Rush</option>
                <option value="methodical">Methodical</option>
                <option value="opportunistic">Opportunistic</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleLaunch}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400 hover:brightness-110 text-slate-950 font-display font-bold text-base tracking-wider uppercase shadow-[0_0_30px_rgba(56,189,248,0.3)] transition-all cursor-pointer"
          >
            Initiate Space Program — Spring 1957
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 px-6 py-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-500">
        <span>Race Into Space: Mission Control v{__APP_VERSION__}</span>
        <span>A LIam&apos;s HomeLab App</span>
      </footer>
    </div>
  );
}
