import { useEffect, useState } from 'react';
import { Save, FolderOpen, X, RefreshCw } from 'lucide-react';
import type { GameState } from '@ris/engine';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../audio/audioManager';

interface SaveSlotMeta {
  slot: string;
  savedAt: string;
  year?: number;
  season?: string;
  agency?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SaveLoadModal({ open, onClose }: Props) {
  const { saveToServer, loadFromState } = useGameStore();
  const [slots, setSlots] = useState<SaveSlotMeta[]>([]);
  const [slotName, setSlotName] = useState('apollo-run-1');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchSlots = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/saves');
      if (res.ok) {
        const data = (await res.json()) as { slots: SaveSlotMeta[] };
        setSlots(data.slots ?? []);
      }
    } catch {
      setStatusMsg('Unable to reach HomeLab save server (:3006).');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setStatusMsg(null);
      void fetchSlots();
    }
  }, [open]);

  if (!open) return null;

  const handleSave = async () => {
    audioManager.playClick();
    const ok = await saveToServer(slotName.trim() || 'autosave');
    if (ok) {
      setStatusMsg(`Saved to slot "${slotName.trim() || 'autosave'}" on devbox3.`);
      void fetchSlots();
    } else {
      setStatusMsg('Failed to save campaign.');
    }
  };

  const handleLoad = async (slot: string) => {
    audioManager.playQuindar();
    try {
      const res = await fetch(`/api/saves/${encodeURIComponent(slot)}`);
      if (!res.ok) {
        setStatusMsg('Save slot not found.');
        return;
      }
      const payload = (await res.json()) as { state?: GameState };
      if (payload.state) {
        loadFromState(payload.state);
        onClose();
      }
    } catch {
      setStatusMsg('Error loading save slot.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="console-panel w-full max-w-lg rounded-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="font-display font-bold text-lg text-white uppercase tracking-wider">
            HomeLab Campaign Saves
          </h2>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Save New / Overwrite */}
        <div className="flex gap-2">
          <input
            value={slotName}
            onChange={(e) => setSlotName(e.target.value)}
            placeholder="Save slot name..."
            className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white font-mono-tabular"
          />
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
        </div>

        {statusMsg && (
          <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-xs font-mono-tabular">
            {statusMsg}
          </div>
        )}

        {/* Existing Slots */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 uppercase font-semibold">
            <span>Server Slots ({slots.length})</span>
            <button onClick={fetchSlots} className="hover:text-white cursor-pointer" title="Refresh">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {slots.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No saved campaigns on server yet.</p>
            ) : (
              slots.map((s) => (
                <div
                  key={s.slot}
                  className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-mono-tabular text-sm font-bold text-white">{s.slot}</div>
                    <div className="text-[11px] text-slate-400 font-mono-tabular">
                      {s.agency ?? 'Campaign'} • {(s.season ?? '').toUpperCase()} {s.year ?? ''}
                    </div>
                  </div>
                  <button
                    onClick={() => handleLoad(s.slot)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Load
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
