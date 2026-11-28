import { useEffect, useState } from 'react';
import { Settings, X, Music, Volume2, VolumeX, Radio } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { audioManager, type AudioSettings } from '../audio/audioManager';

export function SettingsModal() {
  const { settingsOpen, setSettingsOpen } = useGameStore();
  const [audio, setAudio] = useState<AudioSettings>(() => audioManager.getSettings());

  useEffect(() => {
    if (settingsOpen) {
      setAudio(audioManager.getSettings());
    }
  }, [settingsOpen]);

  if (!settingsOpen) return null;

  const toggleMusic = () => {
    audioManager.unlock();
    const next = !audio.musicEnabled;
    audioManager.setMusicEnabled(next);
    setAudio(audioManager.getSettings());
    audioManager.playClick();
  };

  const toggleSfx = () => {
    audioManager.unlock();
    const next = !audio.sfxEnabled;
    audioManager.setSfxEnabled(next);
    setAudio(audioManager.getSettings());
    if (next) audioManager.playClick();
  };

  const toggleMasterMute = () => {
    audioManager.unlock();
    const next = !audio.muted;
    audioManager.setMuted(next);
    setAudio(audioManager.getSettings());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        className="console-panel w-full max-w-md rounded-2xl p-6 text-slate-100 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-white uppercase">
                Audio &amp; Console Settings
              </h2>
              <p className="text-[11px] text-slate-400">Preferences are saved automatically in your browser.</p>
            </div>
          </div>
          <button
            onClick={() => {
              audioManager.playClick();
              setSettingsOpen(false);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close Settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Master Mute */}
        <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {audio.muted ? (
              <VolumeX className="w-5 h-5 text-rose-400" />
            ) : (
              <Volume2 className="w-5 h-5 text-emerald-400" />
            )}
            <div>
              <div className="text-sm font-semibold text-white">Master Audio</div>
              <div className="text-[11px] text-slate-400">Mute or unmute all game audio</div>
            </div>
          </div>
          <button
            onClick={toggleMasterMute}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono-tabular font-bold uppercase cursor-pointer transition-colors ${
              audio.muted
                ? 'bg-rose-500/20 border border-rose-400/40 text-rose-300'
                : 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
            }`}
          >
            {audio.muted ? 'Muted' : 'Active'}
          </button>
        </div>

        {/* Music Controls */}
        <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Music className="w-4 h-4 text-sky-400" />
              <span>Soundtrack Music</span>
            </div>
            <button
              onClick={toggleMusic}
              className={`px-3 py-1 rounded-lg text-xs font-mono-tabular font-bold uppercase cursor-pointer ${
                audio.musicEnabled
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {audio.musicEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
          <label className="block space-y-1">
            <div className="flex justify-between font-mono-tabular text-xs text-slate-400">
              <span>Music Volume</span>
              <span className="text-sky-300 font-bold">{Math.round(audio.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!audio.musicEnabled || audio.muted}
              value={Math.round(audio.musicVolume * 100)}
              onChange={(e) => {
                audioManager.setMusicVolume(Number(e.target.value) / 100);
                setAudio(audioManager.getSettings());
              }}
              className="w-full accent-sky-400 cursor-pointer disabled:opacity-40"
            />
          </label>
        </div>

        {/* SFX & Radio Controls */}
        <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Radio className="w-4 h-4 text-amber-400" />
              <span>SFX &amp; Radio Tones</span>
            </div>
            <button
              onClick={toggleSfx}
              className={`px-3 py-1 rounded-lg text-xs font-mono-tabular font-bold uppercase cursor-pointer ${
                audio.sfxEnabled
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {audio.sfxEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
          <label className="block space-y-1">
            <div className="flex justify-between font-mono-tabular text-xs text-slate-400">
              <span>SFX Volume</span>
              <span className="text-amber-300 font-bold">{Math.round(audio.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!audio.sfxEnabled || audio.muted}
              value={Math.round(audio.sfxVolume * 100)}
              onChange={(e) => {
                audioManager.setSfxVolume(Number(e.target.value) / 100);
                setAudio(audioManager.getSettings());
              }}
              className="w-full accent-amber-400 cursor-pointer disabled:opacity-40"
            />
          </label>
          <div className="flex justify-end">
            <button
              onClick={() => {
                audioManager.unlock();
                audioManager.playQuindar();
              }}
              disabled={!audio.sfxEnabled || audio.muted}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[11px] font-mono-tabular text-amber-300 cursor-pointer"
            >
              Test Quindar Beep
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={() => {
              audioManager.playClick();
              setSettingsOpen(false);
            }}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
