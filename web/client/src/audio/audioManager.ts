/**
 * Hybrid Web Audio Manager for Race Into Space: Mission Control.
 * - Plays custom Intro & Ending MP3 tracks + 12 transcoded classic soundtrack tracks
 * - Plays remastered spaceport/launch SFX (/assets/audio/sfx/*.mp3)
 * - Synthesizes crisp 1960s console UI clicks, Quindar radio beeps, anomaly klaxons,
 *   and an optional adaptive Space-Age ambient synth drone.
 * - Persists Music/SFX enable flags and volume sliders in localStorage.
 */

export type MusicTrack =
  | 'none'
  | 'intro'
  | 'ending'
  | 'ambient'
  | 'usport'
  | 'svport'
  | 'rd'
  | 'assembly'
  | 'asttrng'
  | 'future'
  | 'history'
  | 'intel'
  | 'liftoff'
  | 'success'
  | 'unsucc';

export interface AudioSettings {
  muted: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number;   // 0..1
}

const SETTINGS_KEY = 'ris-audio-settings-v1';

const FILE_TRACKS = new Set<MusicTrack>([
  'intro',
  'ending',
  'usport',
  'svport',
  'rd',
  'assembly',
  'asttrng',
  'future',
  'history',
  'intel',
  'liftoff',
  'success',
  'unsucc',
]);

class AudioManager {
  private ctx: AudioContext | null = null;
  private musicEl: HTMLAudioElement | null = null;
  private currentTrack: MusicTrack = 'none';
  private muted = false;
  private musicEnabled = true;
  private sfxEnabled = true;
  private musicVolume = 0.55;
  private sfxVolume = 0.7;
  private ambientInterval: number | null = null;
  private spaceportAmbienceTimer: number | null = null;

  constructor() {
    this.loadSettings();
  }

  private loadSettings(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<AudioSettings>;
      if (typeof parsed.muted === 'boolean') this.muted = parsed.muted;
      if (typeof parsed.musicEnabled === 'boolean') this.musicEnabled = parsed.musicEnabled;
      if (typeof parsed.sfxEnabled === 'boolean') this.sfxEnabled = parsed.sfxEnabled;
      if (typeof parsed.musicVolume === 'number') this.musicVolume = Math.max(0, Math.min(1, parsed.musicVolume));
      if (typeof parsed.sfxVolume === 'number') this.sfxVolume = Math.max(0, Math.min(1, parsed.sfxVolume));
    } catch {
      // ignore storage errors
    }
  }

  private saveSettings(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.getSettings()));
    } catch {
      // ignore storage errors
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getSettings(): AudioSettings {
    return {
      muted: this.muted,
      musicEnabled: this.musicEnabled,
      sfxEnabled: this.sfxEnabled,
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
    };
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getVolumes(): { music: number; sfx: number } {
    return { music: this.musicVolume, sfx: this.sfxVolume };
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.syncMusicPlayback();
    this.saveSettings();
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.syncMusicPlayback();
    this.saveSettings();
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    this.saveSettings();
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    if (this.musicEl) {
      this.musicEl.volume = this.musicVolume;
    }
    this.saveSettings();
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.saveSettings();
  }

  private syncMusicPlayback(): void {
    const shouldPlay = !this.muted && this.musicEnabled;
    if (this.musicEl) {
      this.musicEl.muted = !shouldPlay;
      this.musicEl.volume = this.musicVolume;
      if (shouldPlay && this.musicEl.paused) {
        void this.musicEl.play().catch(() => {});
      }
    }
  }

  public playMusic(track: MusicTrack): void {
    if (this.currentTrack === track) return;
    this.stopMusic();
    this.currentTrack = track;

    if (track === 'none') return;

    if (FILE_TRACKS.has(track)) {
      const src = `/assets/audio/music/${track}.mp3`;
      const audio = new Audio(src);
      audio.loop = track !== 'success' && track !== 'unsucc';
      audio.volume = this.musicVolume;
      audio.muted = this.muted || !this.musicEnabled;
      this.musicEl = audio;
      if (!audio.muted) {
        void audio.play().catch(() => {
          // Browser autoplay blocked until first user click — will retry on unlock()
        });
      }
      return;
    }

    if (track === 'ambient') {
      this.startProceduralAmbient();
    }
  }

  public unlock(): void {
    this.ensureContext();
    if (this.musicEl && this.musicEl.paused && !this.muted && this.musicEnabled) {
      void this.musicEl.play().catch(() => {});
    }
  }

  public stopMusic(): void {
    if (this.musicEl) {
      this.musicEl.pause();
      this.musicEl.src = '';
      this.musicEl = null;
    }
    if (this.ambientInterval !== null) {
      window.clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    }
    this.currentTrack = 'none';
  }

  private startProceduralAmbient(): void {
    const playPadChord = () => {
      if (this.muted || !this.musicEnabled || this.musicVolume <= 0.01) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const chords = [
        [130.81, 196.0, 246.94, 293.66],
        [110.0, 164.81, 220.0, 261.63],
        [146.83, 220.0, 261.63, 329.63],
        [98.0, 146.83, 196.0, 246.94],
      ];
      const chord = chords[Math.floor(Math.random() * chords.length)];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.04 * this.musicVolume, now + 1.8);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 6.5);

      filter.connect(master);
      master.connect(ctx.destination);

      for (const freq of chord) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + 6.6);
      }
    };

    playPadChord();
    this.ambientInterval = window.setInterval(playPadChord, 6400);
  }

  public playClick(): void {
    if (this.muted || !this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.035);
    gain.gain.setValueAtTime(0.06 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /** Iconic Apollo 2525 Hz Quindar radio tone */
  public playQuindar(): void {
    if (this.muted || !this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2525, now);
    gain.gain.setValueAtTime(0.07 * this.sfxVolume, now);
    gain.gain.setValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playAlarm(): void {
    if (this.muted || !this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(660, start);
      osc.frequency.linearRampToValueAtTime(440, start + 0.16);
      gain.gain.setValueAtTime(0.09 * this.sfxVolume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.19);
    }
  }

  public playSfxFile(name: 'vthrust' | 'vcrash' | 'radar_us' | 'radar_sv' | 'crawler'): void {
    if (this.muted || !this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const fileMap: Record<typeof name, string> = {
      vthrust: 'vthrust.mp3',
      vcrash: 'vcrash.mp3',
      radar_us: 'radarus.mp3',
      radar_sv: 'radarsv.mp3',
      crawler: 'crawler.mp3',
    };
    const audio = new Audio(`/assets/audio/sfx/${fileMap[name]}`);
    audio.volume = this.sfxVolume;
    void audio.play().catch(() => {});
  }

  public startSpaceportAmbience(agency: 'usa' | 'ussr', hasScheduledRocket: boolean): void {
    this.stopSpaceportAmbience();
    const playPulse = () => {
      if (this.muted || !this.sfxEnabled || this.sfxVolume <= 0.02) return;
      const clip = hasScheduledRocket && Math.random() < 0.45
        ? 'crawler.mp3'
        : agency === 'usa'
          ? 'radarus.mp3'
          : 'radarsv.mp3';
      const audio = new Audio(`/assets/audio/sfx/${clip}`);
      audio.volume = Math.min(0.22, this.sfxVolume * 0.25);
      void audio.play().catch(() => {});
    };
    this.spaceportAmbienceTimer = window.setInterval(playPulse, 14000);
  }

  public stopSpaceportAmbience(): void {
    if (this.spaceportAmbienceTimer !== null) {
      window.clearInterval(this.spaceportAmbienceTimer);
      this.spaceportAmbienceTimer = null;
    }
  }
}

export const audioManager = new AudioManager();
