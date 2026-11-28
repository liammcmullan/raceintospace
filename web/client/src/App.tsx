import { useEffect } from 'react';
import { useGameStore, type NavTab } from './store/useGameStore';
import { TitleScreen } from './components/TitleScreen';
import { TopBar } from './components/TopBar';
import { SpaceportView } from './components/SpaceportView';
import { RDLabView } from './components/RDLabView';
import { VABView } from './components/VABView';
import { CrewView } from './components/CrewView';
import { RoadmapView } from './components/RoadmapView';
import { IntelView } from './components/IntelView';
import { MuseumView } from './components/MuseumView';
import { MissionControlModal } from './components/MissionControlModal';
import { HotseatHandoffModal } from './components/HotseatHandoffModal';
import { SeasonTransitionOverlay } from './components/SeasonTransitionOverlay';
import { ExecutiveDecisionModal } from './components/ExecutiveDecisionModal';
import { AboutModal } from './components/AboutModal';
import { SettingsModal } from './components/SettingsModal';
import { SaveLoadModal } from './components/SaveLoadModal';
import { audioManager, type MusicTrack } from './audio/audioManager';

const KEY_TO_TAB: Record<string, NavTab> = {
  '1': 'spaceport',
  '2': 'rd',
  '3': 'vab',
  '4': 'crew',
  '5': 'missions',
  '6': 'intel',
  '7': 'museum',
};

export function App() {
  const { started, activeTab, setActiveTab, lastRdToast, clearToast, game, saveModalOpen, setSaveModalOpen } = useGameStore();

  // Scene-aware soundtrack switching
  useEffect(() => {
    if (!started || game.activeMission) return;
    const actingId = game.settings.playMode === 'hotseat' ? game.activePlayer : game.settings.playerAgency;
    const isUS = actingId === 'usa';
    const tabMusic: Record<NavTab, MusicTrack> = {
      spaceport: isUS ? 'usport' : 'svport',
      rd: 'rd',
      vab: 'assembly',
      crew: 'asttrng',
      missions: 'future',
      intel: 'intel',
      museum: 'history',
    };
    audioManager.playMusic(tabMusic[activeTab] ?? 'ambient');
  }, [started, activeTab, game.settings.playerAgency, game.settings.playMode, game.activePlayer, game.activeMission]);

  useEffect(() => {
    if (!started) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const tab = KEY_TO_TAB[e.key];
      if (tab) {
        audioManager.playClick();
        setActiveTab(tab);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, setActiveTab]);

  useEffect(() => {
    if (!lastRdToast) return;
    const t = window.setTimeout(() => clearToast(), 3200);
    return () => window.clearTimeout(t);
  }, [lastRdToast, clearToast]);

  return (
    <>
      {!started ? (
        <TitleScreen />
      ) : (
        <div className="min-h-screen flex flex-col bg-[#070b12]">
          <TopBar />

          <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
            {activeTab === 'spaceport' && <SpaceportView />}
            {activeTab === 'rd' && <RDLabView />}
            {activeTab === 'vab' && <VABView />}
            {activeTab === 'crew' && <CrewView />}
            {activeTab === 'missions' && <RoadmapView />}
            {activeTab === 'intel' && <IntelView />}
            {activeTab === 'museum' && <MuseumView />}
          </main>

          <footer className="px-6 py-2.5 border-t border-slate-800/70 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Race Into Space: Mission Control v{__APP_VERSION__} • Build {__BUILD_DATE__}</span>
            <span>A LIam&apos;s HomeLab App</span>
          </footer>

          {lastRdToast && (
            <div className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-xl bg-slate-900/95 border border-sky-400/50 text-sky-200 text-xs font-mono-tabular shadow-2xl">
              {lastRdToast}
            </div>
          )}

          <MissionControlModal />
          <HotseatHandoffModal />
          <SeasonTransitionOverlay />
          <ExecutiveDecisionModal />
        </div>
      )}

      <AboutModal />
      <SettingsModal />
      <SaveLoadModal open={saveModalOpen} onClose={() => setSaveModalOpen(false)} />
    </>
  );
}

export default App;
