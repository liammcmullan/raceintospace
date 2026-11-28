import { useState } from 'react';
import {
  Rocket,
  Undo2,
  Volume2,
  VolumeX,
  Info,
  FastForward,
  Save,
  Home,
  Settings,
} from 'lucide-react';
import { useGameStore, type NavTab } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';
import { PreTurnChecklistModal, type ReadinessWarning } from './PreTurnChecklistModal';

const NAV_ITEMS: Array<{ id: NavTab; label: string; keyHint: string }> = [
  { id: 'spaceport', label: 'Spaceport', keyHint: '1' },
  { id: 'rd', label: 'R&D Lab', keyHint: '2' },
  { id: 'vab', label: 'VAB & Pads', keyHint: '3' },
  { id: 'crew', label: 'Astronauts', keyHint: '4' },
  { id: 'missions', label: 'Lunar Roadmap', keyHint: '5' },
  { id: 'intel', label: 'Intel Desk', keyHint: '6' },
  { id: 'museum', label: 'Museum & News', keyHint: '7' },
];

export function TopBar() {
  const {
    game,
    activeTab,
    setActiveTab,
    undoStack,
    undo,
    endSeason,
    setAboutOpen,
    setSettingsOpen,
    setSaveModalOpen,
    returnToTitle,
    lanRoomCode,
    lanConnected,
    lanPeers,
  } = useGameStore();

  const [muted, setMuted] = useState(audioManager.isMuted());
  const [mixerOpen, setMixerOpen] = useState(false);
  const [musicVol, setMusicVol] = useState(Math.round(audioManager.getVolumes().music * 100));
  const [sfxVol, setSfxVol] = useState(Math.round(audioManager.getVolumes().sfx * 100));
  const [checklistWarnings, setChecklistWarnings] = useState<ReadinessWarning[] | null>(null);

  const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
  const player = game.agencies[actingId];
  const rivalId = actingId === 'usa' ? 'ussr' : 'usa';
  const rival = game.agencies[rivalId];
  const isUS = player.id === 'usa';

  const scheduledPads = player.pads.filter((p) => p.scheduledMission !== null).length;

  const handleEndSeasonClick = () => {
    const warnings: ReadinessWarning[] = [];
    if (scheduledPads > 0) {
      warnings.push({
        id: 'unlaunched-pad',
        label: `You have ${scheduledPads} rocket${scheduledPads > 1 ? 's' : ''} fueled on the launch pad waiting to launch!`,
        actionLabel: 'Go to Spaceport',
        targetTab: 'spaceport',
      });
    }
    const needsRd = player.hardware.some((h) => h.unlocked && h.safety < h.maxRD && h.rdTeamsThisSeason === 0);
    if (player.budget >= 12 && needsRd) {
      warnings.push({
        id: 'unspent-rd',
        label: `You still have ${player.budget} MB in treasury and active programs with unused R&D capacity.`,
        actionLabel: 'Open R&D Lab',
        targetTab: 'rd',
      });
    }
    if (warnings.length > 0) {
      audioManager.playClick();
      setChecklistWarnings(warnings);
      return;
    }
    audioManager.playQuindar();
    endSeason();
  };

  return (
    <header className="sticky top-0 z-30 bg-[#080d17]/95 backdrop-blur-md border-b border-slate-800/90">
      {/* Upper Telemetry Strip */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              audioManager.playClick();
              returnToTitle();
            }}
            className={`w-9 h-9 rounded-lg flex items-center justify-center border cursor-pointer ${
              isUS
                ? 'bg-sky-500/15 border-sky-400/40 text-sky-400'
                : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-400'
            }`}
            title="Return to Title Screen"
          >
            <Rocket className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-white tracking-wide text-sm sm:text-base">
                {player.name}
              </span>
              <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                DIR. {player.directorName.toUpperCase()}
              </span>
            </div>
            <div className="font-mono-tabular text-xs text-slate-400 flex items-center gap-3">
              <span className="text-amber-300 font-semibold">
                {game.season.toUpperCase()} {game.year}
              </span>
              <span>TURN #{game.turnNumber}</span>
              {lanRoomCode && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    lanConnected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  LAN {lanRoomCode} • {lanPeers.length} Online
                </span>
              )}
              {game.settings.playMode === 'hotseat' && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                  HOTSEAT 2P
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center Live Telemetry Readouts */}
        <div className="flex items-center gap-3 sm:gap-5 font-mono-tabular text-xs sm:text-sm">
          <div className="px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800">
            <span className="text-slate-400 text-[10px] block uppercase">Budget</span>
            <span className="text-emerald-400 font-bold">{player.budget} MB</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800">
            <span className="text-slate-400 text-[10px] block uppercase">Prestige Race</span>
            <span>
              <strong className={isUS ? 'text-sky-400' : 'text-emerald-400'}>{player.prestige}</strong>
              <span className="text-slate-500 mx-1.5">vs</span>
              <strong className="text-slate-300">{rival.prestige}</strong>
            </span>
          </div>
          <div className="hidden md:block px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800">
            <span className="text-slate-400 text-[10px] block uppercase">Pads Ready</span>
            <span className="text-amber-300 font-bold">{scheduledPads} Scheduled</span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              audioManager.playClick();
              undo();
            }}
            disabled={undoStack.length === 0}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            title="Undo last planning action"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              audioManager.playClick();
              setSaveModalOpen(true);
            }}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-sky-300 cursor-pointer"
            title="Save / Load Campaign Slots"
          >
            <Save className="w-4 h-4" />
          </button>
          <div className="relative">
            <button
              onClick={() => setMixerOpen((v) => !v)}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              title="Audio Mixer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
            {mixerOpen && (
              <div className="absolute right-0 mt-2 w-56 p-3.5 rounded-xl console-panel z-50 space-y-3 text-xs">
                <div className="flex items-center justify-between font-display font-bold uppercase text-white">
                  <span>Audio Mixer</span>
                  <button
                    onClick={() => {
                      const next = !muted;
                      audioManager.setMuted(next);
                      setMuted(next);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${
                      muted ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {muted ? 'MUTED' : 'LIVE'}
                  </button>
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between font-mono-tabular text-[11px] text-slate-400">
                    <span>Music</span>
                    <span>{musicVol}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={musicVol}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMusicVol(val);
                      audioManager.setMusicVolume(val / 100);
                    }}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between font-mono-tabular text-[11px] text-slate-400">
                    <span>SFX &amp; Radio</span>
                    <span>{sfxVol}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sfxVol}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSfxVol(val);
                      audioManager.setSfxVolume(val / 100);
                    }}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>
              </div>
            )}
          </div>
          <button
            onClick={() => {
              audioManager.playClick();
              setSettingsOpen(true);
            }}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 cursor-pointer"
            title="Audio & Console Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              audioManager.playClick();
              setAboutOpen(true);
            }}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-sky-300 cursor-pointer"
            title="About"
          >
            <Info className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              audioManager.playClick();
              returnToTitle();
            }}
            className="hidden sm:flex p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            title="Title Screen"
          >
            <Home className="w-4 h-4" />
          </button>

          <button
            onClick={handleEndSeasonClick}
            className={`ml-1 flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-display font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors cursor-pointer ${
              game.season === 'fall'
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
            title={
              game.season === 'fall'
                ? `Conclude ${game.year} and receive Spring ${game.year + 1} budget`
                : `Advance from Spring ${game.year} to Fall ${game.year}`
            }
          >
            <span>
              {game.settings.playMode === 'hotseat' && game.activePlayer === 'usa'
                ? 'End USA Turn'
                : game.season === 'fall'
                  ? `End Year (${game.year})`
                  : 'End Season'}
            </span>
            <FastForward className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Navigation Dock */}
      <nav className="px-4 flex items-center gap-1 overflow-x-auto border-t border-slate-800/60 bg-slate-950/60">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                audioManager.playClick();
                setActiveTab(item.id);
              }}
              className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                active
                  ? isUS
                    ? 'border-sky-400 text-sky-300 bg-sky-500/10'
                    : 'border-emerald-400 text-emerald-300 bg-emerald-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="font-mono-tabular text-[10px] opacity-60">[{item.keyHint}]</span>
              {item.label}
            </button>
          );
        })}
      </nav>

      <PreTurnChecklistModal
        open={checklistWarnings !== null}
        warnings={checklistWarnings ?? []}
        onClose={() => setChecklistWarnings(null)}
        onConfirmEnd={() => {
          setChecklistWarnings(null);
          endSeason();
        }}
      />
    </header>
  );
}
