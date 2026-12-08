import { CHARACTERS } from '../config/characters';
import { GAME_MODES, GameModeId } from '../config/modes';
import { ThemeConfig, ThemeId, THEMES } from '../config/themes';
import {
  createDefaultThreatModifiers,
  getThreatMedalBonusPct,
  ThreatModifiersState,
} from '../config/threats';
import { soundEngine } from './audio';
import {
  ArmoryRanks,
  calculateRunMedals,
  getNextCameraZoom,
  loadCameraZoom,
  saveCameraZoom,
} from './meta';
import type { LiveMilestoneProgressDelta } from './unlocks';
import {
  createCratePool,
  createDamageNumberPool,
  createEnemyPool,
  createFireZonePool,
  createMissilePool,
  createParticlePool,
  createPickupPool,
  createXpGemPool,
  ObjectPool,
} from './pools';
import { getHighestWeaponSummary } from './records';
import { renderFrame } from './renderer';
import {
  ActiveMapEvent,
  AirstrikeCircle,
  BaseUpgradeId,
  CameraZoomLevel,
  CharacterId,
  DamageNumber,
  Enemy,
  EnemyKind,
  FireZone,
  GameState,
  HudEventSummary,
  HudSnapshot,
  JoystickState,
  MapEventType,
  Missile,
  MissileKind,
  Particle,
  ParticleKind,
  Pickup,
  PickupKind,
  PlayerState,
  RunCompletePayload,
  RunMedalReward,
  SupplyCrate,
  UpgradeId,
  UpgradeOption,
  XpGem,
} from './types';
import {
  applyUpgradeToPlayer,
  getEmpStats,
  getMissileStats,
  getMortarStats,
  getOrbStats,
  pickUpgradeOptions,
  replaceBanishedUpgradeOption,
} from './upgrades';

const CRATE_INTERVAL_SEC = 35;
const MAP_EVENT_INTERVAL_SEC = 90;
const MAX_DPR = 1.5;

export class SurvivalEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudChange: (hud: HudSnapshot) => void;
  private onRunComplete?: (payload: RunCompletePayload) => void;
  private onProgressDelta?: (delta: LiveMilestoneProgressDelta) => void;

  private rafId = 0;
  private lastTimestamp = 0;
  private running = false;

  private viewWidth = 800;
  private viewHeight = 450;

  private theme: ThemeConfig = THEMES.desert;
  private selectedCharacterId: CharacterId = 'supreme_leader';
  private modeId: GameModeId = 'blitz';
  private gameSpeed: 1 | 2 = 1;
  private cameraZoom: CameraZoomLevel = loadCameraZoom();
  private threatModifiers: ThreatModifiersState = createDefaultThreatModifiers();

  private gameState: GameState = 'TITLE';
  private pausedBeforePortrait = false;
  private elapsedSec = 0;
  private timeRemaining = 300;
  private spawnTimer = 0.6;
  private droneTimer = 4.5;
  private juggTimer = 8.0;
  private crateTimer = CRATE_INTERVAL_SEC;
  private eventTimer = MAP_EVENT_INTERVAL_SEC;
  private eventDeck: MapEventType[] = ['signal_relay', 'supply_convoy', 'danger_airstrike'];
  private eventDeckIdx = 0;
  private bossMilestone1Spawned = false;
  private bossMilestone2Spawned = false;
  private bossMilestone3Spawned = false;
  private nextEndlessBossSec = 240;
  private nextEnemyUid = 1;

  private camX = 0;
  private camY = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private nukeFlashTimer = 0;

  private readonly player: PlayerState;
  private readonly joystick: JoystickState;
  private readonly keys = {
    up: false,
    down: false,
    left: false,
    right: false,
  };

  private readonly enemies: ObjectPool<Enemy>;
  private readonly missiles: ObjectPool<Missile>;
  private readonly particles: ObjectPool<Particle>;
  private readonly damageNumbers: ObjectPool<DamageNumber>;
  private readonly gems: ObjectPool<XpGem>;
  private readonly crates: ObjectPool<SupplyCrate>;
  private readonly pickups: ObjectPool<Pickup>;
  private readonly fireZones: ObjectPool<FireZone>;
  private readonly mapEvent: ActiveMapEvent;

  private readonly enemyUids: Int32Array;
  private readonly missileHit1: Int32Array;
  private readonly missileHit2: Int32Array;
  private readonly missileHit3: Int32Array;

  private upgradeChoices: UpgradeOption[] = [];
  private rerollsRemaining = 2;
  private banishesRemaining = 2;
  private readonly banishedUpgrades = new Set<BaseUpgradeId>();
  private bossKills = 0;
  private reportedRunKills = 0;
  private reportedRunBossKills = 0;
  private reportedRunWholeSec = 0;
  private lastRunMedals: RunMedalReward | null = null;
  private armoryRanks: ArmoryRanks = {
    maxHp: 0,
    damage: 0,
    moveSpeed: 0,
    medalGain: 0,
    tacticalTokens: 0,
  };

  // 30-frame rolling FPS safeguard for budget mobile devices
  private readonly frameDtBuffer = new Float32Array(30);
  private frameDtIndex = 0;
  private frameDtCount = 0;
  private frameDtSum = 0;
  private lowFpsMode = false;
  private gemMergeTimer = 0.35;
  private activeSmokeCount = 0;
  private dmgThrottleToggle = false;

  private lastHudState: GameState = 'TITLE';
  private lastHudMode: GameModeId = 'blitz';
  private lastHudGameSpeed: 1 | 2 = 1;
  private lastHudZoom: CameraZoomLevel = 0.65;
  private lastHudChar: CharacterId = 'supreme_leader';
  private lastHudSec = -1;
  private lastHudHp = -1;
  private lastHudMaxHp = -1;
  private lastHudXp = -1;
  private lastHudLevel = -1;
  private lastHudKills = -1;
  private lastHudEventKey = '';

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: (hud: HudSnapshot) => void,
    onRunComplete?: (payload: RunCompletePayload) => void,
    initialArmoryRanks?: ArmoryRanks,
    onProgressDelta?: (delta: LiveMilestoneProgressDelta) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.onHudChange = onHudChange;
    this.onRunComplete = onRunComplete;
    this.onProgressDelta = onProgressDelta;
    if (initialArmoryRanks) {
      this.armoryRanks = { ...initialArmoryRanks };
    }

    this.enemies = createEnemyPool(360);
    this.missiles = createMissilePool(280);
    this.particles = createParticlePool(560);
    this.damageNumbers = createDamageNumberPool(25);
    this.gems = createXpGemPool(360);
    this.crates = createCratePool(10);
    this.pickups = createPickupPool(24);
    this.fireZones = createFireZonePool(36);

    this.enemyUids = new Int32Array(360);
    this.missileHit1 = new Int32Array(280);
    this.missileHit2 = new Int32Array(280);
    this.missileHit3 = new Int32Array(280);

    this.player = this.createPlayerForCharacter(this.selectedCharacterId);
    this.mapEvent = this.createInitialMapEvent();
    this.joystick = {
      active: false,
      pointerId: -1,
      originX: 0,
      originY: 0,
      currentX: 0,
      currentY: 0,
      dx: 0,
      dy: 0,
      maxRadius: 56,
    };

    this.resize();
    this.attachEvents();
    this.emitHud(true);
  }

  private createPlayerForCharacter(charId: CharacterId): PlayerState {
    const cfg = CHARACTERS[charId];
    const maxHp = Math.round(cfg.stats.maxHp * (1 + this.armoryRanks.maxHp * 0.05));
    const speed = Math.round(cfg.stats.speed * (1 + this.armoryRanks.moveSpeed * 0.05));
    const damageMultiplier = 1 + this.armoryRanks.damage * 0.05;
    const areaMultiplier = cfg.stats.areaMultiplier;

    return {
      characterId: cfg.id,
      startingWeapon: cfg.startingWeapon,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 17,
      aimAngle: 0,
      hp: maxHp,
      maxHp,
      xp: 0,
      xpToNext: Math.round(25 * GAME_MODES[this.modeId].xpCurveMultiplier),
      level: 1,
      baseSpeed: speed,
      speed,
      basePickupRadius: cfg.stats.pickupRadius,
      pickupRadius: cfg.stats.pickupRadius,
      armorMultiplier: cfg.stats.armorMultiplier,
      damageMultiplier,
      cooldownMultiplier: cfg.stats.cooldownMultiplier,
      projectileSpeedMultiplier: cfg.stats.projectileSpeedMultiplier,
      areaMultiplier,
      xpMultiplier: cfg.stats.xpMultiplier * (this.threatModifiers.hyper_speed ? 1.15 : 1),
      extraUpgradeChoices: cfg.stats.extraUpgradeChoices,
      missileCooldown: 0.15,
      mortarCooldown: 0.25,
      empCooldown: cfg.startingWeapon === 'emp_pulse' ? 0.2 : 0.4,
      orbitAngle: 0,
      bladeSpinAngle: 0,
      orbitRadius: Math.round(76 * areaMultiplier),
      orbSize: Math.round(11 * (1 + (areaMultiplier - 1) * 0.4)),
      ranks: {
        homing_missiles: cfg.startingWeapon === 'homing_missiles' ? 1 : 0,
        isotope_orbs: cfg.startingWeapon === 'isotope_orbs' ? 1 : 0,
        mortar_shells: cfg.startingWeapon === 'mortar_shells' ? 1 : 0,
        emp_pulse: cfg.startingWeapon === 'emp_pulse' ? 1 : 0,
        combat_boots: 0,
        radar_magnet: 0,
        reactive_plating: 0,
      },
      evolutions: {
        swarm_barrage: false,
        plasma_sawblades: false,
        carpet_bombing: false,
      },
      invulnTimer: 0,
      walkPhase: 0,
      muzzleFlashTimer: 0,
      kills: 0,
      gemsCollected: 0,
    };
  }

  public setTheme(themeId: ThemeId): void {
    this.theme = THEMES[themeId];
  }

  public setMode(modeId: GameModeId): void {
    this.modeId = modeId;
    if (this.gameState === 'TITLE') {
      this.elapsedSec = 0;
      this.timeRemaining = GAME_MODES[modeId].durationSec ?? 0;
      this.player.xpToNext = Math.round(25 * GAME_MODES[modeId].xpCurveMultiplier);
      this.emitHud(true);
    }
  }

  public toggleGameSpeed(): 1 | 2 {
    this.gameSpeed = this.gameSpeed === 1 ? 2 : 1;
    this.emitHud(true);
    return this.gameSpeed;
  }

  public getCameraZoom(): CameraZoomLevel {
    return this.cameraZoom;
  }

  public setCameraZoom(zoom: CameraZoomLevel): void {
    this.cameraZoom = zoom;
    saveCameraZoom(zoom);
    this.emitHud(true);
  }

  public cycleCameraZoom(): CameraZoomLevel {
    const next = getNextCameraZoom(this.cameraZoom);
    this.setCameraZoom(next);
    return next;
  }

  public setThreatModifiers(threats: ThreatModifiersState): void {
    this.threatModifiers = { ...threats };
    if (this.gameState === 'TITLE') {
      const cx = this.player.x;
      const cy = this.player.y;
      const aim = this.player.aimAngle;
      Object.assign(this.player, this.createPlayerForCharacter(this.selectedCharacterId));
      this.player.x = cx;
      this.player.y = cy;
      this.player.aimAngle = aim;
      this.emitHud(true);
    }
  }

  public setArmoryRanks(ranks: ArmoryRanks): void {
    this.armoryRanks = { ...ranks };
    if (this.gameState === 'TITLE') {
      const cx = this.player.x;
      const cy = this.player.y;
      const aim = this.player.aimAngle;
      Object.assign(this.player, this.createPlayerForCharacter(this.selectedCharacterId));
      this.player.x = cx;
      this.player.y = cy;
      this.player.aimAngle = aim;
      this.emitHud(true);
    }
  }

  public setCharacter(charId: CharacterId): void {
    this.selectedCharacterId = charId;
    if (this.gameState === 'TITLE') {
      const cx = this.player.x;
      const cy = this.player.y;
      const aim = this.player.aimAngle;
      Object.assign(this.player, this.createPlayerForCharacter(charId));
      this.player.x = cx;
      this.player.y = cy;
      this.player.aimAngle = aim;
      this.emitHud(true);
    }
  }

  public startLoop(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.detachEvents();
  }

  public startNewGame(): void {
    soundEngine.unlock();
    this.enemies.clear();
    this.missiles.clear();
    this.particles.clear();
    this.damageNumbers.clear();
    this.gems.clear();
    this.crates.clear();
    this.pickups.clear();
    this.fireZones.clear();

    const fresh = this.createPlayerForCharacter(this.selectedCharacterId);
    Object.assign(this.player, fresh);

    this.camX = 0;
    this.camY = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.nukeFlashTimer = 0;
    this.elapsedSec = 0;
    this.timeRemaining = GAME_MODES[this.modeId].durationSec ?? 0;
    this.gameSpeed = 1;
    this.spawnTimer = 0.4;
    this.droneTimer = 3.0;
    this.juggTimer = 5.0;
    this.crateTimer = CRATE_INTERVAL_SEC;
    this.eventTimer = MAP_EVENT_INTERVAL_SEC;
    this.resetEventDeck();
    this.clearMapEvent();
    this.bossMilestone1Spawned = false;
    this.bossMilestone2Spawned = false;
    this.bossMilestone3Spawned = false;
    this.nextEndlessBossSec = 240;
    this.bossKills = 0;
    this.reportedRunKills = 0;
    this.reportedRunBossKills = 0;
    this.reportedRunWholeSec = 0;
    this.lastRunMedals = null;
    this.upgradeChoices = [];
    this.banishedUpgrades.clear();
    const extraTokens = this.armoryRanks.tacticalTokens;
    this.rerollsRemaining = 2 + extraTokens;
    this.banishesRemaining = 2 + extraTokens;
    this.activeSmokeCount = 0;
    this.resetFpsMonitor();
    this.clearJoystick();

    this.gameState = 'PLAYING';
    this.pausedBeforePortrait = false;

    // Initial Rookie Trooper group
    this.spawnTrooperGroup(this.applySwarmCount(4));

    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      this.clearJoystick();
      this.emitHud(true);
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.resetFpsMonitor();
      this.emitHud(true);
    }
  }

  public setPortraitLocked(isPortrait: boolean): void {
    if (isPortrait) {
      if (this.gameState === 'PLAYING') {
        this.pausedBeforePortrait = true;
        this.gameState = 'PAUSED';
        this.clearJoystick();
        this.emitHud(true);
      }
    } else if (this.pausedBeforePortrait) {
      this.pausedBeforePortrait = false;
      if (this.gameState === 'PAUSED') {
        this.gameState = 'PLAYING';
        this.lastTimestamp = performance.now();
        this.resetFpsMonitor();
        this.emitHud(true);
      }
    }
  }

  public selectUpgrade(upgradeId: UpgradeId): void {
    if (this.gameState !== 'LEVEL_UP') return;
    const isEvo =
      upgradeId === 'swarm_barrage' ||
      upgradeId === 'plasma_sawblades' ||
      upgradeId === 'carpet_bombing';
    applyUpgradeToPlayer(this.player, upgradeId);
    if (isEvo) {
      soundEngine.playEvolution();
      this.spawnRing(this.player.x, this.player.y, '#FACC15', 75);
      this.onProgressDelta?.({ evolvedWeaponDelta: 1 });
    }
    this.upgradeChoices = [];
    this.gameState = 'PLAYING';
    this.lastTimestamp = performance.now();
    this.resetFpsMonitor();
    this.emitHud(true);
  }

  public rerollUpgrades(): boolean {
    if (this.gameState !== 'LEVEL_UP' || this.rerollsRemaining <= 0) {
      return false;
    }
    const excludeIds = new Set<UpgradeId>();
    for (let i = 0; i < this.upgradeChoices.length; i++) {
      excludeIds.add(this.upgradeChoices[i].id);
    }
    this.rerollsRemaining--;
    this.upgradeChoices = pickUpgradeOptions(
      this.player.ranks,
      this.player.evolutions,
      3 + this.player.extraUpgradeChoices,
      this.banishedUpgrades,
      excludeIds
    );
    soundEngine.playReroll();
    this.emitHud(true);
    return true;
  }

  public banishUpgrade(upgradeId: UpgradeId): boolean {
    if (this.gameState !== 'LEVEL_UP' || this.banishesRemaining <= 0) {
      return false;
    }
    if (
      upgradeId === 'supply_drop' ||
      upgradeId === 'swarm_barrage' ||
      upgradeId === 'plasma_sawblades' ||
      upgradeId === 'carpet_bombing'
    ) {
      return false;
    }
    this.banishesRemaining--;
    this.banishedUpgrades.add(upgradeId);
    this.upgradeChoices = replaceBanishedUpgradeOption(
      this.player.ranks,
      this.player.evolutions,
      this.banishedUpgrades,
      this.upgradeChoices,
      upgradeId
    );
    soundEngine.playBanish();
    this.emitHud(true);
    return true;
  }

  public returnToTitle(): void {
    this.enemies.clear();
    this.missiles.clear();
    this.particles.clear();
    this.damageNumbers.clear();
    this.gems.clear();
    this.crates.clear();
    this.pickups.clear();
    this.fireZones.clear();
    Object.assign(this.player, this.createPlayerForCharacter(this.selectedCharacterId));
    this.clearJoystick();
    this.shakeTimer = 0;
    this.nukeFlashTimer = 0;
    this.bossKills = 0;
    this.reportedRunKills = 0;
    this.reportedRunBossKills = 0;
    this.reportedRunWholeSec = 0;
    this.lastRunMedals = null;
    this.upgradeChoices = [];
    this.banishedUpgrades.clear();
    const extraTokens = this.armoryRanks.tacticalTokens;
    this.rerollsRemaining = 2 + extraTokens;
    this.banishesRemaining = 2 + extraTokens;
    this.activeSmokeCount = 0;
    this.resetFpsMonitor();
    this.elapsedSec = 0;
    this.gameSpeed = 1;
    this.timeRemaining = GAME_MODES[this.modeId].durationSec ?? 0;
    this.eventTimer = MAP_EVENT_INTERVAL_SEC;
    this.clearMapEvent();
    this.bossMilestone1Spawned = false;
    this.bossMilestone2Spawned = false;
    this.bossMilestone3Spawned = false;
    this.nextEndlessBossSec = 240;
    this.gameState = 'TITLE';
    this.emitHud(true);
  }

  public devLevelUp(): boolean {
    if (
      this.gameState !== 'PLAYING' &&
      this.gameState !== 'PAUSED' &&
      this.gameState !== 'LEVEL_UP'
    ) {
      return false;
    }
    const p = this.player;
    const xpMult = GAME_MODES[this.modeId].xpCurveMultiplier;
    p.level++;
    p.xp = 0;
    p.xpToNext = Math.round(p.xpToNext * 1.32 + 15 * xpMult);
    this.spawnRing(p.x, p.y, '#38BDF8', 58);
    soundEngine.playLevelUp();
    this.upgradeChoices = pickUpgradeOptions(
      p.ranks,
      p.evolutions,
      3 + p.extraUpgradeChoices,
      this.banishedUpgrades
    );
    this.gameState = 'LEVEL_UP';
    this.clearJoystick();
    this.emitHud(true);
    return true;
  }

  public devSpawnBossNow(): boolean {
    if (this.gameState !== 'PLAYING' && this.gameState !== 'PAUSED') {
      return false;
    }
    this.spawnBossWave(this.elapsedSec >= 150 ? 2 : 1);
    return true;
  }

  public devHealFull(): boolean {
    if (
      this.gameState !== 'PLAYING' &&
      this.gameState !== 'PAUSED' &&
      this.gameState !== 'LEVEL_UP'
    ) {
      return false;
    }
    const p = this.player;
    p.hp = p.maxHp;
    this.spawnRing(p.x, p.y, '#10B981', 52);
    this.spawnHitSparks(p.x, p.y, '#4ADE80', 10);
    soundEngine.playSupplyPickup(false);
    this.emitHud(true);
    return true;
  }

  public resize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    this.viewWidth = w;
    this.viewHeight = h;

    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private clearJoystick(): void {
    this.joystick.active = false;
    this.joystick.pointerId = -1;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.gameState !== 'PLAYING') return;
    if (this.joystick.active) return;

    soundEngine.unlock();
    this.joystick.active = true;
    this.joystick.pointerId = e.pointerId;
    this.joystick.originX = e.clientX;
    this.joystick.originY = e.clientY;
    this.joystick.currentX = e.clientX;
    this.joystick.currentY = e.clientY;
    this.joystick.dx = 0;
    this.joystick.dy = 0;

    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.joystick.active || e.pointerId !== this.joystick.pointerId) return;

    const rawDx = e.clientX - this.joystick.originX;
    const rawDy = e.clientY - this.joystick.originY;
    const dist = Math.hypot(rawDx, rawDy);
    const maxR = this.joystick.maxRadius;

    if (dist > maxR && dist > 0) {
      const scale = maxR / dist;
      this.joystick.currentX = this.joystick.originX + rawDx * scale;
      this.joystick.currentY = this.joystick.originY + rawDy * scale;
    } else {
      this.joystick.currentX = e.clientX;
      this.joystick.currentY = e.clientY;
    }

    if (dist < 4) {
      this.joystick.dx = 0;
      this.joystick.dy = 0;
    } else {
      const clampedMag = Math.min(dist, maxR) / maxR;
      this.joystick.dx = (rawDx / dist) * clampedMag;
      this.joystick.dy = (rawDy / dist) * clampedMag;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.joystick.active || e.pointerId !== this.joystick.pointerId) return;
    this.clearJoystick();
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.up = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.down = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = true;
        break;
      case 'Escape':
      case 'KeyP':
        if (this.gameState === 'PLAYING' || this.gameState === 'PAUSED') {
          this.togglePause();
        }
        break;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.up = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.down = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = false;
        break;
    }
  };

  private handleBlur = (): void => {
    this.keys.up = false;
    this.keys.down = false;
    this.keys.left = false;
    this.keys.right = false;
    this.clearJoystick();
  };

  private attachEvents(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
  }

  private detachEvents(): void {
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private loop = (now: number): void => {
    if (!this.running) return;
    const rawDt = (now - this.lastTimestamp) * 0.001;
    this.lastTimestamp = now;
    const dt = rawDt > 0.05 ? 0.05 : rawDt < 0 ? 0 : rawDt;

    if (this.gameState === 'TITLE') {
      this.camX += 26 * dt;
      this.camY += 14 * dt;
      this.player.x = this.camX;
      this.player.y = this.camY;
      this.player.aimAngle += 0.65 * dt;
      this.player.orbitAngle += 2.4 * dt;
    } else if (this.gameState === 'PLAYING') {
      this.recordFrameTiming(rawDt);
      const steps = this.gameSpeed;
      for (let s = 0; s < steps; s++) {
        if (this.gameState !== 'PLAYING') break;
        this.update(dt);
      }
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0 && this.gameState === 'PLAYING') {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.38);
      shakeX = (Math.random() - 0.5) * 2 * mag;
      shakeY = (Math.random() - 0.5) * 2 * mag;
    }

    renderFrame({
      ctx: this.ctx,
      width: this.viewWidth,
      height: this.viewHeight,
      camX: this.camX,
      camY: this.camY,
      cameraZoom: this.cameraZoom,
      shakeX,
      shakeY,
      nukeFlashTimer: this.nukeFlashTimer,
      theme: this.theme,
      player: this.player,
      enemies: this.enemies,
      missiles: this.missiles,
      particles: this.particles,
      damageNumbers: this.damageNumbers,
      gems: this.gems,
      crates: this.crates,
      pickups: this.pickups,
      fireZones: this.fireZones,
      mapEvent: this.mapEvent,
      joystick: this.joystick,
    });

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    const p = this.player;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.nukeFlashTimer > 0) {
      this.nukeFlashTimer = Math.max(0, this.nukeFlashTimer - dt);
    }

    const modeCfg = GAME_MODES[this.modeId];
    this.elapsedSec += dt;
    if (modeCfg.durationSec !== null) {
      this.timeRemaining = Math.max(0, modeCfg.durationSec - this.elapsedSec);
      if (this.elapsedSec >= modeCfg.durationSec) {
        this.timeRemaining = 0;
        this.finishRun(true);
        return;
      }
    } else {
      this.timeRemaining = 0;
    }

    // Player movement
    let moveX = this.joystick.dx;
    let moveY = this.joystick.dy;

    let kx = 0;
    let ky = 0;
    if (this.keys.left) kx -= 1;
    if (this.keys.right) kx += 1;
    if (this.keys.up) ky -= 1;
    if (this.keys.down) ky += 1;

    if (kx !== 0 || ky !== 0) {
      const kLen = Math.hypot(kx, ky);
      moveX += kx / kLen;
      moveY += ky / kLen;
    }

    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    p.vx = moveX * p.speed;
    p.vy = moveY * p.speed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (mag > 0.05) {
      p.walkPhase += dt * 13;
    }

    this.camX = p.x;
    this.camY = p.y;

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.muzzleFlashTimer > 0) p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - dt);

    // Wave Director, 35s Tactical Supply Crates, & 90s Dynamic Map Events
    this.updateWaveDirector(dt);

    this.crateTimer -= dt;
    if (this.crateTimer <= 0) {
      this.crateTimer = CRATE_INTERVAL_SEC;
      this.spawnSupplyCrate();
    }

    this.eventTimer -= dt;
    if (this.eventTimer <= 0) {
      this.eventTimer += MAP_EVENT_INTERVAL_SEC;
      this.spawnNextMapEvent();
    }
    if (this.mapEvent.active) {
      this.updateMapEvent(dt);
    }

    // Character facing angle (targets nearest enemy, convoy truck, or supply crate)
    const nearestIdx = this.findNearestEnemyIndex(p.x, p.y, 520);
    const convoyTargetActive =
      this.mapEvent.active &&
      this.mapEvent.type === 'supply_convoy' &&
      Math.hypot(this.mapEvent.convoyX - p.x, this.mapEvent.convoyY - p.y) <= 520;
    const nearestCrateIdx =
      nearestIdx === -1 && !convoyTargetActive ? this.findNearestCrateIndex(p.x, p.y, 420) : -1;
    if (nearestIdx !== -1) {
      const target = this.enemies.items[nearestIdx];
      p.aimAngle = Math.atan2(target.y - p.y, target.x - p.x);
    } else if (convoyTargetActive) {
      p.aimAngle = Math.atan2(this.mapEvent.convoyY - p.y, this.mapEvent.convoyX - p.x);
    } else if (nearestCrateIdx !== -1) {
      const crate = this.crates.items[nearestCrateIdx];
      p.aimAngle = Math.atan2(crate.y - p.y, crate.x - p.x);
    } else if (mag > 0.1) {
      p.aimAngle = Math.atan2(moveY, moveX);
    }

    // 1. Homing Micro-Missiles / Evolved Swarm Barrage
    if (p.ranks.homing_missiles > 0) {
      p.missileCooldown -= dt;
      if (
        p.missileCooldown <= 0 &&
        (nearestIdx !== -1 || convoyTargetActive || nearestCrateIdx !== -1)
      ) {
        const evolved = p.evolutions.swarm_barrage;
        const stats = getMissileStats(p.ranks.homing_missiles, evolved);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        this.fireHomingVolley(p.aimAngle, stats.count, dmg, stats.speed, evolved);
        p.missileCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 2. Orbiting Isotope Orbs / Evolved Plasma Sawblades
    if (p.ranks.isotope_orbs > 0) {
      const evolved = p.evolutions.plasma_sawblades;
      const stats = getOrbStats(p.ranks.isotope_orbs, evolved);
      p.orbitAngle += stats.spinSpeed * dt;
      if (evolved) {
        p.bladeSpinAngle += 14 * dt;
      }
      const dmg = Math.round(stats.damage * p.damageMultiplier);
      this.updateIsotopeOrbs(stats.count, dmg, stats.knockback, stats.hitCooldown, evolved);
    }

    // 3. Tactical Mortar Shells / Evolved Carpet Bombing
    if (p.ranks.mortar_shells > 0) {
      p.mortarCooldown -= dt;
      if (p.mortarCooldown <= 0) {
        const evolved = p.evolutions.carpet_bombing;
        const stats = getMortarStats(p.ranks.mortar_shells, evolved);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        const splashR = Math.round(stats.splashRadius * p.areaMultiplier);
        this.fireMortarVolley(stats.count, splashR, dmg, evolved);
        p.mortarCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 4. EMP Shockwave Pulse
    if (p.ranks.emp_pulse > 0) {
      p.empCooldown -= dt;
      if (p.empCooldown <= 0) {
        const stats = getEmpStats(p.ranks.emp_pulse);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        const radius = Math.round(stats.radius * p.areaMultiplier);
        this.triggerEmpPulse(radius, dmg, stats.stunDuration);
        p.empCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    this.updateMissiles(dt);
    this.updateFireZones(dt);
    this.updateEnemies(dt);
    this.updateCrates(dt);
    this.updatePickups(dt);
    this.updateGems(dt);
    this.updateParticles(dt);
    this.updateDamageNumbers(dt);
    this.flushLiveMilestoneProgress();

    this.emitHud(false);
  }

  private flushLiveMilestoneProgress(): void {
    if (!this.onProgressDelta) return;
    const wholeSec = Math.floor(this.elapsedSec);
    const killsDelta = this.player.kills - this.reportedRunKills;
    const bossKillsDelta = this.bossKills - this.reportedRunBossKills;
    if (killsDelta <= 0 && bossKillsDelta <= 0 && wholeSec <= this.reportedRunWholeSec) {
      return;
    }
    if (killsDelta > 0) this.reportedRunKills = this.player.kills;
    if (bossKillsDelta > 0) this.reportedRunBossKills = this.bossKills;
    if (wholeSec > this.reportedRunWholeSec) this.reportedRunWholeSec = wholeSec;
    this.onProgressDelta({
      killsDelta: killsDelta > 0 ? killsDelta : undefined,
      bossKillsDelta: bossKillsDelta > 0 ? bossKillsDelta : undefined,
      survivalSec: wholeSec,
    });
  }

  private applySwarmCount(baseCount: number): number {
    if (!this.threatModifiers.double_swarm) return baseCount;
    const raw = baseCount * 1.4;
    const whole = Math.floor(raw);
    return whole + (Math.random() < raw - whole ? 1 : 0);
  }

  private spawnBossWave(tier: number, baseCount = 1): void {
    const count = this.threatModifiers.twin_air_wing ? Math.max(2, baseCount) : baseCount;
    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      this.spawnBossJet(tier, baseAngle + (i / count) * Math.PI * 2, i === 0);
    }
  }

  private updateWaveDirector(dt: number): void {
    const elapsed = this.elapsedSec;

    if (this.modeId === 'blitz') {
      const progress = Math.min(1, elapsed / 300);

      // Boss 1 at 2:30 (150s) and Boss 2 at 4:30 (270s)
      if (!this.bossMilestone1Spawned && elapsed >= 150) {
        this.bossMilestone1Spawned = true;
        this.spawnBossWave(1);
      }
      if (!this.bossMilestone2Spawned && elapsed >= 270) {
        this.bossMilestone2Spawned = true;
        this.spawnBossWave(2);
      }

      // 0:00+: Rookie Troopers
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = Math.max(1.05, 2.35 - progress * 1.25);
        const groupSize = elapsed > 180 ? 5 : elapsed > 90 ? 4 : 3;
        this.spawnTrooperGroup(this.applySwarmCount(groupSize));
      }

      // 1:00+: Recon Drones
      if (elapsed >= 60) {
        this.droneTimer -= dt;
        if (this.droneTimer <= 0) {
          this.droneTimer = Math.max(2.1, 4.2 - progress * 1.8);
          const lineCount = elapsed > 190 ? 4 : 3;
          this.spawnDroneDiagonalSquad(this.applySwarmCount(lineCount));
        }
      }

      // 2:00+: Heavy Juggernauts
      if (elapsed >= 120) {
        this.juggTimer -= dt;
        if (this.juggTimer <= 0) {
          this.juggTimer = Math.max(3.6, 6.8 - progress * 2.6);
          const baseCount = elapsed > 210 ? 2 : 1;
          const count = this.applySwarmCount(baseCount);
          for (let i = 0; i < count; i++) {
            this.spawnJuggernaut();
          }
        }
      }
      return;
    }

    if (this.modeId === 'operation') {
      // 15 Min Full Operation: three 5-minute phases + bosses at 5:00, 10:00, and double-jet at 14:30
      if (!this.bossMilestone1Spawned && elapsed >= 300) {
        this.bossMilestone1Spawned = true;
        this.spawnBossWave(1);
      }
      if (!this.bossMilestone2Spawned && elapsed >= 600) {
        this.bossMilestone2Spawned = true;
        this.spawnBossWave(2);
      }
      if (!this.bossMilestone3Spawned && elapsed >= 870) {
        this.bossMilestone3Spawned = true;
        this.spawnBossWave(2, 2);
      }

      const phaseProgress = Math.min(1, elapsed / 900);

      // 0:00+: Rookie Troopers scaling across Phases 1 / 2 / 3
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = Math.max(0.85, 2.45 - phaseProgress * 1.6);
        const groupSize = elapsed >= 600 ? 5 : elapsed >= 300 ? 4 : 3;
        this.spawnTrooperGroup(this.applySwarmCount(groupSize));
      }

      // 1:00+: Recon Drones scaling across Phases 1 / 2 / 3
      if (elapsed >= 60) {
        this.droneTimer -= dt;
        if (this.droneTimer <= 0) {
          this.droneTimer = Math.max(1.65, 4.4 - phaseProgress * 2.75);
          const lineCount = elapsed >= 600 ? 5 : elapsed >= 300 ? 4 : 3;
          this.spawnDroneDiagonalSquad(this.applySwarmCount(lineCount));
        }
      }

      // 2:00+: Heavy Juggernauts scaling across Phases 1 / 2 / 3
      if (elapsed >= 120) {
        this.juggTimer -= dt;
        if (this.juggTimer <= 0) {
          this.juggTimer = Math.max(2.8, 7.2 - phaseProgress * 4.4);
          const baseCount = elapsed >= 720 ? 3 : elapsed >= 420 ? 2 : 1;
          const count = this.applySwarmCount(baseCount);
          for (let i = 0; i < count; i++) {
            this.spawnJuggernaut();
          }
        }
      }
      return;
    }

    // Endless Mode: Boss every 4:00 (240s) + continuous per-minute wave pressure scaling
    const mins = Math.floor(elapsed / 60);

    while (elapsed >= this.nextEndlessBossSec) {
      const tier = this.nextEndlessBossSec >= 480 ? 2 : 1;
      const baseCount = this.nextEndlessBossSec >= 960 ? 2 : 1;
      this.spawnBossWave(tier, baseCount);
      this.nextEndlessBossSec += 240;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.72, 2.35 - mins * 0.14);
      const groupSize = Math.min(7, 3 + Math.floor(mins / 2));
      this.spawnTrooperGroup(this.applySwarmCount(groupSize));
    }

    if (elapsed >= 60) {
      this.droneTimer -= dt;
      if (this.droneTimer <= 0) {
        this.droneTimer = Math.max(1.4, 4.2 - mins * 0.22);
        const lineCount = Math.min(6, 3 + Math.floor(Math.max(0, mins - 1) / 2));
        this.spawnDroneDiagonalSquad(this.applySwarmCount(lineCount));
      }
    }

    if (elapsed >= 120) {
      this.juggTimer -= dt;
      if (this.juggTimer <= 0) {
        this.juggTimer = Math.max(2.2, 6.8 - mins * 0.35);
        const baseCount = Math.min(3, 1 + Math.floor(Math.max(0, mins - 2) / 3));
        const count = this.applySwarmCount(baseCount);
        for (let i = 0; i < count; i++) {
          this.spawnJuggernaut();
        }
      }
    }
  }

  private getEnemyScaling(): {
    trooperHp: number;
    droneHp: number;
    juggHp: number;
    trooperSpeed: number;
    droneSpeed: number;
    juggSpeed: number;
  } {
    const elapsed = this.elapsedSec;
    const hpMult = this.threatModifiers.double_swarm ? 0.85 : 1;
    const speedMult = this.threatModifiers.hyper_speed ? 1.25 : 1;

    if (this.modeId === 'blitz') {
      const progress = Math.min(1, elapsed / 300);
      return {
        trooperHp: (1 + progress * 1.4) * hpMult,
        droneHp: (1 + progress * 1.1) * hpMult,
        juggHp: (1 + progress * 1.45) * hpMult,
        trooperSpeed: Math.round((82 + Math.min(24, elapsed * 0.08)) * speedMult),
        droneSpeed: Math.round((178 + Math.min(42, elapsed * 0.14)) * speedMult),
        juggSpeed: Math.round((62 + Math.min(16, elapsed * 0.05)) * speedMult),
      };
    }

    if (this.modeId === 'operation') {
      // Three 5-minute phases (0-5m, 5-10m, 10-15m)
      const phaseIndex = Math.min(2, Math.floor(elapsed / 300));
      const progress = Math.min(1, elapsed / 900);
      return {
        trooperHp: (1 + progress * 2.8 + phaseIndex * 0.25) * hpMult,
        droneHp: (1 + progress * 2.3 + phaseIndex * 0.2) * hpMult,
        juggHp: (1 + progress * 3.0 + phaseIndex * 0.3) * hpMult,
        trooperSpeed: Math.round((82 + Math.min(34, elapsed * 0.038)) * speedMult),
        droneSpeed: Math.round((178 + Math.min(54, elapsed * 0.06)) * speedMult),
        juggSpeed: Math.round((62 + Math.min(22, elapsed * 0.025)) * speedMult),
      };
    }

    // Endless Mode: continuous HP & speed scaling every minute
    const mins = Math.floor(elapsed / 60);
    const hpScale = 1 + mins * 0.32 + Math.max(0, mins - 5) * 0.12;
    const speedScale = Math.min(2.15, 1 + mins * 0.055) * speedMult;
    return {
      trooperHp: hpScale * hpMult,
      droneHp: hpScale * 0.92 * hpMult,
      juggHp: hpScale * 1.1 * hpMult,
      trooperSpeed: Math.round(82 * speedScale),
      droneSpeed: Math.round(178 * speedScale),
      juggSpeed: Math.round(62 * speedScale),
    };
  }

  private getPerimeterPos(angle: number): { x: number; y: number } {
    const zoom = Math.max(0.4, this.cameraZoom);
    const halfW = (this.viewWidth * 0.5) / zoom + 64;
    const halfH = (this.viewHeight * 0.5) / zoom + 64;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const tx = Math.abs(cos) > 0.0001 ? halfW / Math.abs(cos) : Number.POSITIVE_INFINITY;
    const ty = Math.abs(sin) > 0.0001 ? halfH / Math.abs(sin) : Number.POSITIVE_INFINITY;
    const minDist = Math.max(320, 260 / zoom);
    const dist = Math.max(Math.min(tx, ty), minDist);
    return {
      x: this.player.x + cos * dist,
      y: this.player.y + sin * dist,
    };
  }

  private spawnTrooperGroup(groupSize: number): void {
    const scaling = this.getEnemyScaling();
    const baseAngle = Math.random() * Math.PI * 2;
    const anchor = this.getPerimeterPos(baseAngle);

    for (let i = 0; i < groupSize; i++) {
      if (this.enemies.activeCount >= this.enemies.items.length) break;
      const idx = this.enemies.activeCount;
      const e = this.enemies.acquire();
      if (!e) break;

      const offsetAngle = (i / groupSize) * Math.PI * 2;
      const clusterR = i === 0 ? 0 : 28 + Math.random() * 18;
      e.x = anchor.x + Math.cos(offsetAngle) * clusterR;
      e.y = anchor.y + Math.sin(offsetAngle) * clusterR;
      e.vx = 0;
      e.vy = 0;
      e.kind = EnemyKind.TROOPER;
      e.radius = 15;
      e.maxHp = Math.round(22 * scaling.trooperHp);
      e.hp = e.maxHp;
      e.speed = scaling.trooperSpeed;
      e.damage = 12;
      e.xpValue = 5;
      e.hitFlash = 0;
      e.orbHitTimer = 0;
      e.stunTimer = 0;
      e.wobblePhase = Math.random() * Math.PI * 2;
      e.rotorPhase = 0;
      e.facingAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
      e.bossState = 0;

      this.enemyUids[idx] = this.nextEnemyUid++;
    }
  }

  private spawnDroneDiagonalSquad(count: number): void {
    const scaling = this.getEnemyScaling();

    // Pick one of 4 diagonal corners so drones streak cleanly across the screen
    const cornerIndex = Math.floor(Math.random() * 4);
    const diagAngle = (cornerIndex * Math.PI) / 2 + Math.PI / 4; // 45, 135, 225, 315 deg
    const anchor = this.getPerimeterPos(diagAngle);

    // Diagonal rush vector heading across the player's arena
    const targetX = this.player.x + (Math.random() - 0.5) * 90;
    const targetY = this.player.y + (Math.random() - 0.5) * 90;
    const rushAngle = Math.atan2(targetY - anchor.y, targetX - anchor.x);
    const perpX = -Math.sin(rushAngle);
    const perpY = Math.cos(rushAngle);
    const droneSpeed = scaling.droneSpeed;

    for (let i = 0; i < count; i++) {
      if (this.enemies.activeCount >= this.enemies.items.length) break;
      const idx = this.enemies.activeCount;
      const e = this.enemies.acquire();
      if (!e) break;

      const laneOffset = (i - (count - 1) * 0.5) * 38;
      e.x = anchor.x + perpX * laneOffset;
      e.y = anchor.y + perpY * laneOffset;
      e.vx = Math.cos(rushAngle) * droneSpeed;
      e.vy = Math.sin(rushAngle) * droneSpeed;
      e.kind = EnemyKind.DRONE;
      e.radius = 13;
      e.maxHp = Math.round(13 * scaling.droneHp);
      e.hp = e.maxHp;
      e.speed = droneSpeed;
      e.damage = 10;
      e.xpValue = 8;
      e.hitFlash = 0;
      e.orbHitTimer = 0;
      e.stunTimer = 0;
      e.wobblePhase = 0;
      e.rotorPhase = Math.random() * Math.PI * 2;
      e.facingAngle = rushAngle;
      e.bossState = 0;

      this.enemyUids[idx] = this.nextEnemyUid++;
    }
  }

  private spawnJuggernaut(): void {
    if (this.enemies.activeCount >= this.enemies.items.length) return;
    const idx = this.enemies.activeCount;
    const e = this.enemies.acquire();
    if (!e) return;

    const scaling = this.getEnemyScaling();
    const pos = this.getPerimeterPos(Math.random() * Math.PI * 2);

    e.x = pos.x;
    e.y = pos.y;
    e.vx = 0;
    e.vy = 0;
    e.kind = EnemyKind.JUGGERNAUT;
    e.radius = 23;
    e.maxHp = Math.round(85 * scaling.juggHp);
    e.hp = e.maxHp;
    e.speed = scaling.juggSpeed;
    e.damage = 22;
    e.xpValue = 25;
    e.hitFlash = 0;
    e.orbHitTimer = 0;
    e.stunTimer = 0;
    e.wobblePhase = Math.random() * Math.PI * 2;
    e.rotorPhase = 0;
    e.facingAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    e.bossState = 0;

    this.enemyUids[idx] = this.nextEnemyUid++;
  }

  private spawnBossJet(
    tier: number,
    orbitAngle = Math.random() * Math.PI * 2,
    playSiren = true
  ): void {
    if (this.enemies.activeCount >= this.enemies.items.length) return;
    const idx = this.enemies.activeCount;
    const e = this.enemies.acquire();
    if (!e) return;

    const orbitR = 220;
    const mins = Math.floor(this.elapsedSec / 60);
    const endlessBoost = this.modeId === 'endless' ? 1 + mins * 0.16 : 1;
    const hpMult = this.threatModifiers.double_swarm ? 0.85 : 1;
    const speedMult = this.threatModifiers.hyper_speed ? 1.25 : 1;

    e.x = this.player.x + Math.cos(orbitAngle) * orbitR;
    e.y = this.player.y + Math.sin(orbitAngle) * orbitR;
    e.vx = 0;
    e.vy = 0;
    e.kind = EnemyKind.BOSS_JET;
    e.radius = 32;
    e.maxHp = Math.round((tier === 2 ? 950 : 520) * endlessBoost * hpMult);
    e.hp = e.maxHp;
    e.speed = Math.round(190 * speedMult);
    e.damage = 24;
    e.xpValue = 90;
    e.hitFlash = 0;
    e.orbHitTimer = 0;
    e.stunTimer = 0;
    e.wobblePhase = 0;
    e.rotorPhase = 0;
    e.facingAngle = orbitAngle + Math.PI * 0.5;
    e.bossState = 0; // Start circling arena
    e.bossTimer = 3.8;
    e.bossOrbitAngle = orbitAngle;
    e.laneX1 = 0;
    e.laneY1 = 0;
    e.laneX2 = 0;
    e.laneY2 = 0;
    e.bombTimer = 0;

    this.enemyUids[idx] = this.nextEnemyUid++;
    this.spawnRing(e.x, e.y, '#EF4444', 70);
    if (playSiren) {
      soundEngine.playBossSiren();
    }
  }

  private releaseEnemyAt(index: number): void {
    const last = this.enemies.activeCount - 1;
    if (index !== last) {
      this.enemyUids[index] = this.enemyUids[last];
    }
    this.enemies.release(index);
  }

  private findNearestEnemyIndex(x: number, y: number, maxRange: number): number {
    let bestIdx = -1;
    let bestDistSq = maxRange * maxRange;
    const count = this.enemies.activeCount;
    const items = this.enemies.items;

    for (let i = 0; i < count; i++) {
      const e = items[i];
      const dx = e.x - x;
      const dy = e.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  private findNearestCrateIndex(x: number, y: number, maxRange: number): number {
    let bestIdx = -1;
    let bestDistSq = maxRange * maxRange;
    const count = this.crates.activeCount;
    const items = this.crates.items;

    for (let i = 0; i < count; i++) {
      const c = items[i];
      const dx = c.x - x;
      const dy = c.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  private spawnSupplyCrate(): void {
    const c = this.crates.acquire();
    if (!c) return;
    const pos = this.getPerimeterPos(Math.random() * Math.PI * 2);
    c.x = pos.x;
    c.y = pos.y;
    c.radius = 20;
    c.maxHp = 45;
    c.hp = 45;
    c.hitFlash = 0;
    c.orbHitTimer = 0;
  }

  private createInitialMapEvent(): ActiveMapEvent {
    const circles: AirstrikeCircle[] = [];
    for (let i = 0; i < 12; i++) {
      circles.push({
        active: false,
        x: 0,
        y: 0,
        radius: 74,
        fuse: 0,
        maxFuse: 1.85,
      });
    }
    return {
      active: false,
      type: 'signal_relay',
      label: '',
      accentColor: '#38BDF8',
      targetX: 0,
      targetY: 0,
      relayRadius: 86,
      relayProgress: 0,
      relayTimeLeft: 45,
      relaySwarmTimer: 1.0,
      playerInsideRelay: false,
      convoyStartX: 0,
      convoyStartY: 0,
      convoyEndX: 0,
      convoyEndY: 0,
      convoyX: 0,
      convoyY: 0,
      convoyAngle: 0,
      convoySpeed: 138,
      convoyRadius: 24,
      convoyHp: 160,
      convoyMaxHp: 160,
      convoyHitFlash: 0,
      convoyOrbHitTimer: 0,
      convoySmokeTimer: 0,
      airstrikeWavesLeft: 0,
      airstrikeWaveTimer: 0,
      airstrikeCircles: circles,
    };
  }

  private resetEventDeck(): void {
    this.eventDeck = ['signal_relay', 'supply_convoy', 'danger_airstrike'];
    for (let i = this.eventDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = this.eventDeck[i];
      this.eventDeck[i] = this.eventDeck[j];
      this.eventDeck[j] = tmp;
    }
    this.eventDeckIdx = 0;
  }

  private clearMapEvent(): void {
    this.mapEvent.active = false;
    this.mapEvent.playerInsideRelay = false;
    for (let i = 0; i < this.mapEvent.airstrikeCircles.length; i++) {
      this.mapEvent.airstrikeCircles[i].active = false;
    }
  }

  private spawnNextMapEvent(): void {
    const type = this.eventDeck[this.eventDeckIdx];
    this.eventDeckIdx++;
    if (this.eventDeckIdx >= this.eventDeck.length) {
      this.resetEventDeck();
      if (this.eventDeck[0] === type && this.eventDeck.length > 1) {
        const tmp = this.eventDeck[0];
        this.eventDeck[0] = this.eventDeck[1];
        this.eventDeck[1] = tmp;
      }
    }

    if (type === 'signal_relay') {
      this.startSignalRelay();
    } else if (type === 'supply_convoy') {
      this.startSupplyConvoy();
    } else {
      this.startDangerAirstrike();
    }
  }

  private startSignalRelay(): void {
    const ev = this.mapEvent;
    const angle = Math.random() * Math.PI * 2;
    const dist = 350 + Math.random() * 80;

    this.clearMapEvent();
    ev.active = true;
    ev.type = 'signal_relay';
    ev.label = 'Signal Relay Capture';
    ev.accentColor = '#38BDF8';
    ev.targetX = this.player.x + Math.cos(angle) * dist;
    ev.targetY = this.player.y + Math.sin(angle) * dist;
    ev.relayRadius = 86;
    ev.relayProgress = 0;
    ev.relayTimeLeft = 45;
    ev.relaySwarmTimer = 0.8;
    ev.playerInsideRelay = false;

    this.spawnRing(ev.targetX, ev.targetY, '#38BDF8', 90);
    soundEngine.playEventAlert(false);
  }

  private startSupplyConvoy(): void {
    const ev = this.mapEvent;
    const scaling = this.getEnemyScaling();

    const dir = Math.random() * Math.PI * 2;
    const perpX = -Math.sin(dir);
    const perpY = Math.cos(dir);
    const lateralOffset = (Math.random() < 0.5 ? -1 : 1) * (145 + Math.random() * 65);
    const passX = this.player.x + perpX * lateralOffset;
    const passY = this.player.y + perpY * lateralOffset;

    const halfDiag = Math.hypot(this.viewWidth * 0.5, this.viewHeight * 0.5) / Math.max(0.4, this.cameraZoom);
    const startDist = Math.max(560, Math.round(halfDiag + 80));
    const endDist = Math.max(720, startDist + 180);

    this.clearMapEvent();
    ev.active = true;
    ev.type = 'supply_convoy';
    ev.label = 'Rogue Supply Convoy';
    ev.accentColor = '#F59E0B';
    ev.convoyStartX = passX - Math.cos(dir) * startDist;
    ev.convoyStartY = passY - Math.sin(dir) * startDist;
    ev.convoyEndX = passX + Math.cos(dir) * endDist;
    ev.convoyEndY = passY + Math.sin(dir) * endDist;
    ev.convoyX = ev.convoyStartX;
    ev.convoyY = ev.convoyStartY;
    ev.targetX = ev.convoyX;
    ev.targetY = ev.convoyY;
    ev.convoyAngle = dir;
    ev.convoySpeed = 138;
    ev.convoyRadius = 24;
    ev.convoyMaxHp = Math.round(160 * scaling.trooperHp);
    ev.convoyHp = ev.convoyMaxHp;
    ev.convoyHitFlash = 0;
    ev.convoyOrbHitTimer = 0;
    ev.convoySmokeTimer = 0.05;

    soundEngine.playEventAlert(false);
  }

  private startDangerAirstrike(): void {
    const ev = this.mapEvent;
    const angle = Math.random() * Math.PI * 2;
    const dist = 160 + Math.random() * 90;

    this.clearMapEvent();
    ev.active = true;
    ev.type = 'danger_airstrike';
    ev.label = 'Danger Zone Airstrike';
    ev.accentColor = '#EF4444';
    ev.targetX = this.player.x + Math.cos(angle) * dist;
    ev.targetY = this.player.y + Math.sin(angle) * dist;
    ev.airstrikeWavesLeft = 3;
    ev.airstrikeWaveTimer = 0;

    this.spawnAirstrikeWave();
    ev.airstrikeWavesLeft--;
    ev.airstrikeWaveTimer = 2.6;
    soundEngine.playEventAlert(true);
  }

  private spawnAirstrikeWave(): void {
    const ev = this.mapEvent;
    const count = 4 + (Math.random() < 0.5 ? 1 : 0);
    let spawned = 0;
    for (let i = 0; i < ev.airstrikeCircles.length && spawned < count; i++) {
      const ac = ev.airstrikeCircles[i];
      if (ac.active) continue;
      const a = (spawned / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const d = spawned === 0 ? Math.random() * 45 : 85 + Math.random() * 95;
      ac.active = true;
      ac.x = ev.targetX + Math.cos(a) * d;
      ac.y = ev.targetY + Math.sin(a) * d;
      ac.radius = 68 + Math.random() * 14;
      ac.maxFuse = 1.85;
      ac.fuse = 1.85;
      spawned++;
    }
  }

  private updateMapEvent(dt: number): void {
    const ev = this.mapEvent;
    const p = this.player;

    if (ev.type === 'signal_relay') {
      const dx = p.x - ev.targetX;
      const dy = p.y - ev.targetY;
      ev.playerInsideRelay = dx * dx + dy * dy <= ev.relayRadius * ev.relayRadius;

      if (ev.playerInsideRelay) {
        ev.relayProgress += dt / 8;
        ev.relaySwarmTimer -= dt;
        if (ev.relaySwarmTimer <= 0) {
          ev.relaySwarmTimer = 1.45;
          this.spawnRelayPerimeterSwarm(ev.targetX, ev.targetY, ev.relayRadius + 165, 3);
        }
      } else {
        ev.relayTimeLeft -= dt;
        ev.relaySwarmTimer -= dt;
        if (ev.relaySwarmTimer <= 0) {
          ev.relaySwarmTimer = 2.6;
          this.spawnRelayPerimeterSwarm(ev.targetX, ev.targetY, ev.relayRadius + 165, 2);
        }
        if (ev.relayTimeLeft <= 0) {
          this.clearMapEvent();
          return;
        }
      }

      if (ev.relayProgress >= 1) {
        // Knockback shockwave + Weapon Upgrade Chest drop
        const shockR = 260;
        this.spawnEmpRing(ev.targetX, ev.targetY, shockR);
        this.spawnRing(ev.targetX, ev.targetY, '#10B981', 210);
        this.spawnHitSparks(ev.targetX, ev.targetY, '#FACC15', 16);

        for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
          const e = this.enemies.items[j];
          const edx = e.x - ev.targetX;
          const edy = e.y - ev.targetY;
          const distSq = edx * edx + edy * edy;
          if (distSq <= shockR * shockR) {
            if (e.kind !== EnemyKind.BOSS_JET) {
              const d = Math.sqrt(distSq) || 1;
              e.x += (edx / d) * 115;
              e.y += (edy / d) * 115;
              e.stunTimer = Math.max(e.stunTimer, 0.9);
            }
            this.damageEnemyAt(j, 24, '#38BDF8');
          }
        }

        const pk = this.pickups.acquire();
        if (pk) {
          pk.x = ev.targetX;
          pk.y = ev.targetY;
          pk.radius = 16;
          pk.kind = PickupKind.BOSS_DROP;
          pk.bobPhase = 0;
        }

        soundEngine.playEmpPulse();
        soundEngine.playRelayComplete();
        this.clearMapEvent();
      }
      return;
    }

    if (ev.type === 'supply_convoy') {
      if (ev.convoyHitFlash > 0) ev.convoyHitFlash = Math.max(0, ev.convoyHitFlash - dt);
      if (ev.convoyOrbHitTimer > 0) ev.convoyOrbHitTimer = Math.max(0, ev.convoyOrbHitTimer - dt);

      const dirX = Math.cos(ev.convoyAngle);
      const dirY = Math.sin(ev.convoyAngle);
      ev.convoyX += dirX * ev.convoySpeed * dt;
      ev.convoyY += dirY * ev.convoySpeed * dt;
      ev.targetX = ev.convoyX;
      ev.targetY = ev.convoyY;

      ev.convoySmokeTimer -= dt;
      if (ev.convoySmokeTimer <= 0) {
        ev.convoySmokeTimer = this.lowFpsMode ? 0.14 : 0.07;
        this.spawnSmokePuff(ev.convoyX - dirX * 26, ev.convoyY - dirY * 26);
      }

      // Check if convoy reached far edge exit point
      const remDot = (ev.convoyEndX - ev.convoyX) * dirX + (ev.convoyEndY - ev.convoyY) * dirY;
      if (remDot <= 0) {
        this.clearMapEvent();
      }
      return;
    }

    // Danger Zone Airstrike
    let anyActiveCircle = false;
    const scaling = this.getEnemyScaling();
    const shellEnemyDamage = Math.round(145 * scaling.trooperHp);

    for (let i = 0; i < ev.airstrikeCircles.length; i++) {
      const ac = ev.airstrikeCircles[i];
      if (!ac.active) continue;
      ac.fuse -= dt;
      if (ac.fuse <= 0) {
        ac.active = false;
        this.spawnRing(ac.x, ac.y, '#EF4444', ac.radius);
        this.spawnHitSparks(ac.x, ac.y, '#F97316', 12);
        soundEngine.playExplosion(true);
        this.shakeTimer = Math.max(this.shakeTimer, 0.2);
        this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);

        // Damage player if inside warning circle
        const pdx = p.x - ac.x;
        const pdy = p.y - ac.y;
        const playerHitR = ac.radius + p.radius * 0.7;
        if (pdx * pdx + pdy * pdy <= playerHitR * playerHitR && p.invulnTimer <= 0) {
          this.applyPlayerDamage(22);
          if (this.gameState === 'GAME_OVER') return;
        }

        // Damage enemies inside warning circle so players can kite swarms into blasts
        for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
          const e = this.enemies.items[j];
          const edx = e.x - ac.x;
          const edy = e.y - ac.y;
          const enemyHitR = ac.radius + e.radius;
          if (edx * edx + edy * edy <= enemyHitR * enemyHitR) {
            if (e.kind !== EnemyKind.BOSS_JET) {
              const d = Math.hypot(edx, edy) || 1;
              e.x += (edx / d) * 18;
              e.y += (edy / d) * 18;
            }
            this.damageEnemyAt(j, shellEnemyDamage, '#FB7185');
          }
        }

        // Also damage nearby crates if caught in blast
        for (let cIdx = this.crates.activeCount - 1; cIdx >= 0; cIdx--) {
          const c = this.crates.items[cIdx];
          const cdx = c.x - ac.x;
          const cdy = c.y - ac.y;
          const crateHitR = ac.radius + c.radius;
          if (cdx * cdx + cdy * cdy <= crateHitR * crateHitR) {
            this.damageCrateAt(cIdx, shellEnemyDamage);
          }
        }
      } else {
        anyActiveCircle = true;
      }
    }

    if (ev.airstrikeWavesLeft > 0) {
      ev.airstrikeWaveTimer -= dt;
      if (ev.airstrikeWaveTimer <= 0) {
        // Track slightly toward current arena center so waves stay relevant
        ev.targetX = ev.targetX * 0.55 + p.x * 0.45;
        ev.targetY = ev.targetY * 0.55 + p.y * 0.45;
        this.spawnAirstrikeWave();
        ev.airstrikeWavesLeft--;
        ev.airstrikeWaveTimer = 2.6;
        anyActiveCircle = true;
      }
    }

    if (!anyActiveCircle && ev.airstrikeWavesLeft <= 0) {
      this.clearMapEvent();
    }
  }

  private spawnRelayPerimeterSwarm(
    cx: number,
    cy: number,
    ringRadius: number,
    baseCount: number
  ): void {
    const count = this.applySwarmCount(baseCount);
    const scaling = this.getEnemyScaling();
    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      if (this.enemies.activeCount >= this.enemies.items.length) break;
      const idx = this.enemies.activeCount;
      const e = this.enemies.acquire();
      if (!e) break;

      const a = baseAngle + (i / count) * Math.PI * 2;
      e.x = cx + Math.cos(a) * ringRadius;
      e.y = cy + Math.sin(a) * ringRadius;
      e.vx = 0;
      e.vy = 0;
      e.kind = EnemyKind.TROOPER;
      e.radius = 15;
      e.maxHp = Math.round(22 * scaling.trooperHp);
      e.hp = e.maxHp;
      e.speed = scaling.trooperSpeed;
      e.damage = 12;
      e.xpValue = 5;
      e.hitFlash = 0;
      e.orbHitTimer = 0;
      e.stunTimer = 0;
      e.wobblePhase = Math.random() * Math.PI * 2;
      e.rotorPhase = 0;
      e.facingAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
      e.bossState = 0;

      this.enemyUids[idx] = this.nextEnemyUid++;
    }
  }

  private damageConvoy(amount: number): void {
    const ev = this.mapEvent;
    if (!ev.active || ev.type !== 'supply_convoy') return;

    ev.convoyHp -= amount;
    ev.convoyHitFlash = 0.08;
    this.spawnDamageNumber(ev.convoyX, ev.convoyY - ev.convoyRadius - 8, amount, '#FACC15');
    soundEngine.playEnemyHit();

    if (ev.convoyHp <= 0) {
      const cx = ev.convoyX;
      const cy = ev.convoyY;
      this.spawnHitSparks(cx, cy, '#F59E0B', 20);
      this.spawnRing(cx, cy, '#FACC15', 75);
      soundEngine.playExplosion(true);

      // Cluster of 8 high-value XP gems
      for (let k = 0; k < 8; k++) {
        const g = this.gems.acquire();
        if (!g) break;
        const a = (k / 8) * Math.PI * 2;
        g.x = cx + Math.cos(a) * 18;
        g.y = cy + Math.sin(a) * 18;
        g.vx = Math.cos(a) * 85;
        g.vy = Math.sin(a) * 85;
        g.value = 18;
        g.tier = 2;
        g.radius = 8.5;
        g.magnetized = false;
        g.bobPhase = Math.random() * Math.PI * 2;
      }

      // Guaranteed Medkit pickup
      const pk = this.pickups.acquire();
      if (pk) {
        pk.x = cx;
        pk.y = cy;
        pk.radius = 14;
        pk.kind = PickupKind.MEDKIT;
        pk.bobPhase = 0;
      }

      this.clearMapEvent();
    }
  }

  private fireHomingVolley(
    baseAngle: number,
    count: number,
    damage: number,
    baseSpeed: number,
    evolved: boolean
  ): void {
    const p = this.player;
    const spreadStep = evolved ? 0.14 : 0.24;
    const startAngle = baseAngle - ((count - 1) * spreadStep) * 0.5;
    const speed = baseSpeed * p.projectileSpeedMultiplier;

    for (let i = 0; i < count; i++) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const jitter = evolved ? (Math.random() - 0.5) * 0.12 : 0;
      const angle = startAngle + i * spreadStep + jitter;
      const muzzleX = p.x + Math.cos(angle) * (p.radius + 6);
      const muzzleY = p.y + Math.sin(angle) * (p.radius + 6);

      m.kind = MissileKind.HOMING;
      m.isEvolved = evolved;
      m.leavesFireZone = false;
      m.x = muzzleX;
      m.y = muzzleY;
      m.prevX = muzzleX;
      m.prevY = muzzleY;
      m.vx = Math.cos(angle) * speed;
      m.vy = Math.sin(angle) * speed;
      m.radius = evolved ? 5.5 : 6;
      m.damage = damage;
      m.maxLife = evolved ? 1.85 : 1.65;
      m.life = m.maxLife;
      m.pierce = 0;
      m.smokeTimer = 0.02;

      this.missileHit1[mIdx] = 0;
      this.missileHit2[mIdx] = 0;
      this.missileHit3[mIdx] = 0;
    }

    p.muzzleFlashTimer = 0.065;
    soundEngine.playShoot();
  }

  private fireMortarVolley(
    count: number,
    splashRadius: number,
    damage: number,
    evolved: boolean
  ): void {
    const p = this.player;

    for (let i = 0; i < count; i++) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const angle = Math.random() * Math.PI * 2;
      const dist = evolved ? 70 + Math.random() * 195 : 85 + Math.random() * 155;
      const tx = p.x + Math.cos(angle) * dist;
      const ty = p.y + Math.sin(angle) * dist;

      const speed = (evolved ? 410 : 340) * p.projectileSpeedMultiplier;
      const flightTime = Math.max(0.34, Math.min(0.75, dist / speed));

      m.kind = MissileKind.MORTAR;
      m.isEvolved = evolved;
      m.leavesFireZone = evolved;
      m.startX = p.x;
      m.startY = p.y;
      m.x = p.x;
      m.y = p.y;
      m.prevX = p.x;
      m.prevY = p.y;
      m.targetX = tx;
      m.targetY = ty;
      m.vx = 0;
      m.vy = 0;
      m.radius = evolved ? 8 : 7.5;
      m.damage = damage;
      m.maxLife = flightTime;
      m.life = flightTime;
      m.splashRadius = splashRadius;
      m.arcProgress = 0;
      m.pierce = 0;
      m.smokeTimer = 0;

      this.missileHit1[mIdx] = 0;
      this.missileHit2[mIdx] = 0;
      this.missileHit3[mIdx] = 0;
    }

    p.muzzleFlashTimer = 0.08;
    soundEngine.playShoot();
  }

  private triggerEmpPulse(radius: number, damage: number, stunDuration: number): void {
    const p = this.player;
    this.spawnEmpRing(p.x, p.y, radius);
    soundEngine.playEmpPulse();

    for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
      const e = this.enemies.items[j];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const hitR = radius + e.radius;
      if (dx * dx + dy * dy <= hitR * hitR) {
        this.damageEnemyAt(j, damage, '#38BDF8');
        if (j < this.enemies.activeCount && this.enemies.items[j] === e) {
          e.stunTimer = Math.max(
            e.stunTimer,
            e.kind === EnemyKind.BOSS_JET ? stunDuration * 0.25 : stunDuration
          );
        }
      }
    }

    for (let cIdx = this.crates.activeCount - 1; cIdx >= 0; cIdx--) {
      const c = this.crates.items[cIdx];
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      const hitR = radius + c.radius;
      if (dx * dx + dy * dy <= hitR * hitR) {
        this.damageCrateAt(cIdx, damage);
      }
    }

    if (this.mapEvent.active && this.mapEvent.type === 'supply_convoy') {
      const dx = this.mapEvent.convoyX - p.x;
      const dy = this.mapEvent.convoyY - p.y;
      const hitR = radius + this.mapEvent.convoyRadius;
      if (dx * dx + dy * dy <= hitR * hitR) {
        this.damageConvoy(damage);
      }
    }
  }

  private updateIsotopeOrbs(
    count: number,
    damage: number,
    knockback: number,
    hitCooldown: number,
    evolved: boolean
  ): void {
    const p = this.player;
    const step = (Math.PI * 2) / count;
    const sparkColor = evolved ? '#38BDF8' : '#4ADE80';

    for (let k = 0; k < count; k++) {
      const a = p.orbitAngle + k * step;
      const ox = p.x + Math.cos(a) * p.orbitRadius;
      const oy = p.y + Math.sin(a) * p.orbitRadius;

      for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
        const e = this.enemies.items[j];
        if (e.orbHitTimer > 0) continue;

        const dx = e.x - ox;
        const dy = e.y - oy;
        const hitR = e.radius + p.orbSize;
        if (dx * dx + dy * dy <= hitR * hitR) {
          e.orbHitTimer = hitCooldown;

          if (e.kind !== EnemyKind.BOSS_JET) {
            const pdx = e.x - p.x;
            const pdy = e.y - p.y;
            const pd = Math.hypot(pdx, pdy) || 1;
            e.x += (pdx / pd) * knockback;
            e.y += (pdy / pd) * knockback;
          }

          this.spawnHitSparks(e.x, e.y, sparkColor, 4);
          soundEngine.playOrbZap();
          this.damageEnemyAt(j, damage, sparkColor);
        }
      }

      for (let cIdx = this.crates.activeCount - 1; cIdx >= 0; cIdx--) {
        const c = this.crates.items[cIdx];
        if (c.orbHitTimer > 0) continue;
        const dx = c.x - ox;
        const dy = c.y - oy;
        const hitR = c.radius + p.orbSize;
        if (dx * dx + dy * dy <= hitR * hitR) {
          c.orbHitTimer = hitCooldown;
          this.spawnHitSparks(c.x, c.y, sparkColor, 3);
          soundEngine.playOrbZap();
          this.damageCrateAt(cIdx, damage);
        }
      }

      if (
        this.mapEvent.active &&
        this.mapEvent.type === 'supply_convoy' &&
        this.mapEvent.convoyOrbHitTimer <= 0
      ) {
        const dx = this.mapEvent.convoyX - ox;
        const dy = this.mapEvent.convoyY - oy;
        const hitR = this.mapEvent.convoyRadius + p.orbSize;
        if (dx * dx + dy * dy <= hitR * hitR) {
          this.mapEvent.convoyOrbHitTimer = hitCooldown;
          this.spawnHitSparks(this.mapEvent.convoyX, this.mapEvent.convoyY, sparkColor, 4);
          soundEngine.playOrbZap();
          this.damageConvoy(damage);
        }
      }
    }
  }

  private damageCrateAt(index: number, amount: number): void {
    const c = this.crates.items[index];
    c.hp -= amount;
    c.hitFlash = 0.08;
    this.spawnDamageNumber(c.x, c.y - c.radius - 6, amount, '#FACC15');
    soundEngine.playEnemyHit();

    if (c.hp <= 0) {
      const cx = c.x;
      const cy = c.y;
      soundEngine.playCrateBreak();
      this.spawnHitSparks(cx, cy, '#D97706', 8);
      this.spawnHitSparks(cx, cy, '#FEF08A', 5);
      this.spawnRing(cx, cy, '#FACC15', 38);

      const pk = this.pickups.acquire();
      if (pk) {
        const roll = Math.floor(Math.random() * 3);
        pk.x = cx;
        pk.y = cy;
        pk.radius = 14;
        pk.kind =
          roll === 0
            ? PickupKind.MEDKIT
            : roll === 1
              ? PickupKind.SUPER_MAGNET
              : PickupKind.TACTICAL_NUKE;
        pk.bobPhase = 0;
      }

      this.crates.release(index);
    }
  }

  private damageEnemyAt(index: number, amount: number, numberColor: string): void {
    const e = this.enemies.items[index];
    e.hp -= amount;
    e.hitFlash = 0.08;
    this.spawnDamageNumber(e.x, e.y - e.radius - 6, amount, numberColor);
    soundEngine.playEnemyHit();

    if (e.hp <= 0) {
      this.defeatEnemy(index);
    }
  }

  private releaseMissileAt(index: number): void {
    const last = this.missiles.activeCount - 1;
    if (index !== last) {
      this.missileHit1[index] = this.missileHit1[last];
      this.missileHit2[index] = this.missileHit2[last];
      this.missileHit3[index] = this.missileHit3[last];
    }
    this.missiles.release(index);
  }

  private updateMissiles(dt: number): void {
    for (let i = this.missiles.activeCount - 1; i >= 0; i--) {
      const m = this.missiles.items[i];
      m.prevX = m.x;
      m.prevY = m.y;

      if (m.kind === MissileKind.MORTAR) {
        m.life -= dt;
        const progress = Math.min(1, 1 - m.life / m.maxLife);
        m.arcProgress = progress;
        const groundX = m.startX + (m.targetX - m.startX) * progress;
        const groundY = m.startY + (m.targetY - m.startY) * progress;
        const lift = Math.sin(progress * Math.PI) * 56;
        m.x = groundX;
        m.y = groundY - lift;

        if (m.life <= 0) {
          this.detonateMortar(m.targetX, m.targetY, m.splashRadius, m.damage, m.leavesFireZone);
          this.releaseMissileAt(i);
        }
        continue;
      }

      const targetIdx = this.findNearestEnemyIndex(m.x, m.y, 280);
      const convoyTarget =
        this.mapEvent.active &&
        this.mapEvent.type === 'supply_convoy' &&
        Math.hypot(this.mapEvent.convoyX - m.x, this.mapEvent.convoyY - m.y) <= 320;
      const targetCrateIdx =
        targetIdx === -1 && !convoyTarget ? this.findNearestCrateIndex(m.x, m.y, 280) : -1;
      let tx = 0;
      let ty = 0;
      let hasTarget = false;
      if (convoyTarget && targetIdx === -1) {
        tx = this.mapEvent.convoyX;
        ty = this.mapEvent.convoyY;
        hasTarget = true;
      } else if (targetIdx !== -1) {
        const target = this.enemies.items[targetIdx];
        tx = target.x;
        ty = target.y;
        hasTarget = true;
      } else if (targetCrateIdx !== -1) {
        const crate = this.crates.items[targetCrateIdx];
        tx = crate.x;
        ty = crate.y;
        hasTarget = true;
      }

      if (hasTarget) {
        const desiredAngle = Math.atan2(ty - m.y, tx - m.x);
        const curAngle = Math.atan2(m.vy, m.vx);
        let diff = desiredAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        const maxTurn = (m.isEvolved ? 7.2 : 5.4) * dt;
        const turn = diff > maxTurn ? maxTurn : diff < -maxTurn ? -maxTurn : diff;
        const speed = Math.hypot(m.vx, m.vy);
        const nextAngle = curAngle + turn;
        m.vx = Math.cos(nextAngle) * speed;
        m.vy = Math.sin(nextAngle) * speed;
      }

      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt;

      m.smokeTimer -= dt;
      if (m.smokeTimer <= 0) {
        m.smokeTimer = this.lowFpsMode ? 0.09 : 0.045;
        this.spawnSmokePuff(m.x, m.y);
      }

      if (m.life <= 0) {
        this.releaseMissileAt(i);
        continue;
      }

      let consumed = false;
      for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
        const e = this.enemies.items[j];
        const eUid = this.enemyUids[j];

        if (
          this.missileHit1[i] === eUid ||
          this.missileHit2[i] === eUid ||
          this.missileHit3[i] === eUid
        ) {
          continue;
        }

        const dx = e.x - m.x;
        const dy = e.y - m.y;
        const hitR = e.radius + m.radius;
        if (dx * dx + dy * dy <= hitR * hitR) {
          if (this.missileHit1[i] === 0) this.missileHit1[i] = eUid;
          else if (this.missileHit2[i] === 0) this.missileHit2[i] = eUid;
          else this.missileHit3[i] = eUid;

          if (e.kind !== EnemyKind.BOSS_JET) {
            const mLen = Math.hypot(m.vx, m.vy) || 1;
            e.x += (m.vx / mLen) * 5;
            e.y += (m.vy / mLen) * 5;
          }

          this.spawnHitSparks(
            m.x,
            m.y,
            m.isEvolved ? '#FACC15' : this.theme.explosions.hitSpark,
            3
          );
          soundEngine.playExplosion(false);
          this.damageEnemyAt(j, m.damage, m.isEvolved ? '#FACC15' : '#F8FAFC');

          if (m.pierce > 0) {
            m.pierce--;
          } else {
            consumed = true;
            break;
          }
        }
      }

      if (!consumed) {
        if (this.mapEvent.active && this.mapEvent.type === 'supply_convoy') {
          const dx = this.mapEvent.convoyX - m.x;
          const dy = this.mapEvent.convoyY - m.y;
          const hitR = this.mapEvent.convoyRadius + m.radius;
          if (dx * dx + dy * dy <= hitR * hitR) {
            this.spawnHitSparks(
              m.x,
              m.y,
              m.isEvolved ? '#FACC15' : this.theme.explosions.hitSpark,
              4
            );
            soundEngine.playExplosion(false);
            this.damageConvoy(m.damage);
            consumed = true;
          }
        }
      }

      if (!consumed) {
        for (let cIdx = this.crates.activeCount - 1; cIdx >= 0; cIdx--) {
          const c = this.crates.items[cIdx];
          const dx = c.x - m.x;
          const dy = c.y - m.y;
          const hitR = c.radius + m.radius;
          if (dx * dx + dy * dy <= hitR * hitR) {
            this.spawnHitSparks(
              m.x,
              m.y,
              m.isEvolved ? '#FACC15' : this.theme.explosions.hitSpark,
              3
            );
            soundEngine.playExplosion(false);
            this.damageCrateAt(cIdx, m.damage);
            consumed = true;
            break;
          }
        }
      }

      if (consumed) {
        this.releaseMissileAt(i);
      }
    }
  }

  private detonateMortar(
    bx: number,
    by: number,
    radius: number,
    damage: number,
    leavesFireZone: boolean
  ): void {
    this.spawnRing(bx, by, leavesFireZone ? '#F97316' : this.theme.explosions.mortarRing, radius);
    this.spawnHitSparks(bx, by, this.theme.explosions.mortarCore, 10);
    soundEngine.playExplosion(false);

    if (leavesFireZone) {
      const fz = this.fireZones.acquire();
      if (fz) {
        fz.x = bx;
        fz.y = by;
        fz.radius = radius * 0.72;
        fz.damage = Math.round(14 * this.player.damageMultiplier);
        fz.maxLife = 3.2;
        fz.life = 3.2;
        fz.tickTimer = 0.2;
      }
    }

    for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
      const e = this.enemies.items[j];
      const dx = e.x - bx;
      const dy = e.y - by;
      const blastR = radius + e.radius;
      if (dx * dx + dy * dy <= blastR * blastR) {
        if (e.kind !== EnemyKind.BOSS_JET) {
          const d = Math.hypot(dx, dy) || 1;
          e.x += (dx / d) * 11;
          e.y += (dy / d) * 11;
        }
        this.damageEnemyAt(j, damage, '#FDE047');
      }
    }

    for (let cIdx = this.crates.activeCount - 1; cIdx >= 0; cIdx--) {
      const c = this.crates.items[cIdx];
      const dx = c.x - bx;
      const dy = c.y - by;
      const blastR = radius + c.radius;
      if (dx * dx + dy * dy <= blastR * blastR) {
        this.damageCrateAt(cIdx, damage);
      }
    }

    if (this.mapEvent.active && this.mapEvent.type === 'supply_convoy') {
      const dx = this.mapEvent.convoyX - bx;
      const dy = this.mapEvent.convoyY - by;
      const blastR = radius + this.mapEvent.convoyRadius;
      if (dx * dx + dy * dy <= blastR * blastR) {
        this.damageConvoy(damage);
      }
    }
  }

  private updateFireZones(dt: number): void {
    for (let i = this.fireZones.activeCount - 1; i >= 0; i--) {
      const fz = this.fireZones.items[i];
      fz.life -= dt;
      if (fz.life <= 0) {
        this.fireZones.release(i);
        continue;
      }

      fz.tickTimer -= dt;
      if (fz.tickTimer <= 0) {
        fz.tickTimer = 0.28;
        for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
          const e = this.enemies.items[j];
          const dx = e.x - fz.x;
          const dy = e.y - fz.y;
          const hitR = fz.radius + e.radius * 0.6;
          if (dx * dx + dy * dy <= hitR * hitR) {
            this.damageEnemyAt(j, fz.damage, '#FB923C');
          }
        }
        if (this.mapEvent.active && this.mapEvent.type === 'supply_convoy') {
          const dx = this.mapEvent.convoyX - fz.x;
          const dy = this.mapEvent.convoyY - fz.y;
          const hitR = fz.radius + this.mapEvent.convoyRadius * 0.6;
          if (dx * dx + dy * dy <= hitR * hitR) {
            this.damageConvoy(fz.damage);
          }
        }
      }
    }
  }

  private updateCrates(dt: number): void {
    for (let i = 0; i < this.crates.activeCount; i++) {
      const c = this.crates.items[i];
      if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
      if (c.orbHitTimer > 0) c.orbHitTimer = Math.max(0, c.orbHitTimer - dt);
    }
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    const collectR = p.radius + 16;
    const collectSq = collectR * collectR;

    for (let i = this.pickups.activeCount - 1; i >= 0; i--) {
      const pk = this.pickups.items[i];
      pk.bobPhase += dt * 4.5;

      const dx = p.x - pk.x;
      const dy = p.y - pk.y;
      if (dx * dx + dy * dy <= collectSq) {
        const kind = pk.kind;
        this.pickups.release(i);

        if (kind === PickupKind.MEDKIT) {
          const healAmt = Math.round(p.maxHp * 0.35);
          p.hp = Math.min(p.maxHp, p.hp + healAmt);
          this.spawnRing(p.x, p.y, '#10B981', 48);
          this.spawnHitSparks(p.x, p.y, '#4ADE80', 10);
          soundEngine.playSupplyPickup(false);
        } else if (kind === PickupKind.SUPER_MAGNET) {
          for (let gIdx = 0; gIdx < this.gems.activeCount; gIdx++) {
            this.gems.items[gIdx].magnetized = true;
          }
          this.spawnRing(p.x, p.y, '#38BDF8', 85);
          this.spawnHitSparks(p.x, p.y, '#38BDF8', 12);
          soundEngine.playSupplyPickup(false);
        } else if (kind === PickupKind.TACTICAL_NUKE) {
          this.nukeFlashTimer = 0.38;
          this.shakeTimer = 0.32;
          this.shakeIntensity = 8;
          soundEngine.playSupplyPickup(true);

          const zoom = Math.max(0.4, this.cameraZoom);
          const halfW = (this.viewWidth * 0.5) / zoom + 24;
          const halfH = (this.viewHeight * 0.5) / zoom + 24;
          for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
            const e = this.enemies.items[j];
            if (e.kind === EnemyKind.BOSS_JET) continue;
            if (Math.abs(e.x - this.camX) <= halfW && Math.abs(e.y - this.camY) <= halfH) {
              this.defeatEnemy(j);
            }
          }
        } else if (kind === PickupKind.BOSS_DROP) {
          this.spawnRing(p.x, p.y, '#FACC15', 70);
          soundEngine.playLevelUp();
          this.upgradeChoices = pickUpgradeOptions(
            p.ranks,
            p.evolutions,
            3 + p.extraUpgradeChoices,
            this.banishedUpgrades
          );
          this.gameState = 'LEVEL_UP';
          this.clearJoystick();
          this.emitHud(true);
          return;
        }
      }
    }
  }

  private defeatEnemy(index: number): void {
    const e = this.enemies.items[index];
    const ex = e.x;
    const ey = e.y;
    const kind = e.kind;
    const xpVal = e.xpValue;

    const exPalette = this.theme.explosions;
    if (kind === EnemyKind.BOSS_JET) {
      this.bossKills++;
      // Subtle screen shake + celebratory burst + 100ms vibration on Boss defeat
      this.shakeTimer = 0.38;
      this.shakeIntensity = 9;
      this.spawnHitSparks(ex, ey, exPalette.bossSpark, 24);
      this.spawnRing(ex, ey, '#EF4444', 95);
      soundEngine.playExplosion(true);
      soundEngine.vibrateBossDefeat();

      // Drop 6 high-value Gold/Emerald XP gems
      for (let k = 0; k < 6; k++) {
        const g = this.gems.acquire();
        if (!g) break;
        const a = (k / 6) * Math.PI * 2;
        g.x = ex + Math.cos(a) * 18;
        g.y = ey + Math.sin(a) * 18;
        g.vx = Math.cos(a) * 75;
        g.vy = Math.sin(a) * 75;
        g.value = 15;
        g.tier = 2;
        g.radius = 8.5;
        g.magnetized = false;
        g.bobPhase = Math.random() * Math.PI * 2;
      }

      // Boss Supply Drop chest/pod (can grant ready Weapon Evolutions!)
      const pk = this.pickups.acquire();
      if (pk) {
        pk.x = ex;
        pk.y = ey;
        pk.radius = 15;
        pk.kind = PickupKind.BOSS_DROP;
        pk.bobPhase = 0;
      }
    } else {
      const burstColor =
        kind === EnemyKind.JUGGERNAUT
          ? exPalette.juggernautSpark
          : kind === EnemyKind.DRONE
            ? exPalette.droneSpark
            : exPalette.trooperSpark;

      this.spawnHitSparks(ex, ey, burstColor, kind === EnemyKind.JUGGERNAUT ? 11 : 7);
      if (kind === EnemyKind.JUGGERNAUT) {
        this.spawnRing(ex, ey, exPalette.juggernautSpark, 36);
      }

      if (this.gems.activeCount >= this.gems.items.length - 2) {
        this.mergeNearbyGems();
      }
      const g = this.gems.acquire();
      if (g) {
        g.x = ex;
        g.y = ey;
        g.vx = (Math.random() - 0.5) * 40;
        g.vy = (Math.random() - 0.5) * 40;
        g.value = xpVal;
        g.tier = kind === EnemyKind.JUGGERNAUT ? 2 : kind === EnemyKind.DRONE ? 1 : 0;
        g.radius = kind === EnemyKind.JUGGERNAUT ? 8.5 : 7;
        g.magnetized = false;
        g.bobPhase = Math.random() * Math.PI * 2;
      }
      soundEngine.playEnemyDefeat();
    }

    this.player.kills++;
    this.releaseEnemyAt(index);
  }

  private updateEnemies(dt: number): void {
    const p = this.player;

    for (let i = this.enemies.activeCount - 1; i >= 0; i--) {
      const e = this.enemies.items[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.orbHitTimer > 0) e.orbHitTimer = Math.max(0, e.orbHitTimer - dt);

      if (e.kind === EnemyKind.BOSS_JET) {
        this.updateBossJet(e, dt);
        continue;
      }

      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        if (e.kind !== EnemyKind.DRONE) {
          e.vx = 0;
          e.vy = 0;
        }
        continue;
      }

      if (e.kind === EnemyKind.DRONE) {
        // Recon Drones spin rotors & rush in diagonal lines
        e.rotorPhase += dt * 26;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        // If drone streaks past the zoomed arena, cleanly recycle
        const dxP = p.x - e.x;
        const dyP = p.y - e.y;
        const zoom = Math.max(0.4, this.cameraZoom);
        const despawnDist = Math.max(
          780,
          Math.hypot((this.viewWidth * 0.5) / zoom, (this.viewHeight * 0.5) / zoom) + 180
        );
        if (dxP * dxP + dyP * dyP > despawnDist * despawnDist) {
          this.releaseEnemyAt(i);
          continue;
        }
      } else {
        // Troopers & Juggernauts chase player steadily
        e.wobblePhase += dt * (e.kind === EnemyKind.JUGGERNAUT ? 6 : 9);
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const distSq = dx * dx + dy * dy;

        if (distSq > 1) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          e.vx = nx * e.speed;
          e.vy = ny * e.speed;
          e.facingAngle = Math.atan2(ny, nx);
        } else {
          e.vx = 0;
          e.vy = 0;
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      }

      // Player contact damage
      const cdx = p.x - e.x;
      const cdy = p.y - e.y;
      const touchDist = p.radius + e.radius - 3;
      if (cdx * cdx + cdy * cdy < touchDist * touchDist && p.invulnTimer <= 0) {
        this.applyPlayerDamage(e.damage);
        if (this.gameState === 'GAME_OVER') return;
      }
    }

    // Pairwise separation for ground units (skip Drones & flying Boss Jet)
    const count = this.enemies.activeCount;
    const items = this.enemies.items;
    for (let i = 0; i < count; i++) {
      const a = items[i];
      if (a.kind === EnemyKind.BOSS_JET || a.kind === EnemyKind.DRONE) continue;
      for (let j = i + 1; j < count; j++) {
        const b = items[j];
        if (b.kind === EnemyKind.BOSS_JET || b.kind === EnemyKind.DRONE) continue;
        const sx = b.x - a.x;
        const sy = b.y - a.y;
        const minD = a.radius + b.radius;
        const dSq = sx * sx + sy * sy;
        if (dSq > 0.01 && dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const overlap = (minD - d) * 0.38;
          const nx = sx / d;
          const ny = sy / d;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
        }
      }
    }
  }

  private updateBossJet(e: Enemy, dt: number): void {
    const p = this.player;
    const hyperMult = this.threatModifiers.hyper_speed ? 1.25 : 1;
    const speedScale = (e.stunTimer > 0 ? 0.5 : 1) * hyperMult;
    if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);

    if (e.bossState === 0) {
      // Circle the arena around the player
      e.bossOrbitAngle += 1.25 * speedScale * dt;
      const orbitR = 215;
      const targetX = p.x + Math.cos(e.bossOrbitAngle) * orbitR;
      const targetY = p.y + Math.sin(e.bossOrbitAngle) * orbitR;

      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const move = Math.min(d, 260 * speedScale * dt);
      e.x += (dx / d) * move;
      e.y += (dy / d) * move;
      e.facingAngle = e.bossOrbitAngle + Math.PI * 0.5;

      e.bossTimer -= dt;
      if (e.bossTimer <= 0) {
        // Prepare red dashed airstrike lane passing across player
        const laneAngle = Math.atan2(p.y - e.y, p.x - e.x);
        const halfLen = Math.max(400, Math.round((this.viewWidth * 0.5) / Math.max(0.4, this.cameraZoom) + 80));
        e.laneX1 = p.x - Math.cos(laneAngle) * halfLen;
        e.laneY1 = p.y - Math.sin(laneAngle) * halfLen;
        e.laneX2 = p.x + Math.cos(laneAngle) * halfLen;
        e.laneY2 = p.y + Math.sin(laneAngle) * halfLen;
        e.bossState = 1;
        e.bossTimer = 1.25;
      }
    } else if (e.bossState === 1) {
      // Telegraph red dashed airstrike lane & line up at start of lane
      const dx = e.laneX1 - e.x;
      const dy = e.laneY1 - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const move = Math.min(d, 380 * hyperMult * dt);
      e.x += (dx / d) * move;
      e.y += (dy / d) * move;
      e.facingAngle = Math.atan2(e.laneY2 - e.laneY1, e.laneX2 - e.laneX1);

      e.bossTimer -= dt;
      if (e.bossTimer <= 0) {
        e.bossState = 2;
        e.bombTimer = 0.08;
      }
    } else {
      // Swoop across the telegraphed lane and drop bombs
      const dx = e.laneX2 - e.laneX1;
      const dy = e.laneY2 - e.laneY1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = dx / len;
      const ny = dy / len;
      const swoopSpeed = 510 * speedScale;
      e.x += nx * swoopSpeed * dt;
      e.y += ny * swoopSpeed * dt;
      e.facingAngle = Math.atan2(ny, nx);

      e.bombTimer -= dt;
      if (e.bombTimer <= 0) {
        e.bombTimer = 0.16;
        this.detonateAirstrikeBomb(e.x, e.y);
      }

      // Check if jet completed the pass
      const prog = (e.x - e.laneX1) * nx + (e.y - e.laneY1) * ny;
      if (prog >= len) {
        e.bossState = 0;
        e.bossTimer = 3.6;
        e.bossOrbitAngle = Math.atan2(e.y - p.y, e.x - p.x);
      }
    }
  }

  private detonateAirstrikeBomb(bx: number, by: number): void {
    this.spawnRing(bx, by, '#EF4444', 44);
    this.spawnHitSparks(bx, by, '#FACC15', 6);
    soundEngine.playExplosion(false);

    const p = this.player;
    const dx = p.x - bx;
    const dy = p.y - by;
    const hitR = 40 + p.radius;
    if (dx * dx + dy * dy <= hitR * hitR && p.invulnTimer <= 0) {
      this.applyPlayerDamage(18);
    }
  }

  private applyPlayerDamage(rawDamage: number): void {
    const p = this.player;
    const mitigated = Math.max(1, Math.round(rawDamage * p.armorMultiplier));
    p.hp = Math.max(0, p.hp - mitigated);
    p.invulnTimer = 0.55;
    this.spawnHitSparks(p.x, p.y, '#EF4444', 8);
    soundEngine.playPlayerHit();

    if (p.hp <= 0) {
      this.finishRun(false);
    }
  }

  private finishRun(victory: boolean): void {
    const modeCfg = GAME_MODES[this.modeId];
    const survivedSec =
      victory && modeCfg.durationSec !== null
        ? modeCfg.durationSec
        : Math.max(0, Math.floor(this.elapsedSec));
    const threatBonusPct = getThreatMedalBonusPct(this.threatModifiers);
    const reward = calculateRunMedals(
      this.player.kills,
      this.bossKills,
      survivedSec,
      victory,
      this.armoryRanks.medalGain,
      modeCfg.victoryMedalMultiplier,
      threatBonusPct
    );
    const highestWeapon = getHighestWeaponSummary(this.player.ranks, this.player.evolutions);
    this.lastRunMedals = reward;
    this.gameState = victory ? 'VICTORY' : 'GAME_OVER';
    this.clearJoystick();

    if (this.onProgressDelta) {
      const killsDelta = this.player.kills - this.reportedRunKills;
      const bossKillsDelta = this.bossKills - this.reportedRunBossKills;
      this.reportedRunKills = this.player.kills;
      this.reportedRunBossKills = this.bossKills;
      this.reportedRunWholeSec = Math.max(this.reportedRunWholeSec, survivedSec);
      const activeThreatCount =
        (this.threatModifiers.double_swarm ? 1 : 0) +
        (this.threatModifiers.hyper_speed ? 1 : 0) +
        (this.threatModifiers.twin_air_wing ? 1 : 0);
      this.onProgressDelta({
        killsDelta: killsDelta > 0 ? killsDelta : undefined,
        bossKillsDelta: bossKillsDelta > 0 ? bossKillsDelta : undefined,
        survivalSec: survivedSec,
        runComplete: {
          victory,
          modeId: this.modeId,
          activeThreatCount,
        },
      });
    }

    if (this.onRunComplete) {
      this.onRunComplete({
        reward,
        modeId: this.modeId,
        characterId: this.selectedCharacterId,
        themeId: this.theme.id,
        threatModifiers: { ...this.threatModifiers },
        timeSurvivedSec: survivedSec,
        kills: this.player.kills,
        victory,
        highestWeaponName: highestWeapon.name,
        highestWeaponLevel: highestWeapon.level,
        highestWeaponEvolved: highestWeapon.evolved,
      });
    }
    this.emitHud(true);
  }

  private resetFpsMonitor(): void {
    this.frameDtIndex = 0;
    this.frameDtCount = 0;
    this.frameDtSum = 0;
    this.lowFpsMode = false;
    this.gemMergeTimer = 0.35;
    this.dmgThrottleToggle = false;
  }

  private recordFrameTiming(rawDt: number): void {
    const sampleDt = rawDt > 0.25 ? 0.25 : rawDt < 0.001 ? 0.001 : rawDt;
    if (this.frameDtCount < 30) {
      this.frameDtBuffer[this.frameDtIndex] = sampleDt;
      this.frameDtSum += sampleDt;
      this.frameDtIndex = (this.frameDtIndex + 1) % 30;
      this.frameDtCount++;
    } else {
      const oldest = this.frameDtBuffer[this.frameDtIndex];
      this.frameDtSum = this.frameDtSum - oldest + sampleDt;
      this.frameDtBuffer[this.frameDtIndex] = sampleDt;
      this.frameDtIndex = (this.frameDtIndex + 1) % 30;

      const rollingFps = 30 / Math.max(0.001, this.frameDtSum);
      if (!this.lowFpsMode && rollingFps < 45) {
        this.lowFpsMode = true;
        this.gemMergeTimer = 0;
        while (this.damageNumbers.activeCount > 8) {
          this.damageNumbers.release(0);
        }
      } else if (this.lowFpsMode && rollingFps >= 52) {
        this.lowFpsMode = false;
      }
    }
  }

  private mergeNearbyGems(): void {
    const mergeDistSq = 90 * 90;
    let i = 0;
    while (i < this.gems.activeCount) {
      const anchor = this.gems.items[i];
      if (anchor.magnetized) {
        i++;
        continue;
      }
      let mergedAny = false;
      for (let j = this.gems.activeCount - 1; j > i; j--) {
        const other = this.gems.items[j];
        if (other.magnetized) continue;
        const dx = other.x - anchor.x;
        const dy = other.y - anchor.y;
        if (dx * dx + dy * dy <= mergeDistSq) {
          anchor.value += other.value;
          mergedAny = true;
          this.gems.release(j);
        }
      }
      if (mergedAny) {
        anchor.tier = 3;
        anchor.radius = 10.5;
      }
      i++;
    }
  }

  private updateGems(dt: number): void {
    if (this.lowFpsMode && this.gems.activeCount >= 12) {
      this.gemMergeTimer -= dt;
      if (this.gemMergeTimer <= 0) {
        this.gemMergeTimer = 0.35;
        this.mergeNearbyGems();
      }
    }

    const p = this.player;
    const pickupSq = p.pickupRadius * p.pickupRadius;
    const collectR = p.radius + 10;
    const collectSq = collectR * collectR;

    for (let i = this.gems.activeCount - 1; i >= 0; i--) {
      const g = this.gems.items[i];
      g.bobPhase += dt * 5;

      if (!g.magnetized) {
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.vx *= 0.88;
        g.vy *= 0.88;
      }

      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const dSq = dx * dx + dy * dy;

      if (!g.magnetized && dSq <= pickupSq) {
        g.magnetized = true;
      }

      if (g.magnetized) {
        const d = Math.sqrt(dSq) || 1;
        const pullSpeed = 480;
        g.x += (dx / d) * pullSpeed * dt;
        g.y += (dy / d) * pullSpeed * dt;
      }

      if (dSq <= collectSq) {
        p.xp += g.value * p.xpMultiplier;
        p.gemsCollected++;
        this.gems.release(i);
        soundEngine.playGemPickup();

        if (p.xp >= p.xpToNext) {
          const xpMult = GAME_MODES[this.modeId].xpCurveMultiplier;
          p.xp -= p.xpToNext;
          p.level++;
          p.xpToNext = Math.round(p.xpToNext * 1.32 + 15 * xpMult);
          this.spawnRing(p.x, p.y, '#38BDF8', 58);
          soundEngine.playLevelUp();

          this.upgradeChoices = pickUpgradeOptions(
            p.ranks,
            p.evolutions,
            3 + p.extraUpgradeChoices,
            this.banishedUpgrades
          );
          this.gameState = 'LEVEL_UP';
          this.clearJoystick();
          this.emitHud(true);
          return;
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.activeCount - 1; i >= 0; i--) {
      const pt = this.particles.items[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        if (pt.kind === ParticleKind.SMOKE && this.activeSmokeCount > 0) {
          this.activeSmokeCount--;
        }
        this.particles.release(i);
        continue;
      }
      if (pt.kind === ParticleKind.SPARK) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.92;
        pt.vy *= 0.92;
      } else if (pt.kind === ParticleKind.SMOKE) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
    }
  }

  private updateDamageNumbers(dt: number): void {
    for (let i = this.damageNumbers.activeCount - 1; i >= 0; i--) {
      const dn = this.damageNumbers.items[i];
      dn.life -= dt;
      if (dn.life <= 0) {
        this.damageNumbers.release(i);
        continue;
      }
      dn.y += dn.vy * dt;
    }
  }

  private spawnDamageNumber(x: number, y: number, value: number, color: string): void {
    // Normal cap: 25; Low-FPS safeguard (< 45 FPS): reduce to 8 and throttle spawns
    if (this.lowFpsMode) {
      this.dmgThrottleToggle = !this.dmgThrottleToggle;
      if (this.dmgThrottleToggle || this.damageNumbers.activeCount >= 8) {
        return;
      }
    } else if (this.damageNumbers.activeCount >= this.damageNumbers.items.length) {
      this.damageNumbers.release(0);
    }

    const dn = this.damageNumbers.acquire();
    if (!dn) return;
    dn.x = x + (Math.random() - 0.5) * 14;
    dn.y = y;
    dn.vy = -38;
    dn.value = Math.round(value);
    dn.maxLife = 0.55;
    dn.life = dn.maxLife;
    dn.color = color;
  }

  private spawnSmokePuff(x: number, y: number): void {
    // Cap smoke trail particles by 50% when rolling FPS drops below 45
    const maxSmoke = this.lowFpsMode ? 45 : 90;
    if (this.activeSmokeCount >= maxSmoke) return;

    const pt = this.particles.acquire();
    if (!pt) return;
    this.activeSmokeCount++;
    pt.x = x + (Math.random() - 0.5) * 4;
    pt.y = y + (Math.random() - 0.5) * 4;
    pt.vx = (Math.random() - 0.5) * 14;
    pt.vy = (Math.random() - 0.5) * 14;
    pt.size = 3.5 + Math.random() * 1.8;
    pt.maxLife = 0.24;
    pt.life = pt.maxLife;
    pt.color = '#E2E8F0';
    pt.kind = ParticleKind.SMOKE;
  }

  private spawnHitSparks(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles.acquire();
      if (!pt) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 75 + Math.random() * 145;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(angle) * speed;
      pt.vy = Math.sin(angle) * speed;
      pt.size = 3.2 + Math.random() * 3.2;
      pt.maxLife = 0.22 + Math.random() * 0.16;
      pt.life = pt.maxLife;
      pt.color = color;
      pt.kind = ParticleKind.SPARK;
    }
  }

  private spawnRing(x: number, y: number, color: string, size: number): void {
    const pt = this.particles.acquire();
    if (!pt) return;
    pt.x = x;
    pt.y = y;
    pt.vx = 0;
    pt.vy = 0;
    pt.size = size;
    pt.maxLife = 0.38;
    pt.life = pt.maxLife;
    pt.color = color;
    pt.kind = ParticleKind.RING;
  }

  private spawnEmpRing(x: number, y: number, size: number): void {
    const pt = this.particles.acquire();
    if (!pt) return;
    pt.x = x;
    pt.y = y;
    pt.vx = 0;
    pt.vy = 0;
    pt.size = size;
    pt.maxLife = 0.36;
    pt.life = pt.maxLife;
    pt.color = '#38BDF8';
    pt.kind = ParticleKind.EMP_RING;
  }

  private getHudEventSummary(): { key: string; summary: HudEventSummary | null } {
    const ev = this.mapEvent;
    if (!ev.active || this.gameState === 'TITLE') {
      return { key: '', summary: null };
    }

    if (ev.type === 'signal_relay') {
      const pct = Math.min(100, Math.round(ev.relayProgress * 100));
      const detail = ev.playerInsideRelay ? `Capturing ${pct}%` : `Relay ${pct}%`;
      return {
        key: `relay:${pct}:${ev.playerInsideRelay ? 1 : 0}`,
        summary: {
          type: ev.type,
          label: ev.label,
          accentColor: ev.accentColor,
          detail,
        },
      };
    }

    if (ev.type === 'supply_convoy') {
      const hpPct = Math.max(0, Math.round((ev.convoyHp / ev.convoyMaxHp) * 100));
      return {
        key: `convoy:${hpPct}`,
        summary: {
          type: ev.type,
          label: ev.label,
          accentColor: ev.accentColor,
          detail: `Armor ${hpPct}%`,
        },
      };
    }

    return {
      key: `airstrike:${ev.airstrikeWavesLeft}`,
      summary: {
        type: ev.type,
        label: ev.label,
        accentColor: ev.accentColor,
        detail: 'Blast Zone Active',
      },
    };
  }

  private emitHud(force: boolean): void {
    const modeCfg = GAME_MODES[this.modeId];
    const timeRemainingSec = modeCfg.durationSec !== null ? Math.ceil(this.timeRemaining) : 0;
    const timeSurvivedSec = Math.floor(this.elapsedSec);
    const secKey = modeCfg.durationSec !== null ? timeRemainingSec : timeSurvivedSec;
    const hp = Math.ceil(this.player.hp);
    const maxHp = this.player.maxHp;
    const xp = Math.floor(this.player.xp);
    const level = this.player.level;
    const kills = this.player.kills;
    const { key: eventKey, summary: activeEvent } = this.getHudEventSummary();

    if (
      !force &&
      this.gameState === this.lastHudState &&
      this.modeId === this.lastHudMode &&
      this.gameSpeed === this.lastHudGameSpeed &&
      this.cameraZoom === this.lastHudZoom &&
      this.selectedCharacterId === this.lastHudChar &&
      secKey === this.lastHudSec &&
      hp === this.lastHudHp &&
      maxHp === this.lastHudMaxHp &&
      xp === this.lastHudXp &&
      level === this.lastHudLevel &&
      kills === this.lastHudKills &&
      eventKey === this.lastHudEventKey
    ) {
      return;
    }

    this.lastHudState = this.gameState;
    this.lastHudMode = this.modeId;
    this.lastHudGameSpeed = this.gameSpeed;
    this.lastHudZoom = this.cameraZoom;
    this.lastHudChar = this.selectedCharacterId;
    this.lastHudSec = secKey;
    this.lastHudHp = hp;
    this.lastHudMaxHp = maxHp;
    this.lastHudXp = xp;
    this.lastHudLevel = level;
    this.lastHudKills = kills;
    this.lastHudEventKey = eventKey;

    const highestWeapon = getHighestWeaponSummary(this.player.ranks, this.player.evolutions);

    this.onHudChange({
      gameState: this.gameState,
      modeId: this.modeId,
      gameSpeed: this.gameSpeed,
      cameraZoom: this.cameraZoom,
      characterId: this.selectedCharacterId,
      themeId: this.theme.id,
      timeRemainingSec,
      timeSurvivedSec,
      hp,
      maxHp,
      xp,
      xpToNext: this.player.xpToNext,
      level,
      kills,
      gemsCollected: this.player.gemsCollected,
      highestWeaponName: highestWeapon.name,
      highestWeaponLevel: highestWeapon.level,
      highestWeaponEvolved: highestWeapon.evolved,
      upgradeChoices: this.upgradeChoices,
      rerollsRemaining: this.rerollsRemaining,
      banishesRemaining: this.banishesRemaining,
      threatModifiers: { ...this.threatModifiers },
      lastRunMedals: this.lastRunMedals,
      activeEvent,
    });
  }
}
