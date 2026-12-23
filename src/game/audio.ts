/**
 * Zero-asset Web Audio API procedural retro sound synthesizer & haptics manager.
 * Pre-allocates a reusable noise buffer and throttles high-frequency events
 * so rapid combat remains crisp and non-fatiguing on mid-range Android phones.
 */
import type { ThemeId } from '../config/themes';

const HAPTICS_STORAGE_KEY = 'gridline_survivor_haptics_v1';
const SETTINGS_STORAGE_KEY = 'gridline_survivor_settings_v1';

const DEFEAT_COOLDOWN_MS = 45;
const MAX_CONCURRENT_DEFEAT_VOICES = 3;
const MUSIC_DUCK_MULTIPLIER = 0.26;
const DEFAULT_MUSIC_VOLUME = 0.55;

interface PersistedAudioPrefs {
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  muted: boolean;
  hapticsEnabled: boolean;
}

interface MapMusicPattern {
  stepMs: number;
  bassWave: OscillatorType;
  leadWave: OscillatorType;
  bassGain: number;
  leadGain: number;
  percGain: number;
  bassCutoff: number;
  leadDur: number;
  bassDur: number;
  /** Frequency in Hz (0 = rest) across 16 steps */
  bass: readonly number[];
  /** Frequency in Hz (0 = rest) across 16 steps */
  lead: readonly number[];
  /** Optional accent/harmony frequency in Hz (0 = rest) */
  accent?: readonly number[];
  /** 0 = rest, 1 = kick/tom, 2 = snare/brush, 3 = hat/tick */
  perc: readonly number[];
}

/**
 * Six distinct, lightweight, playful toy-soldier Web Audio loop patterns
 * keyed by ThemeId. Uses at most 2-3 short voices per step for 60 FPS Android play.
 */
const MAP_MUSIC_PATTERNS: Record<ThemeId, MapMusicPattern> = {
  // Desert Proving Ground: D Hijaz-flavored dry brass toy march (118 BPM)
  desert: {
    stepMs: 127,
    bassWave: 'triangle',
    leadWave: 'sawtooth',
    bassGain: 0.085,
    leadGain: 0.024,
    percGain: 0.04,
    bassCutoff: 520,
    bassDur: 0.14,
    leadDur: 0.11,
    bass: [146.83, 0, 146.83, 0, 155.56, 0, 146.83, 0, 146.83, 0, 110.0, 0, 146.83, 0, 164.81, 0],
    lead: [293.66, 0, 311.13, 369.99, 392.0, 0, 369.99, 311.13, 293.66, 0, 233.08, 0, 293.66, 369.99, 440.0, 0],
    perc: [1, 3, 2, 3, 1, 3, 2, 3, 1, 3, 2, 1, 2, 3, 2, 3],
  },
  // Arctic Test Range: C natural minor icy radar-bell chime (106 BPM)
  arctic: {
    stepMs: 141,
    bassWave: 'sine',
    leadWave: 'triangle',
    bassGain: 0.09,
    leadGain: 0.036,
    percGain: 0.024,
    bassCutoff: 420,
    bassDur: 0.22,
    leadDur: 0.19,
    bass: [130.81, 0, 0, 0, 155.56, 0, 0, 0, 116.54, 0, 0, 0, 98.0, 0, 116.54, 0],
    lead: [523.25, 0, 622.25, 0, 587.33, 0, 392.0, 0, 466.16, 0, 587.33, 0, 523.25, 0, 392.0, 0],
    accent: [0, 0, 0, 783.99, 0, 0, 0, 0, 0, 0, 0, 698.46, 0, 0, 0, 783.99],
    perc: [1, 0, 3, 0, 3, 0, 2, 0, 1, 0, 3, 0, 3, 0, 2, 3],
  },
  // Naval Carrier Deck: E minor nautical patrol + sonar ping (122 BPM)
  naval: {
    stepMs: 123,
    bassWave: 'triangle',
    leadWave: 'sawtooth',
    bassGain: 0.088,
    leadGain: 0.022,
    percGain: 0.036,
    bassCutoff: 560,
    bassDur: 0.12,
    leadDur: 0.14,
    bass: [82.41, 82.41, 164.81, 0, 98.0, 0, 110.0, 0, 82.41, 82.41, 164.81, 0, 123.47, 0, 110.0, 0],
    lead: [329.63, 0, 0, 392.0, 493.88, 0, 440.0, 0, 329.63, 0, 0, 293.66, 392.0, 0, 493.88, 0],
    accent: [0, 0, 0, 0, 0, 0, 0, 987.77, 0, 0, 0, 0, 0, 0, 0, 1174.66],
    perc: [1, 3, 1, 3, 2, 3, 1, 3, 1, 3, 1, 3, 2, 3, 2, 3],
  },
  // Urban Proving Ground: A minor punchy syncopated arcade groove (126 BPM)
  urban: {
    stepMs: 119,
    bassWave: 'sawtooth',
    leadWave: 'square',
    bassGain: 0.048,
    leadGain: 0.017,
    percGain: 0.044,
    bassCutoff: 460,
    bassDur: 0.1,
    leadDur: 0.085,
    bass: [110.0, 0, 110.0, 130.81, 0, 110.0, 146.83, 0, 98.0, 0, 98.0, 123.47, 0, 130.81, 110.0, 0],
    lead: [440.0, 0, 523.25, 0, 493.88, 440.0, 0, 392.0, 392.0, 0, 440.0, 0, 523.25, 0, 659.25, 587.33],
    perc: [1, 3, 2, 3, 1, 1, 2, 3, 1, 3, 2, 3, 1, 3, 2, 2],
  },
  // Jungle Proving Ground: G minor pentatonic marimba/tom groove (114 BPM)
  jungle: {
    stepMs: 131,
    bassWave: 'sine',
    leadWave: 'triangle',
    bassGain: 0.095,
    leadGain: 0.038,
    percGain: 0.038,
    bassCutoff: 480,
    bassDur: 0.16,
    leadDur: 0.1,
    bass: [98.0, 0, 0, 98.0, 116.54, 0, 98.0, 0, 130.81, 0, 116.54, 0, 98.0, 0, 146.83, 0],
    lead: [392.0, 466.16, 0, 587.33, 523.25, 0, 466.16, 392.0, 587.33, 0, 698.46, 0, 587.33, 523.25, 466.16, 0],
    perc: [1, 0, 1, 2, 0, 1, 3, 0, 1, 0, 1, 2, 3, 1, 2, 3],
  },
  // Volcanic Test Crater: F minor driving industrial tension (130 BPM)
  volcanic: {
    stepMs: 115,
    bassWave: 'sawtooth',
    leadWave: 'sawtooth',
    bassGain: 0.052,
    leadGain: 0.02,
    percGain: 0.048,
    bassCutoff: 400,
    bassDur: 0.11,
    leadDur: 0.1,
    bass: [87.31, 87.31, 0, 87.31, 92.5, 0, 87.31, 0, 103.83, 0, 87.31, 87.31, 130.81, 0, 116.54, 0],
    lead: [261.63, 0, 311.13, 0, 277.18, 0, 261.63, 0, 349.23, 0, 311.13, 0, 261.63, 277.18, 311.13, 0],
    accent: [174.61, 0, 0, 0, 174.61, 0, 0, 0, 207.65, 0, 0, 0, 196.0, 0, 174.61, 0],
    perc: [1, 3, 1, 2, 1, 3, 2, 3, 1, 1, 2, 3, 1, 2, 2, 3],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterVolume: number;
  private sfxVolume: number;
  private musicVolume: number;
  private muted: boolean;
  private hapticsEnabled: boolean;
  private autoUnlockBound = false;

  // Per-map soundtrack state
  private desiredMusicTheme: ThemeId | null = null;
  private activeMusicTheme: ThemeId | null = null;
  private musicDucked = false;
  private musicSuspended = false;
  private musicStep = 0;
  private musicTimerId: number | null = null;
  private musicFadeTimerId: number | null = null;

  // Pooled/capped voice tracking for enemy defeats
  private defeatVoiceEndsAt: number[] = [];

  private lastShootAt = 0;
  private lastHitTickAt = 0;
  private lastExplosionAt = 0;
  private lastDefeatAt = 0;
  private lastGemAt = 0;
  private lastDamageAt = 0;
  private lastZapAt = 0;
  private lastEmpAt = 0;
  private lastGaussAt = 0;
  private lastBounceAt = 0;
  private lastLightningAt = 0;
  private lastTurretDeployAt = 0;
  private lastTurretShotAt = 0;
  private lastZoneCueAt = 0;
  private lastImpactVibrateAt = 0;
  private lastPlayerDamageVibrateAt = 0;

  private gemCombo = 0;
  private lastGemComboAt = 0;

  constructor() {
    const prefs = SoundEngine.loadInitialPrefs();
    this.masterVolume = prefs.masterVolume;
    this.sfxVolume = prefs.sfxVolume;
    this.musicVolume = prefs.musicVolume;
    this.muted = prefs.muted;
    this.hapticsEnabled = prefs.hapticsEnabled;
  }

  private static loadInitialPrefs(): PersistedAudioPrefs {
    const fallback: PersistedAudioPrefs = {
      masterVolume: 0.85,
      sfxVolume: 1.0,
      musicVolume: DEFAULT_MUSIC_VOLUME,
      muted: false,
      hapticsEnabled: true,
    };
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    try {
      const legacyHap = window.localStorage.getItem(HAPTICS_STORAGE_KEY);
      if (legacyHap === '0') fallback.hapticsEnabled = false;
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<PersistedAudioPrefs>;
      if (typeof parsed.masterVolume === 'number' && Number.isFinite(parsed.masterVolume)) {
        fallback.masterVolume = Math.max(0, Math.min(1, parsed.masterVolume));
      }
      if (typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)) {
        fallback.sfxVolume = Math.max(0, Math.min(1, parsed.sfxVolume));
      }
      if (typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)) {
        fallback.musicVolume = Math.max(0, Math.min(1, parsed.musicVolume));
      }
      if (typeof parsed.muted === 'boolean') {
        fallback.muted = parsed.muted;
      }
      if (typeof parsed.hapticsEnabled === 'boolean') {
        fallback.hapticsEnabled = parsed.hapticsEnabled;
      }
    } catch {
      // Ignore storage errors
    }
    return fallback;
  }

  public bindAutoUnlock(): () => void {
    if (typeof window === 'undefined' || this.autoUnlockBound) {
      return () => {};
    }
    this.autoUnlockBound = true;

    const onFirstGesture = () => {
      this.unlock();
      if (this.ctx && this.ctx.state === 'running') {
        cleanup();
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
      this.autoUnlockBound = false;
    };

    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });

    return cleanup;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();
          this.musicGain = this.ctx.createGain();

          this.sfxGain.connect(this.masterGain);
          this.musicGain.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);

          this.syncMasterGain();
          this.syncSfxGain();
          this.syncMusicGain(0);
          this.noiseBuffer = this.createNoiseBuffer(this.ctx);
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        const p = this.ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.desiredMusicTheme && !this.musicSuspended && this.musicTimerId === null) {
              this.ensureMusicScheduler();
            }
          }).catch(() => {});
        }
      } else if (this.ctx && this.ctx.state === 'running') {
        if (this.desiredMusicTheme && !this.musicSuspended && this.musicTimerId === null) {
          this.ensureMusicScheduler();
        }
      }
    } catch {
      // Guard against restricted WebView audio initialization errors
    }
  }

  private getOutputNode(): AudioNode {
    if (this.sfxGain) return this.sfxGain;
    if (this.masterGain) return this.masterGain;
    return this.ctx!.destination;
  }

  private getTargetMusicGain(): number {
    if (this.muted || this.masterVolume <= 0 || this.musicVolume <= 0 || !this.activeMusicTheme) {
      return 0;
    }
    const base = Math.max(0, Math.min(1, this.musicVolume));
    return this.musicDucked ? base * MUSIC_DUCK_MULTIPLIER : base;
  }

  private syncMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    try {
      const effective =
        this.muted || this.masterVolume <= 0 ? 0 : Math.max(0, Math.min(1, this.masterVolume));
      this.masterGain.gain.setValueAtTime(effective, this.ctx.currentTime);
    } catch {
      // Ignore AudioParam errors
    }
  }

  private syncSfxGain(): void {
    if (!this.ctx || !this.sfxGain) return;
    try {
      const effective =
        this.muted || this.sfxVolume <= 0 ? 0 : Math.max(0, Math.min(1, this.sfxVolume));
      this.sfxGain.gain.setValueAtTime(effective, this.ctx.currentTime);
    } catch {
      // Ignore AudioParam errors
    }
  }

  private syncMusicGain(rampSec = 0.08): void {
    if (!this.ctx || !this.musicGain) return;
    try {
      const now = this.ctx.currentTime;
      const target = this.getTargetMusicGain();
      const g = this.musicGain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      if (rampSec <= 0.005) {
        g.setValueAtTime(target, now);
      } else {
        g.linearRampToValueAtTime(target, now + rampSec);
      }
    } catch {
      // Ignore AudioParam errors
    }
  }

  private clearMusicTimer(): void {
    if (this.musicTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private clearMusicFadeTimer(): void {
    if (this.musicFadeTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.musicFadeTimerId);
      this.musicFadeTimerId = null;
    }
  }

  private ensureMusicScheduler(): void {
    this.clearMusicTimer();
    if (
      typeof window === 'undefined' ||
      !this.activeMusicTheme ||
      this.musicSuspended ||
      !this.ctx
    ) {
      return;
    }
    const pattern = MAP_MUSIC_PATTERNS[this.activeMusicTheme];
    this.musicTimerId = window.setInterval(() => {
      this.tickMusicStep();
    }, pattern.stepMs);
  }

  private tickMusicStep(): void {
    if (
      !this.activeMusicTheme ||
      this.musicSuspended ||
      this.muted ||
      this.masterVolume <= 0 ||
      this.musicVolume <= 0 ||
      !this.ctx ||
      !this.musicGain ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    try {
      const pattern = MAP_MUSIC_PATTERNS[this.activeMusicTheme];
      const idx = this.musicStep % 16;
      this.musicStep = (idx + 1) % 16;
      const t = this.ctx.currentTime;

      // Bass voice
      const bassFreq = pattern.bass[idx];
      if (bassFreq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = pattern.bassWave;
        osc.frequency.setValueAtTime(bassFreq, t);
        gain.gain.setValueAtTime(pattern.bassGain, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + pattern.bassDur);

        if (pattern.bassWave === 'sawtooth') {
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(pattern.bassCutoff, t);
          osc.connect(filter);
          filter.connect(gain);
        } else {
          osc.connect(gain);
        }
        gain.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + pattern.bassDur + 0.01);
      }

      // Lead motif voice
      const leadFreq = pattern.lead[idx];
      if (leadFreq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = pattern.leadWave;
        osc.frequency.setValueAtTime(leadFreq, t);
        gain.gain.setValueAtTime(pattern.leadGain, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + pattern.leadDur);

        if (pattern.leadWave === 'sawtooth' || pattern.leadWave === 'square') {
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1750, t);
          osc.connect(filter);
          filter.connect(gain);
        } else {
          osc.connect(gain);
        }
        gain.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + pattern.leadDur + 0.01);
      }

      // Optional light chime/accent voice
      const accentFreq = pattern.accent ? pattern.accent[idx] : 0;
      if (accentFreq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(accentFreq, t);
        gain.gain.setValueAtTime(0.022, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 0.15);
      }

      // Minimal percussion voice using pre-allocated noise buffer or sub kick
      const perc = pattern.perc[idx];
      if (perc === 1) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(128, t);
        osc.frequency.exponentialRampToValueAtTime(46, t + 0.075);
        gain.gain.setValueAtTime(pattern.percGain * 1.35, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 0.085);
      } else if ((perc === 2 || perc === 3) && this.noiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = perc === 2 ? 'bandpass' : 'highpass';
        filter.frequency.setValueAtTime(perc === 2 ? 1200 : 3800, t);
        const gain = this.ctx.createGain();
        const dur = perc === 2 ? 0.065 : 0.028;
        gain.gain.setValueAtTime(perc === 2 ? pattern.percGain * 0.72 : pattern.percGain * 0.42, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        noise.start(t);
        noise.stop(t + dur + 0.008);
      }
    } catch {
      // Never break the loop on a transient WebView audio error
    }
  }

  public startMusic(themeId: ThemeId, crossfadeMs = 180): void {
    this.desiredMusicTheme = themeId;
    this.musicDucked = false;
    this.musicSuspended = false;
    this.unlock();

    if (this.activeMusicTheme === themeId) {
      this.clearMusicFadeTimer();
      this.syncMusicGain(0.18);
      if (this.musicTimerId === null) {
        this.ensureMusicScheduler();
      }
      return;
    }

    this.clearMusicFadeTimer();

    if (this.activeMusicTheme !== null && this.ctx && this.musicGain && crossfadeMs > 0) {
      try {
        const now = this.ctx.currentTime;
        const g = this.musicGain.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(0, now + crossfadeMs / 1000);
      } catch {
        // Ignore fade errors
      }
      this.musicFadeTimerId = window.setTimeout(() => {
        this.musicFadeTimerId = null;
        if (this.desiredMusicTheme !== themeId) return;
        this.activeMusicTheme = themeId;
        this.musicStep = 0;
        this.ensureMusicScheduler();
        this.syncMusicGain(0.28);
      }, crossfadeMs);
      return;
    }

    this.activeMusicTheme = themeId;
    this.musicStep = 0;
    this.ensureMusicScheduler();
    if (this.ctx && this.musicGain) {
      try {
        this.musicGain.gain.setValueAtTime(0, this.ctx.currentTime);
      } catch {
        // Ignore
      }
    }
    this.syncMusicGain(0.28);
  }

  public duckMusic(ducked: boolean): void {
    if (this.musicDucked === ducked) return;
    this.musicDucked = ducked;
    this.syncMusicGain(ducked ? 0.12 : 0.22);
  }

  public stopMusic(fadeMs = 200): void {
    this.desiredMusicTheme = null;
    this.musicDucked = false;
    this.clearMusicFadeTimer();

    if (!this.activeMusicTheme) {
      this.clearMusicTimer();
      return;
    }

    if (fadeMs <= 0 || !this.ctx || !this.musicGain || typeof window === 'undefined') {
      this.activeMusicTheme = null;
      this.clearMusicTimer();
      this.syncMusicGain(0);
      return;
    }

    try {
      const now = this.ctx.currentTime;
      const g = this.musicGain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(0, now + fadeMs / 1000);
    } catch {
      // Ignore fade errors
    }

    this.activeMusicTheme = null;
    this.musicFadeTimerId = window.setTimeout(() => {
      this.musicFadeTimerId = null;
      if (!this.activeMusicTheme) {
        this.clearMusicTimer();
      }
    }, fadeMs);
  }

  public suspend(): void {
    this.musicSuspended = true;
    this.clearMusicTimer();
    try {
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } catch {
      // Ignore WebView suspend errors
    }
  }

  public resume(): void {
    this.musicSuspended = false;
    try {
      if (this.ctx && this.ctx.state === 'suspended') {
        const p = this.ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.activeMusicTheme && !this.musicSuspended && this.musicTimerId === null) {
              this.ensureMusicScheduler();
            }
          }).catch(() => {});
        }
      } else if (this.activeMusicTheme && this.musicTimerId === null) {
        this.ensureMusicScheduler();
      }
    } catch {
      // Ignore WebView resume errors
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncMasterGain();
    this.syncSfxGain();
    this.syncMusicGain(0.05);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    this.syncMasterGain();
    this.syncMusicGain(0.05);
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    this.syncSfxGain();
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    this.syncMusicGain(0.06);
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setHapticsEnabled(enabled: boolean): void {
    this.hapticsEnabled = enabled;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(HAPTICS_STORAGE_KEY, enabled ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
    }
    if (enabled) {
      this.vibrate(12);
    }
  }

  public isHapticsEnabled(): boolean {
    return this.hapticsEnabled;
  }

  private vibrate(durationMs: number): void {
    if (!this.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(durationMs);
      } catch {
        // Ignore in unsupported or restricted environments
      }
    }
  }

  public vibrateImpact(heavy = false): void {
    if (!this.hapticsEnabled) return;
    const nowMs = performance.now();
    const minInterval = heavy ? 160 : 230;
    if (nowMs - this.lastImpactVibrateAt < minInterval) return;
    this.lastImpactVibrateAt = nowMs;
    this.vibrate(heavy ? 18 : 10);
  }

  public vibratePlayerDamage(): void {
    if (!this.hapticsEnabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastPlayerDamageVibrateAt < 280) return;
    this.lastPlayerDamageVibrateAt = nowMs;
    this.vibrate(30);
  }

  public vibrateBossDefeat(): void {
    this.vibrate(100);
  }

  public playShoot(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastShootAt < 75) return;
    this.lastShootAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, t);
    osc.frequency.exponentialRampToValueAtTime(210, t + 0.055);

    gain.gain.setValueAtTime(0.04, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.065);
  }

  /**
   * Subtle non-fatiguing tick on enemy hit.
   */
  public playEnemyHit(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastHitTickAt < 40) return;
    this.lastHitTickAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(230, t + 0.026);

    gain.gain.setValueAtTime(0.025, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.028);

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.032);
  }

  /**
   * Low filtered noise thump for missile/mortar/boss explosions.
   */
  public playExplosion(heavy = false): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (!heavy && nowMs - this.lastExplosionAt < 65) return;
    this.lastExplosionAt = nowMs;

    const t = this.ctx.currentTime;
    const duration = heavy ? 0.24 : 0.16;

    // Low-pass filtered noise burst
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(heavy ? 420 : 340, t);
      filter.frequency.exponentialRampToValueAtTime(65, t + duration);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(heavy ? 0.14 : 0.085, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.getOutputNode());
      noise.start(t);
      noise.stop(t + duration + 0.01);
    }

    // Subtle low sub-thump body
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(heavy ? 110 : 125, t);
    sub.frequency.exponentialRampToValueAtTime(38, t + duration * 0.85);
    sGain.gain.setValueAtTime(heavy ? 0.11 : 0.065, t);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + duration * 0.9);
    sub.connect(sGain);
    sGain.connect(this.getOutputNode());
    sub.start(t);
    sub.stop(t + duration);
  }

  public playOrbZap(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastZapAt < 65) return;
    this.lastZapAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(840, t + 0.04);

    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.05);
  }

  public playEmpPulse(): void {
    this.vibrateImpact(false);
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastEmpAt < 180) return;
    this.lastEmpAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(860, t);
    osc.frequency.exponentialRampToValueAtTime(190, t + 0.2);

    gain.gain.setValueAtTime(0.065, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.21);

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playGaussFire(evolved = false): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastGaussAt < 70) return;
    this.lastGaussAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = evolved ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(evolved ? 1420 : 1080, t);
    osc.frequency.exponentialRampToValueAtTime(evolved ? 180 : 320, t + (evolved ? 0.11 : 0.065));

    gain.gain.setValueAtTime(evolved ? 0.055 : 0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (evolved ? 0.12 : 0.07));

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + (evolved ? 0.125 : 0.075));

    if (evolved && this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600, t);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.045, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.getOutputNode());
      noise.start(t);
      noise.stop(t + 0.085);
    }
  }

  public playGaussBounce(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastBounceAt < 50) return;
    this.lastBounceAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(1440, t + 0.04);

    gain.gain.setValueAtTime(0.03, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.05);
  }

  public playLightningArc(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastLightningAt < 75) return;
    this.lastLightningAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.045);

    gain.gain.setValueAtTime(0.025, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.055);
  }

  public playTurretDeploy(evolved = false): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastTurretDeployAt < 120) return;
    this.lastTurretDeployAt = nowMs;

    const t = this.ctx.currentTime;
    const notes = evolved ? [340, 520, 740] : [320, 480];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.05, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.08);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.085);
    }
  }

  public playTurretShot(evolved = false): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastTurretShotAt < 65) return;
    this.lastTurretShotAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(evolved ? 680 : 760, t);
    osc.frequency.exponentialRampToValueAtTime(evolved ? 240 : 320, t + 0.038);

    gain.gain.setValueAtTime(0.025, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.042);

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.046);
  }

  /**
   * Pooled & throttled punchy enemy-death pop/thump with strict concurrent-voice cap
   * so large swarms remain crisp without distortion or frame drops.
   */
  public playEnemyDefeat(heavy = false): void {
    if (this.muted || this.sfxVolume <= 0 || this.masterVolume <= 0) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const nowMs = performance.now();
    if (nowMs - this.lastDefeatAt < DEFEAT_COOLDOWN_MS) return;

    // Prune finished voices from the fixed cap tracker
    for (let i = this.defeatVoiceEndsAt.length - 1; i >= 0; i--) {
      if (this.defeatVoiceEndsAt[i] <= nowMs) {
        this.defeatVoiceEndsAt.splice(i, 1);
      }
    }
    if (this.defeatVoiceEndsAt.length >= MAX_CONCURRENT_DEFEAT_VOICES) return;

    this.lastDefeatAt = nowMs;
    const durationMs = heavy ? 115 : 82;
    this.defeatVoiceEndsAt.push(nowMs + durationMs);

    try {
      const t = this.ctx.currentTime;
      const dur = durationMs / 1000;
      const jitter = 0.92 + Math.random() * 0.16;
      const startFreq = (heavy ? 185 : 250) * jitter;
      const endFreq = (heavy ? 54 : 74) * jitter;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = heavy ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur * 0.9);

      gain.gain.setValueAtTime(heavy ? 0.068 : 0.052, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      if (heavy) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(480, t);
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(this.getOutputNode());
      osc.start(t);
      osc.stop(t + dur + 0.008);

      // Subtle crisp pop snap from pre-allocated noise buffer
      if (this.noiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const nFilter = this.ctx.createBiquadFilter();
        nFilter.type = 'bandpass';
        nFilter.frequency.setValueAtTime(heavy ? 750 : 1250, t);
        nFilter.Q.setValueAtTime(1.8, t);
        const nGain = this.ctx.createGain();
        const snapDur = heavy ? 0.05 : 0.03;
        nGain.gain.setValueAtTime(heavy ? 0.05 : 0.032, t);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + snapDur);
        noise.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(this.getOutputNode());
        noise.start(t);
        noise.stop(t + snapDur + 0.008);
      }
    } catch {
      // Guard against WebView audio scheduling errors
    }
  }

  /**
   * XP gem pickup: pitch rises smoothly as gems are collected rapidly.
   */
  public playGemPickup(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastGemAt < 35) return;
    this.lastGemAt = nowMs;

    if (nowMs - this.lastGemComboAt < 450) {
      this.gemCombo = Math.min(12, this.gemCombo + 1);
    } else {
      this.gemCombo = 0;
    }
    this.lastGemComboAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';

    const baseFreq = 680 * Math.pow(1.045, this.gemCombo);
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.22, t + 0.055);

    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.065);
  }

  public playPlayerHit(): void {
    this.vibratePlayerDamage();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastDamageAt < 180) return;
    this.lastDamageAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.13);

    gain.gain.setValueAtTime(0.075, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.15);
  }

  /**
   * 3-note ascending chime for Level Up fanfare.
   */
  public playLevelUp(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.065, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.19);
    }
  }

  /**
   * Brief two-tone alert siren when the Interceptor Fighter Jet boss spawns.
   */
  public playBossSiren(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const tones = [620, 840, 620, 840];
    for (let i = 0; i < tones.length; i++) {
      const start = t + i * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(tones[i], start);
      gain.gain.setValueAtTime(0.038, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.095);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.1);
    }
  }

  public playCrateBreak(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.09);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playSupplyPickup(isNuke = false): void {
    if (isNuke) {
      this.playExplosion(true);
      this.vibrate(80);
      return;
    }
    this.vibrate(12);
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [587.33, 880];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.06, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.15);
    }
  }

  public playOverclockPickup(): void {
    this.vibrate(16);
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [440, 659.25, 880, 1174.66];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.038;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(notes[i], start);
      osc.frequency.exponentialRampToValueAtTime(notes[i] * 1.08, start + 0.11);
      gain.gain.setValueAtTime(i % 2 === 0 ? 0.055 : 0.032, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.14);
    }
  }

  public playBonusMedalPickup(): void {
    this.vibrate(14);
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [987.77, 1318.51, 1567.98];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.16);
    }
  }

  public playEvolution(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.075, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.23);
    }
  }

  public playPurchase(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [659.25, 987.77];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.065, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.15);
    }
  }

  public playEventAlert(isDanger = false): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const tones = isDanger ? [520, 390, 520] : [440, 660];
    for (let i = 0; i < tones.length; i++) {
      const start = t + i * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isDanger ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(tones[i], start);
      gain.gain.setValueAtTime(isDanger ? 0.045 : 0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.12);
    }
  }

  public playRelayComplete(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [587.33, 739.99, 987.77];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.065, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.21);
    }
  }

  public playReroll(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.04;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.1);
    }
  }

  public playBanish(): void {
    this.vibrate(25);
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [392, 261.63];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.04, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.13);
    }
  }

  public playRailSalvoUltimate(): void {
    this.vibrate(45);
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;

    // Hyper-velocity charging chord + rail snap
    const freqs = [520, 1040, 1560];
    for (let i = 0; i < freqs.length; i++) {
      const start = t + i * 0.025;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i], start);
      osc.frequency.exponentialRampToValueAtTime(190, start + 0.19);
      gain.gain.setValueAtTime(0.05, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.21);
    }

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1850, t);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.065, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.getOutputNode());
      noise.start(t);
      noise.stop(t + 0.14);
    }
  }

  public playBastionDropUltimate(): void {
    this.vibrate(45);
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;

    // Hydraulic turret drop thump + protective shield chime
    const notes = [260, 390, 520, 780];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.04;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.16);
    }
  }

  public playAchievementUnlock(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66];
    for (let i = 0; i < notes.length; i++) {
      const start = t + i * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.06, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(start);
      osc.stop(start + 0.23);
    }
  }

  public playZoneTelegraph(kind: 'wind' | 'thermal' | 'swell'): void {
    const now = performance.now();
    if (now - this.lastZoneCueAt < 350) return;
    this.lastZoneCueAt = now;

    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;

    if (kind === 'thermal') {
      const notes = [440, 587.33];
      for (let i = 0; i < notes.length; i++) {
        const start = t + i * 0.075;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], start);
        gain.gain.setValueAtTime(0.035, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
        osc.connect(gain);
        gain.connect(this.getOutputNode());
        osc.start(start);
        osc.stop(start + 0.12);
      }
      return;
    }

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(kind === 'wind' ? 3.2 : 2.2, t);
      filter.frequency.setValueAtTime(kind === 'wind' ? 520 : 280, t);
      filter.frequency.exponentialRampToValueAtTime(kind === 'wind' ? 920 : 420, t + 0.22);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.025, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode());
      noise.start(t);
      noise.stop(t + 0.25);
    }
  }

  public playZoneTrigger(kind: 'wind' | 'thermal' | 'swell'): void {
    if (kind === 'thermal') {
      this.vibrate(14);
    } else if (kind === 'swell') {
      this.vibrate(10);
    }
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;

    if (kind === 'thermal') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.18);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(gain);
      gain.connect(this.getOutputNode());
      osc.start(t);
      osc.stop(t + 0.2);
      return;
    }

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(kind === 'wind' ? 2.4 : 1.6, t);
      filter.frequency.setValueAtTime(kind === 'wind' ? 880 : 360, t);
      filter.frequency.exponentialRampToValueAtTime(kind === 'wind' ? 420 : 190, t + 0.24);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.042, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode());
      noise.start(t);
      noise.stop(t + 0.25);
    }
  }

  /**
   * Triumphant victory fanfare: immediately fades out the map soundtrack
   * so the ascending toy-brass/bell cadence cuts through clearly.
   */
  public playVictory(): void {
    this.stopMusic(90);
    this.vibrate(45);
    if (this.muted || this.sfxVolume <= 0 || this.masterVolume <= 0) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    try {
      const t = this.ctx.currentTime + 0.06;
      const fanfare: Array<{ freq: number; start: number; dur: number; vol: number }> = [
        { freq: 523.25, start: 0.0, dur: 0.14, vol: 0.08 },   // C5
        { freq: 659.25, start: 0.11, dur: 0.14, vol: 0.08 },  // E5
        { freq: 783.99, start: 0.22, dur: 0.16, vol: 0.085 }, // G5
        { freq: 1046.5, start: 0.35, dur: 0.56, vol: 0.095 }, // C6 hold
        { freq: 783.99, start: 0.35, dur: 0.54, vol: 0.055 }, // G5 harmony
        { freq: 659.25, start: 0.35, dur: 0.52, vol: 0.045 }, // E5 harmony
      ];

      for (let i = 0; i < fanfare.length; i++) {
        const note = fanfare[i];
        const s = t + note.start;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i >= 3 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(note.freq, s);
        gain.gain.setValueAtTime(0.001, s);
        gain.gain.linearRampToValueAtTime(note.vol, s + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, s + note.dur);

        if (osc.type === 'sawtooth') {
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(2200, s);
          osc.connect(filter);
          filter.connect(gain);
        } else {
          osc.connect(gain);
        }
        gain.connect(this.getOutputNode());
        osc.start(s);
        osc.stop(s + note.dur + 0.02);
      }

      if (this.noiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(3400, t + 0.35);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.032, t + 0.35);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.getOutputNode());
        noise.start(t + 0.35);
        noise.stop(t + 0.6);
      }
    } catch {
      // Ignore WebView audio scheduling errors
    }
  }

  /**
   * Distinct defeat stinger: fades out the map soundtrack immediately
   * and plays a somber descending cadence.
   */
  public playDefeat(): void {
    this.stopMusic(90);
    this.vibrate(65);
    if (this.muted || this.sfxVolume <= 0 || this.masterVolume <= 0) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    try {
      const t = this.ctx.currentTime + 0.06;
      const cadence: Array<{ freq: number; endFreq: number; start: number; dur: number; vol: number }> = [
        { freq: 220.0, endFreq: 215.0, start: 0.0, dur: 0.24, vol: 0.075 },  // A3
        { freq: 196.0, endFreq: 190.0, start: 0.22, dur: 0.24, vol: 0.072 }, // G3
        { freq: 174.61, endFreq: 168.0, start: 0.44, dur: 0.26, vol: 0.07 }, // F3
        { freq: 146.83, endFreq: 122.0, start: 0.66, dur: 0.62, vol: 0.082 }, // D3 slow drop
      ];

      for (let i = 0; i < cadence.length; i++) {
        const note = cadence[i];
        const s = t + note.start;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = i === cadence.length - 1 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(note.freq, s);
        osc.frequency.exponentialRampToValueAtTime(note.endFreq, s + note.dur);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(i === cadence.length - 1 ? 480 : 880, s);

        gain.gain.setValueAtTime(0.001, s);
        gain.gain.linearRampToValueAtTime(note.vol, s + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, s + note.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.getOutputNode());
        osc.start(s);
        osc.stop(s + note.dur + 0.03);
      }
    } catch {
      // Ignore WebView audio scheduling errors
    }
  }
}

export const soundEngine = new SoundEngine();
