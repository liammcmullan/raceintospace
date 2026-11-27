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
} from 'lucide-react';
import { useGameStore, type NavTab } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';

const NAV_ITEMS: Array<{ id: NavTab; label: string; keyHint: string }> = [
  { id: 'spaceport', label: 'Spaceport', keyHint: '1' },
  { id: 'rd', label: 'R&D Lab', keyHint: '2' },
  { id: 'vab', label: 'VAB & Pads', keyHint: '3' },
  { id: 'crew', label: 'Astronauts', keyHint: '4' },
  { id: 'missions', label: 'Lunar Roadmap', keyHint: '5' },
  { id: 'museum', label: 'Museum & News', keyHint: '6' },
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
    returnToTitle,
    saveToServer,
  } = useGameStore();

  const [muted, setMuted] = useState(audioManager.isMuted());
  const [savedPing, setSavedPing] = useState(false);

  const player = game.agencies[game.settings.playerAgency];
  const rivalId = game.settings.playerAgency === 'usa' ? 'ussr' : 'usa';
  const rival = game.agencies[rivalId];
  const isUS = player.id === 'usa';

  const scheduledPads = player.pads.filter((p) => p.scheduledMission !== null).length;

  const handleSave = async () => {
    audioManager.playClick();
    const ok = await saveToServer('homelab-slot-1');
    if (ok) {
      setSavedPing(true);
      window.setTimeout(() => setSavedPing(false), 1800);
    }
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
            onClick={handleSave}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-sky-300 cursor-pointer"
            title="Save campaign to HomeLab server"
          >
            <Save className={`w-4 h-4 ${savedPing ? 'text-emerald-400' : ''}`} />
          </button>
          <button
            onClick={() => {
              const next = !muted;
              audioManager.setMuted(next);
              setMuted(next);
            }}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            title={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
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
            onClick={() => {
              audioManager.playQuindar();
              endSeason();
            }}
            className="ml-1 flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors cursor-pointer"
          >
            <span>End Season</span>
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
    </header>
  );
}
