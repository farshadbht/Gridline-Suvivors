/**
 * Zero-asset Web Audio API procedural retro sound synthesizer & haptics manager.
 * Pre-allocates a reusable noise buffer and throttles high-frequency events
 * so rapid combat remains crisp and non-fatiguing on mid-range Android phones.
 */
const HAPTICS_STORAGE_KEY = 'gridline_survivor_haptics_v1';
const SETTINGS_STORAGE_KEY = 'gridline_survivor_settings_v1';

interface PersistedAudioPrefs {
  masterVolume: number;
  sfxVolume: number;
  muted: boolean;
  hapticsEnabled: boolean;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterVolume: number;
  private sfxVolume: number;
  private muted: boolean;
  private hapticsEnabled: boolean;
  private autoUnlockBound = false;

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

  private gemCombo = 0;
  private lastGemComboAt = 0;

  constructor() {
    const prefs = SoundEngine.loadInitialPrefs();
    this.masterVolume = prefs.masterVolume;
    this.sfxVolume = prefs.sfxVolume;
    this.muted = prefs.muted;
    this.hapticsEnabled = prefs.hapticsEnabled;
  }

  private static loadInitialPrefs(): PersistedAudioPrefs {
    const fallback: PersistedAudioPrefs = {
      masterVolume: 0.85,
      sfxVolume: 1.0,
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
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.connect(this.ctx.destination);
        this.syncMasterGain();
        this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private getOutputNode(): AudioNode {
    if (this.masterGain) return this.masterGain;
    return this.ctx!.destination;
  }

  private syncMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const effective =
      this.muted || this.masterVolume <= 0 || this.sfxVolume <= 0
        ? 0
        : Math.max(0, Math.min(1, this.masterVolume)) * Math.max(0, Math.min(1, this.sfxVolume));
    this.masterGain.gain.setValueAtTime(effective, this.ctx.currentTime);
  }

  public suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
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
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    this.syncMasterGain();
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    this.syncMasterGain();
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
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

  public playEnemyDefeat(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastDefeatAt < 45) return;
    this.lastDefeatAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(85, t + 0.07);

    gain.gain.setValueAtTime(0.04, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

    osc.connect(gain);
    gain.connect(this.getOutputNode());
    osc.start(t);
    osc.stop(t + 0.08);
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
}

export const soundEngine = new SoundEngine();
