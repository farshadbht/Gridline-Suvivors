import { CHARACTERS } from '../config/characters';
import { DEFAULT_GAME_MODE, GAME_MODES, GameModeId } from '../config/modes';
import { ThemeConfig, ThemeId, THEMES } from '../config/themes';
import {
  createDefaultThreatModifiers,
  getPhaseElitePacing,
  getThreatMedalBonusPct,
  ThreatModifiersState,
} from '../config/threats';
import { soundEngine } from './audio';
import type { LanguageCode } from '../i18n/translations';
import {
  ArmoryRanks,
  calculateRunMedals,
  getNextCameraZoom,
  loadCameraZoom,
  loadGameSettings,
  PerformanceMode,
  saveCameraZoom,
} from './meta';
import type { LiveMilestoneProgressDelta } from './unlocks';
import {
  BOSS_DEFINITIONS,
  BOSS_LIST,
  BossId,
  BossMortarZone,
  createBossMortarPool,
  getBossDefinitionByType,
  isBossTypeAerial,
  MAX_CONCURRENT_BOSSES,
} from './bosses';
import {
  createBeamPool,
  createCratePool,
  createDamageNumberPool,
  createEnemyPool,
  createFireZonePool,
  createMissilePool,
  createParticlePool,
  createPickupPool,
  createTurretPool,
  createXpGemPool,
  ObjectPool,
} from './pools';
import { getHighestWeaponSummary } from './records';
import { renderFrame } from './renderer';
import {
  ActiveMapEvent,
  AirstrikeCircle,
  BaseUpgradeId,
  BeamKind,
  BeamSegment,
  CameraZoomLevel,
  CharacterId,
  DamageNumber,
  Enemy,
  EnemyKind,
  FallbackChoiceId,
  FireZone,
  ActiveBossHudSummary,
  BossAlertSummary,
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
  SentryTurret,
  SupplyCrate,
  TACTICAL_DOCTRINE_MAP,
  TacticalDoctrineId,
  ThermalVent,
  UpgradeId,
  UpgradeOption,
  XpGem,
  ZoneHazardState,
} from './types';
import {
  ARCTIC_ARENA_HALF,
  clampArcticCamera,
  ensureArcticLayoutMaskLoaded,
  findNearestWalkableArcticPoint,
  getArcticEnemySpawnPoint,
  getArcticFlowDirection,
  hasArcticLineOfSight,
  isArcticPointWalkable,
  raycastArcticWall,
  resolveArcticCliffCollision,
  resolveArcticEnemyCliffCollision,
  updateArcticFlowField,
} from './arcticArena';
import {
  clampDesertCamera,
  DESERT_ARENA_HALF,
  ensureDesertLayoutMaskLoaded,
  findNearestWalkableDesertPoint,
  getDesertEnemySpawnPoint,
  getDesertFlowDirection,
  hasDesertLineOfSight,
  isDesertPointWalkable,
  raycastDesertWall,
  resolveDesertCliffCollision,
  resolveDesertEnemyCliffCollision,
  updateDesertFlowField,
} from './desertArena';
import {
  clampJungleCamera,
  ensureJungleLayoutMaskLoaded,
  findNearestWalkableJunglePoint,
  getJungleEnemySpawnPoint,
  getJungleFlowDirection,
  hasJungleLineOfSight,
  isJunglePointWalkable,
  JUNGLE_ARENA_HALF,
  raycastJungleWall,
  resolveJungleCliffCollision,
  resolveJungleEnemyCliffCollision,
  updateJungleFlowField,
} from './jungleArena';
import {
  clampNavalCamera,
  ensureNavalLayoutMaskLoaded,
  findNearestWalkableNavalPoint,
  getNavalEnemySpawnPoint,
  getNavalFlowDirection,
  hasNavalLineOfSight,
  isNavalPointWalkable,
  NAVAL_ARENA_HALF,
  raycastNavalWall,
  resolveNavalCliffCollision,
  resolveNavalEnemyCliffCollision,
  updateNavalFlowField,
} from './navalArena';
import {
  clampUrbanCamera,
  ensureUrbanLayoutMaskLoaded,
  findNearestWalkableUrbanPoint,
  getUrbanEnemySpawnPoint,
  getUrbanFlowDirection,
  hasUrbanLineOfSight,
  isUrbanPointWalkable,
  raycastUrbanWall,
  resolveUrbanCliffCollision,
  resolveUrbanEnemyCliffCollision,
  URBAN_ARENA_HALF,
  updateUrbanFlowField,
} from './urbanArena';
import {
  clampVolcanicCamera,
  ensureVolcanicLayoutMaskLoaded,
  findNearestWalkableVolcanicPoint,
  getVolcanicEnemySpawnPoint,
  getVolcanicFlowDirection,
  hasVolcanicLineOfSight,
  isVolcanicPointWalkable,
  raycastVolcanicWall,
  resolveVolcanicCliffCollision,
  resolveVolcanicEnemyCliffCollision,
  updateVolcanicFlowField,
  VOLCANIC_ARENA_HALF,
} from './volcanicArena';
import {
  isPointInArcticIce,
  isPointInDesertSand,
  resolveUrbanBlockCollision,
  resolveUrbanBlockEnemyCollision,
} from './zoneHazards';
import {
  applyUpgradeToPlayer,
  getConfettiFlakStats,
  getEmpStats,
  getGaussStats,
  getMissileStats,
  getMortarStats,
  getOrbStats,
  getReconDroneStats,
  getRicochetDiscStats,
  getSpringMortarStats,
  getStaticCoilStats,
  getToyMineStats,
  getTurretStats,
  isEvolutionId,
  isFallbackOptionList,
  isFallbackUpgradeId,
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
  private onBossDefeated?: (bossId: BossId) => void;

  private rafId = 0;
  private lastTimestamp = 0;
  private running = false;

  private viewWidth = 800;
  private viewHeight = 450;

  private theme: ThemeConfig = THEMES.desert;
  private selectedCharacterId: CharacterId = 'supreme_leader';
  private modeId: GameModeId = DEFAULT_GAME_MODE;
  private gameSpeed: 1 | 2 = 1;
  private cameraZoom: CameraZoomLevel = loadCameraZoom();
  private threatModifiers: ThreatModifiersState = createDefaultThreatModifiers();
  private selectedDoctrineId: TacticalDoctrineId = 'standard';

  private gameState: GameState = 'TITLE';
  private pausedBeforePortrait = false;
  private elapsedSec = 0;
  private timeRemaining = GAME_MODES[DEFAULT_GAME_MODE].durationSec ?? 0;
  private spawnTimer = 0.6;
  private droneTimer = 4.5;
  private juggTimer = 8.0;
  private shieldBearerTimer = 9.0;
  private flankerRaiderTimer = 7.5;
  private crateTimer = CRATE_INTERVAL_SEC;
  private fieldPickupTimer = 18;
  private eventTimer = MAP_EVENT_INTERVAL_SEC;
  private eventDeck: MapEventType[] = ['signal_relay', 'supply_convoy', 'danger_airstrike'];
  private eventDeckIdx = 0;
  private nextTimedBossSec = 60;
  private timedBossWaveCount = 0;
  private bossAlertTimer = 0;
  private bossAlertInfo: BossAlertSummary | null = null;
  private readonly majorBossUids = new Set<number>();
  private devBossCycleIdx = 0;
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
  private readonly beams: ObjectPool<BeamSegment>;
  private readonly turrets: ObjectPool<SentryTurret>;
  private readonly particles: ObjectPool<Particle>;
  private readonly damageNumbers: ObjectPool<DamageNumber>;
  private readonly gems: ObjectPool<XpGem>;
  private readonly crates: ObjectPool<SupplyCrate>;
  private readonly pickups: ObjectPool<Pickup>;
  private readonly fireZones: ObjectPool<FireZone>;
  private readonly bossMortars: BossMortarZone[];
  private readonly mapEvent: ActiveMapEvent;
  private readonly zoneHazard: ZoneHazardState;
  private readonly relayPosScratch = { x: 0, y: 0 };
  private readonly flowDirScratch = { x: 0, y: 0 };
  private readonly camClampScratch = { x: 0, y: 0 };
  private readonly wallHitScratch = { x: 0, y: 0 };

  private readonly enemyUids: Int32Array;
  private readonly enemyLosCache: Int8Array;
  private readonly enemyLosStamp: Int32Array;
  private losCacheFrameId = 1;
  private readonly enemyLastX: Float32Array;
  private readonly enemyLastY: Float32Array;
  private readonly enemyStuckTimer: Float32Array;
  private readonly enemyUnstuckDir: Int8Array;
  private readonly missileHits: Int32Array;
  private readonly chainHitUids = new Int32Array(8);
  private lastCritHit = false;

  private upgradeChoices: UpgradeOption[] = [];
  private fallbackAutoPick: FallbackChoiceId | null = null;
  private rerollsRemaining = 2;
  private banishesRemaining = 2;
  private readonly banishedUpgrades = new Set<BaseUpgradeId>();
  private bossKills = 0;
  private reportedRunKills = 0;
  private reportedRunBossKills = 0;
  private reportedRunWholeSec = 0;
  private reportedFullEvolvedRun = false;
  private lastRunMedals: RunMedalReward | null = null;
  private armoryRanks: ArmoryRanks = {
    maxHp: 0,
    damage: 0,
    moveSpeed: 0,
    medalGain: 0,
    rerollTokens: 0,
    banishTokens: 0,
    emergencySupply: 0,
  };

  // 30-frame rolling FPS safeguard for budget mobile devices
  private readonly frameDtBuffer = new Float32Array(30);
  private frameDtIndex = 0;
  private frameDtCount = 0;
  private frameDtSum = 0;
  private performanceMode: PerformanceMode = loadGameSettings().performanceMode;
  private language: LanguageCode = loadGameSettings().language;
  private lowFpsMode = this.performanceMode === 'saver';
  private gemMergeTimer = 0.35;
  private activeSmokeCount = 0;
  private dmgThrottleToggle = false;

  private lastHudState: GameState = 'TITLE';
  private lastHudMode: GameModeId = DEFAULT_GAME_MODE;
  private lastHudGameSpeed: 1 | 2 = 1;
  private lastHudZoom: CameraZoomLevel = 0.65;
  private lastHudChar: CharacterId = 'supreme_leader';
  private lastHudDoctrine: TacticalDoctrineId = 'standard';
  private lastHudSec = -1;
  private lastHudHp = -1;
  private lastHudMaxHp = -1;
  private lastHudXp = -1;
  private lastHudLevel = -1;
  private lastHudKills = -1;
  private lastHudEventKey = '';
  private lastHudUltimatePct = -1;
  private lastHudOverclockSec = 0;
  private lastHudBonusMedals = 0;
  private lastHudFallbackAutoPick: FallbackChoiceId | null = null;
  private lastHudBossKey = '';
  private lastHudBossAlertKey = '';
  private debugDesertColliders = false;
  private debugArcticColliders = false;
  private debugJungleColliders = false;
  private debugNavalColliders = false;
  private debugUrbanColliders = false;
  private debugVolcanicColliders = false;
  private currentDpr = 1;
  private lastRollingFps = 0;
  private runFinished = false;
  private lastHudEmitAtMs = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: (hud: HudSnapshot) => void,
    onRunComplete?: (payload: RunCompletePayload) => void,
    initialArmoryRanks?: ArmoryRanks,
    onProgressDelta?: (delta: LiveMilestoneProgressDelta) => void,
    onBossDefeated?: (bossId: BossId) => void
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
    this.onBossDefeated = onBossDefeated;
    if (initialArmoryRanks) {
      this.armoryRanks = { ...initialArmoryRanks };
    }
    this.bossMortars = createBossMortarPool(8);

    this.enemies = createEnemyPool(360);
    this.missiles = createMissilePool(420);
    this.beams = createBeamPool(160);
    this.turrets = createTurretPool(16);
    this.particles = createParticlePool(560);
    this.damageNumbers = createDamageNumberPool(25);
    this.gems = createXpGemPool(360);
    this.crates = createCratePool(10);
    this.pickups = createPickupPool(24);
    this.fireZones = createFireZonePool(36);

    this.enemyUids = new Int32Array(360);
    this.enemyLosCache = new Int8Array(360);
    this.enemyLosStamp = new Int32Array(360);
    this.enemyLastX = new Float32Array(360);
    this.enemyLastY = new Float32Array(360);
    this.enemyStuckTimer = new Float32Array(360);
    this.enemyUnstuckDir = new Int8Array(360);
    this.missileHits = new Int32Array(420 * 6);

    this.player = this.createPlayerForCharacter(this.selectedCharacterId);
    this.mapEvent = this.createInitialMapEvent();
    this.zoneHazard = this.createInitialZoneHazard();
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
    const doc = TACTICAL_DOCTRINE_MAP[this.selectedDoctrineId];
    const maxHp = Math.round(cfg.stats.maxHp * (1 + this.armoryRanks.maxHp * 0.05) * doc.maxHpMult);
    const speed = Math.round(cfg.stats.speed * (1 + this.armoryRanks.moveSpeed * 0.05));
    const damageMultiplier = (1 + this.armoryRanks.damage * 0.05) * doc.damageMult;
    const areaMultiplier = cfg.stats.areaMultiplier;
    const baseBonusPierce = cfg.stats.bonusPierce ?? 0;
    const basePickupRadius = Math.round(cfg.stats.pickupRadius * doc.pickupRadiusMult);
    const baseCooldownMultiplier = cfg.stats.cooldownMultiplier * doc.cooldownMult;

    return {
      characterId: cfg.id,
      startingWeapon: cfg.startingWeapon,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 17,
      aimAngle: 0,
      moveAngle: Math.PI / 2,
      hp: maxHp,
      maxHp,
      xp: 0,
      xpToNext: Math.round(25 * GAME_MODES[this.modeId].xpCurveMultiplier),
      level: 1,
      baseSpeed: speed,
      speed,
      basePickupRadius,
      pickupRadius: basePickupRadius,
      armorMultiplier: cfg.stats.armorMultiplier * doc.armorMult,
      baseDamageMultiplier: damageMultiplier,
      damageMultiplier,
      baseCooldownMultiplier,
      cooldownMultiplier: baseCooldownMultiplier,
      baseProjectileSpeedMultiplier: cfg.stats.projectileSpeedMultiplier,
      projectileSpeedMultiplier: cfg.stats.projectileSpeedMultiplier,
      baseAreaMultiplier: areaMultiplier,
      areaMultiplier,
      baseBonusPierce,
      bonusPierce: baseBonusPierce,
      ricochetRangeMultiplier: cfg.stats.ricochetRangeMultiplier ?? 1,
      turretDeploySpeedMultiplier: cfg.stats.turretDeploySpeedMultiplier ?? 1,
      turretDurationMultiplier: cfg.stats.turretDurationMultiplier ?? 1,
      turretFireRateMultiplier: cfg.stats.turretFireRateMultiplier ?? 1,
      turretMaxActiveBonus: cfg.stats.turretMaxActiveBonus ?? 0,
      critChance: 0,
      rangeMultiplier: 1,
      xpMultiplier:
        cfg.stats.xpMultiplier * (this.threatModifiers.hyper_speed ? 1.15 : 1) * doc.xpMult,
      extraUpgradeChoices: cfg.stats.extraUpgradeChoices,
      ultimateName: cfg.ultimate?.name ?? null,
      ultimateCharge: cfg.ultimate ? 1 : 0,
      ultimateCooldownSec: cfg.ultimate?.cooldownSec ?? 16,
      missileCooldown: 0.15,
      mortarCooldown: 0.25,
      empCooldown: cfg.startingWeapon === 'emp_pulse' ? 0.2 : 0.4,
      ionArcCooldown: 0.15,
      gaussCooldown: cfg.startingWeapon === 'gauss_slug' ? 0.12 : 0.2,
      turretCooldown: cfg.startingWeapon === 'sentry_turret' ? 0.15 : 0.25,
      springMortarCooldown: cfg.startingWeapon === 'spring_mortar' ? 0.18 : 0.28,
      mineCooldown: cfg.startingWeapon === 'toy_minefield' ? 0.2 : 0.35,
      staticCoilCooldown: cfg.startingWeapon === 'static_coil' ? 0.12 : 0.22,
      discCooldown: cfg.startingWeapon === 'ricochet_disc' ? 0.12 : 0.22,
      droneCooldown: cfg.startingWeapon === 'recon_drone' ? 0.15 : 0.25,
      flakCooldown: cfg.startingWeapon === 'confetti_flak' ? 0.14 : 0.24,
      orbitAngle: 0,
      bladeSpinAngle: 0,
      orbitRadius: Math.round(76 * areaMultiplier),
      orbSize: Math.round(11 * (1 + (areaMultiplier - 1) * 0.4)),
      ranks: {
        homing_missiles: cfg.startingWeapon === 'homing_missiles' ? 1 : 0,
        isotope_orbs: cfg.startingWeapon === 'isotope_orbs' ? 1 : 0,
        mortar_shells: cfg.startingWeapon === 'mortar_shells' ? 1 : 0,
        emp_pulse: cfg.startingWeapon === 'emp_pulse' ? 1 : 0,
        gauss_slug: cfg.startingWeapon === 'gauss_slug' ? 1 : 0,
        sentry_turret: cfg.startingWeapon === 'sentry_turret' ? 1 : 0,
        spring_mortar: cfg.startingWeapon === 'spring_mortar' ? 1 : 0,
        toy_minefield: cfg.startingWeapon === 'toy_minefield' ? 1 : 0,
        static_coil: cfg.startingWeapon === 'static_coil' ? 1 : 0,
        ricochet_disc: cfg.startingWeapon === 'ricochet_disc' ? 1 : 0,
        recon_drone: cfg.startingWeapon === 'recon_drone' ? 1 : 0,
        confetti_flak: cfg.startingWeapon === 'confetti_flak' ? 1 : 0,
        combat_boots: 0,
        radar_magnet: 0,
        reactive_plating: 0,
        capacitor_coil: 0,
        gyro_stabilizer: 0,
        targeting_optics: 0,
        ammo_crate: 0,
        blast_fuse: 0,
        overclock_chip: 0,
        rubber_bumper: 0,
        wing_battery: 0,
        brass_powder: 0,
      },
      evolutions: {
        swarm_barrage: false,
        plasma_sawblades: false,
        carpet_bombing: false,
        ion_storm: false,
        railgun_lance: false,
        autonomous_bastion: false,
        cluster_jackbox: false,
        seismic_carpet: false,
        tesla_overdrive: false,
        hyper_spinner: false,
        sky_squadron: false,
        party_broadside: false,
      },
      invulnTimer: 0,
      overclockTimer: 0,
      walkPhase: 0,
      muzzleFlashTimer: 0,
      kills: 0,
      gemsCollected: 0,
      bonusMedals: 0,
    };
  }

  public setTheme(themeId: ThemeId): void {
    this.theme = THEMES[themeId];
    if (themeId === 'desert') {
      ensureDesertLayoutMaskLoaded();
    } else if (themeId === 'arctic') {
      ensureArcticLayoutMaskLoaded();
    } else if (themeId === 'jungle') {
      ensureJungleLayoutMaskLoaded();
    } else if (themeId === 'naval') {
      ensureNavalLayoutMaskLoaded();
    } else if (themeId === 'urban') {
      ensureUrbanLayoutMaskLoaded();
    } else if (themeId === 'volcanic') {
      ensureVolcanicLayoutMaskLoaded();
    }
    this.resetZoneHazard();
    if (this.gameState === 'PLAYING' || this.gameState === 'PAUSED' || this.gameState === 'LEVEL_UP') {
      soundEngine.startMusic(themeId);
      if (this.gameState !== 'PLAYING') {
        soundEngine.duckMusic(true);
      }
    }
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
    this.clampCameraToArena();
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

  public setDoctrine(doctrineId: TacticalDoctrineId): void {
    this.selectedDoctrineId = doctrineId;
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
      this.rerollsRemaining = 2 + this.armoryRanks.rerollTokens;
      this.banishesRemaining = 2 + this.armoryRanks.banishTokens;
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

  public setPerformanceMode(mode: PerformanceMode): void {
    this.performanceMode = mode;
    if (mode === 'saver') {
      this.lowFpsMode = true;
      this.gemMergeTimer = 0;
      while (this.damageNumbers.activeCount > 8) {
        this.damageNumbers.release(0);
      }
    } else if (mode === 'quality') {
      this.lowFpsMode = false;
    } else {
      this.resetFpsMonitor();
    }
  }

  public getPerformanceMode(): PerformanceMode {
    return this.performanceMode;
  }

  public setLanguage(lang: LanguageCode): void {
    this.language = lang;
  }

  public setDebugDesertColliders(enabled: boolean): void {
    this.debugDesertColliders = enabled;
  }

  public getDebugDesertColliders(): boolean {
    return this.debugDesertColliders;
  }

  public setDebugArcticColliders(enabled: boolean): void {
    this.debugArcticColliders = enabled;
  }

  public getDebugArcticColliders(): boolean {
    return this.debugArcticColliders;
  }

  public setDebugJungleColliders(enabled: boolean): void {
    this.debugJungleColliders = enabled;
  }

  public getDebugJungleColliders(): boolean {
    return this.debugJungleColliders;
  }

  public setDebugNavalColliders(enabled: boolean): void {
    this.debugNavalColliders = enabled;
  }

  public getDebugNavalColliders(): boolean {
    return this.debugNavalColliders;
  }

  public setDebugUrbanColliders(enabled: boolean): void {
    this.debugUrbanColliders = enabled;
  }

  public getDebugUrbanColliders(): boolean {
    return this.debugUrbanColliders;
  }

  public setDebugVolcanicColliders(enabled: boolean): void {
    this.debugVolcanicColliders = enabled;
  }

  public getDebugVolcanicColliders(): boolean {
    return this.debugVolcanicColliders;
  }

  private isMaskArena(): boolean {
    return (
      this.theme.id === 'desert' ||
      this.theme.id === 'arctic' ||
      this.theme.id === 'jungle' ||
      this.theme.id === 'naval' ||
      this.theme.id === 'urban' ||
      this.theme.id === 'volcanic'
    );
  }

  private ensureArenaLayoutMaskLoaded(): void {
    if (this.theme.id === 'desert') ensureDesertLayoutMaskLoaded();
    else if (this.theme.id === 'arctic') ensureArcticLayoutMaskLoaded();
    else if (this.theme.id === 'jungle') ensureJungleLayoutMaskLoaded();
    else if (this.theme.id === 'naval') ensureNavalLayoutMaskLoaded();
    else if (this.theme.id === 'urban') ensureUrbanLayoutMaskLoaded();
    else if (this.theme.id === 'volcanic') ensureVolcanicLayoutMaskLoaded();
  }

  private hasArenaLineOfSight(x0: number, y0: number, x1: number, y1: number): boolean {
    if (this.theme.id === 'arctic') return hasArcticLineOfSight(x0, y0, x1, y1);
    if (this.theme.id === 'jungle') return hasJungleLineOfSight(x0, y0, x1, y1);
    if (this.theme.id === 'naval') return hasNavalLineOfSight(x0, y0, x1, y1);
    if (this.theme.id === 'urban') return hasUrbanLineOfSight(x0, y0, x1, y1);
    if (this.theme.id === 'volcanic') return hasVolcanicLineOfSight(x0, y0, x1, y1);
    return hasDesertLineOfSight(x0, y0, x1, y1);
  }

  private raycastArenaWall(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    outHit: { x: number; y: number }
  ): boolean {
    if (this.theme.id === 'arctic') return raycastArcticWall(x0, y0, x1, y1, outHit);
    if (this.theme.id === 'jungle') return raycastJungleWall(x0, y0, x1, y1, outHit);
    if (this.theme.id === 'naval') return raycastNavalWall(x0, y0, x1, y1, outHit);
    if (this.theme.id === 'urban') return raycastUrbanWall(x0, y0, x1, y1, outHit);
    if (this.theme.id === 'volcanic') return raycastVolcanicWall(x0, y0, x1, y1, outHit);
    return raycastDesertWall(x0, y0, x1, y1, outHit);
  }

  private resolveArenaCliffCollision(entity: { x: number; y: number }, radius: number): boolean {
    if (this.theme.id === 'arctic') return resolveArcticCliffCollision(entity, radius);
    if (this.theme.id === 'jungle') return resolveJungleCliffCollision(entity, radius);
    if (this.theme.id === 'naval') return resolveNavalCliffCollision(entity, radius);
    if (this.theme.id === 'urban') return resolveUrbanCliffCollision(entity, radius);
    if (this.theme.id === 'volcanic') return resolveVolcanicCliffCollision(entity, radius);
    return resolveDesertCliffCollision(entity, radius);
  }

  private resolveArenaEnemyCliffCollision(
    entity: { x: number; y: number },
    radius: number,
    targetX: number,
    targetY: number,
    slideStep: number,
    steerSign = 1
  ): boolean {
    if (this.theme.id === 'arctic') {
      return resolveArcticEnemyCliffCollision(entity, radius, targetX, targetY, slideStep, steerSign);
    }
    if (this.theme.id === 'jungle') {
      return resolveJungleEnemyCliffCollision(entity, radius, targetX, targetY, slideStep, steerSign);
    }
    if (this.theme.id === 'naval') {
      return resolveNavalEnemyCliffCollision(entity, radius, targetX, targetY, slideStep, steerSign);
    }
    if (this.theme.id === 'urban') {
      return resolveUrbanEnemyCliffCollision(entity, radius, targetX, targetY, slideStep, steerSign);
    }
    if (this.theme.id === 'volcanic') {
      return resolveVolcanicEnemyCliffCollision(entity, radius, targetX, targetY, slideStep, steerSign);
    }
    return resolveDesertEnemyCliffCollision(entity, radius, targetX, targetY, slideStep, steerSign);
  }

  private isArenaPointWalkable(x: number, y: number, radius: number): boolean {
    if (this.theme.id === 'arctic') return isArcticPointWalkable(x, y, radius);
    if (this.theme.id === 'jungle') return isJunglePointWalkable(x, y, radius);
    if (this.theme.id === 'naval') return isNavalPointWalkable(x, y, radius);
    if (this.theme.id === 'urban') return isUrbanPointWalkable(x, y, radius);
    if (this.theme.id === 'volcanic') return isVolcanicPointWalkable(x, y, radius);
    return isDesertPointWalkable(x, y, radius);
  }

  private getArenaHalf(): number {
    if (this.theme.id === 'arctic') return ARCTIC_ARENA_HALF;
    if (this.theme.id === 'jungle') return JUNGLE_ARENA_HALF;
    if (this.theme.id === 'naval') return NAVAL_ARENA_HALF;
    if (this.theme.id === 'urban') return URBAN_ARENA_HALF;
    if (this.theme.id === 'volcanic') return VOLCANIC_ARENA_HALF;
    return DESERT_ARENA_HALF;
  }

  private clampBossToArenaBounds(e: Enemy): boolean {
    if (!this.isMaskArena()) return false;
    const half = this.getArenaHalf() - e.radius;
    let clamped = false;
    if (e.x < -half) {
      e.x = -half;
      clamped = true;
    } else if (e.x > half) {
      e.x = half;
      clamped = true;
    }
    if (e.y < -half) {
      e.y = -half;
      clamped = true;
    } else if (e.y > half) {
      e.y = half;
      clamped = true;
    }
    return clamped;
  }

  private snapPointToWalkable(pos: { x: number; y: number }, clearanceRadius: number): void {
    if (this.isMaskArena()) {
      if (!this.isArenaPointWalkable(pos.x, pos.y, clearanceRadius)) {
        const safe = this.findNearestWalkableArenaPoint(pos.x, pos.y, clearanceRadius);
        pos.x = safe.x;
        pos.y = safe.y;
      }
    } else if (this.theme.zoneMechanic === 'urban_blocks') {
      resolveUrbanBlockCollision(pos, clearanceRadius);
    }
  }

  private findNearestWalkableArenaPoint(
    originX: number,
    originY: number,
    radius: number
  ): { x: number; y: number } {
    if (this.theme.id === 'arctic') return findNearestWalkableArcticPoint(originX, originY, radius);
    if (this.theme.id === 'jungle') return findNearestWalkableJunglePoint(originX, originY, radius);
    if (this.theme.id === 'naval') return findNearestWalkableNavalPoint(originX, originY, radius);
    if (this.theme.id === 'urban') return findNearestWalkableUrbanPoint(originX, originY, radius);
    if (this.theme.id === 'volcanic') return findNearestWalkableVolcanicPoint(originX, originY, radius);
    return findNearestWalkableDesertPoint(originX, originY, radius);
  }

  private getArenaEnemySpawnPoint(
    preferredX: number,
    preferredY: number,
    playerX: number,
    playerY: number,
    radius: number,
    out: { x: number; y: number },
    camX: number,
    camY: number,
    viewHalfW: number,
    viewHalfH: number
  ): void {
    if (this.theme.id === 'arctic') {
      getArcticEnemySpawnPoint(
        preferredX,
        preferredY,
        playerX,
        playerY,
        radius,
        out,
        camX,
        camY,
        viewHalfW,
        viewHalfH
      );
    } else if (this.theme.id === 'jungle') {
      getJungleEnemySpawnPoint(
        preferredX,
        preferredY,
        playerX,
        playerY,
        radius,
        out,
        camX,
        camY,
        viewHalfW,
        viewHalfH
      );
    } else if (this.theme.id === 'naval') {
      getNavalEnemySpawnPoint(
        preferredX,
        preferredY,
        playerX,
        playerY,
        radius,
        out,
        camX,
        camY,
        viewHalfW,
        viewHalfH
      );
    } else if (this.theme.id === 'urban') {
      getUrbanEnemySpawnPoint(
        preferredX,
        preferredY,
        playerX,
        playerY,
        radius,
        out,
        camX,
        camY,
        viewHalfW,
        viewHalfH
      );
    } else if (this.theme.id === 'volcanic') {
      getVolcanicEnemySpawnPoint(
        preferredX,
        preferredY,
        playerX,
        playerY,
        radius,
        out,
        camX,
        camY,
        viewHalfW,
        viewHalfH
      );
    } else {
      getDesertEnemySpawnPoint(
        preferredX,
        preferredY,
        playerX,
        playerY,
        radius,
        out,
        camX,
        camY,
        viewHalfW,
        viewHalfH
      );
    }
  }

  private updateArenaFlowField(playerX: number, playerY: number, nowMs: number): void {
    if (this.theme.id === 'arctic') {
      updateArcticFlowField(playerX, playerY, nowMs);
    } else if (this.theme.id === 'jungle') {
      updateJungleFlowField(playerX, playerY, nowMs);
    } else if (this.theme.id === 'naval') {
      updateNavalFlowField(playerX, playerY, nowMs);
    } else if (this.theme.id === 'urban') {
      updateUrbanFlowField(playerX, playerY, nowMs);
    } else if (this.theme.id === 'volcanic') {
      updateVolcanicFlowField(playerX, playerY, nowMs);
    } else {
      updateDesertFlowField(playerX, playerY, nowMs);
    }
  }

  private getArenaFlowDirection(
    ex: number,
    ey: number,
    targetX: number,
    targetY: number,
    outDir: { x: number; y: number }
  ): boolean {
    if (this.theme.id === 'arctic') {
      return getArcticFlowDirection(ex, ey, targetX, targetY, outDir);
    }
    if (this.theme.id === 'jungle') {
      return getJungleFlowDirection(ex, ey, targetX, targetY, outDir);
    }
    if (this.theme.id === 'naval') {
      return getNavalFlowDirection(ex, ey, targetX, targetY, outDir);
    }
    if (this.theme.id === 'urban') {
      return getUrbanFlowDirection(ex, ey, targetX, targetY, outDir);
    }
    if (this.theme.id === 'volcanic') {
      return getVolcanicFlowDirection(ex, ey, targetX, targetY, outDir);
    }
    return getDesertFlowDirection(ex, ey, targetX, targetY, outDir);
  }

  public getRollingFps(): number {
    if (this.frameDtCount > 0 && this.frameDtSum > 0.001) {
      return this.frameDtCount / this.frameDtSum;
    }
    return this.lastRollingFps;
  }

  public getDpr(): number {
    return this.currentDpr;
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
    soundEngine.stopMusic(0);
    this.detachEvents();
  }

  public startNewGame(): void {
    soundEngine.unlock();
    this.enemies.clear();
    this.missiles.clear();
    this.beams.clear();
    this.turrets.clear();
    this.particles.clear();
    this.damageNumbers.clear();
    this.gems.clear();
    this.crates.clear();
    this.pickups.clear();
    this.fireZones.clear();

    const fresh = this.createPlayerForCharacter(this.selectedCharacterId);
    Object.assign(this.player, fresh);

    if (this.isMaskArena()) {
      this.ensureArenaLayoutMaskLoaded();
      const safeSpawn = this.findNearestWalkableArenaPoint(
        this.player.x,
        this.player.y,
        this.player.radius
      );
      this.player.x = safeSpawn.x;
      this.player.y = safeSpawn.y;
    }

    this.camX = this.player.x;
    this.camY = this.player.y;
    this.clampCameraToArena();
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.nukeFlashTimer = 0;
    this.elapsedSec = 0;
    this.timeRemaining = GAME_MODES[this.modeId].durationSec ?? 0;
    this.gameSpeed = 1;
    this.spawnTimer = 0.4;
    this.droneTimer = 3.0;
    this.juggTimer = 5.0;
    this.shieldBearerTimer = 8.0;
    this.flankerRaiderTimer = 6.5;
    this.crateTimer = CRATE_INTERVAL_SEC;
    this.fieldPickupTimer = 18;
    this.eventTimer = MAP_EVENT_INTERVAL_SEC;
    this.resetEventDeck();
    this.clearMapEvent();
    this.nextTimedBossSec = 60;
    this.timedBossWaveCount = 0;
    this.bossAlertTimer = 0;
    this.bossAlertInfo = null;
    this.majorBossUids.clear();
    this.enemyLosStamp.fill(0);
    this.enemyStuckTimer.fill(0);
    this.clearBossMortars();
    this.bossKills = 0;
    this.reportedRunKills = 0;
    this.reportedRunBossKills = 0;
    this.reportedRunWholeSec = 0;
    this.reportedFullEvolvedRun = false;
    this.lastRunMedals = null;
    this.runFinished = false;
    this.upgradeChoices = [];
    this.fallbackAutoPick = null;
    this.banishedUpgrades.clear();
    this.rerollsRemaining = 2 + this.armoryRanks.rerollTokens;
    this.banishesRemaining = 2 + this.armoryRanks.banishTokens;
    this.activeSmokeCount = 0;
    this.resetFpsMonitor();
    this.resetZoneHazard();
    this.clearJoystick();

    this.gameState = 'PLAYING';
    this.pausedBeforePortrait = false;

    // Initial Rookie Trooper group
    this.spawnTrooperGroup(this.applySwarmCount(4));

    soundEngine.startMusic(this.theme.id);
    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      soundEngine.duckMusic(true);
      this.clearJoystick();
      this.emitHud(true);
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      soundEngine.duckMusic(false);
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
        soundEngine.duckMusic(true);
        this.clearJoystick();
        this.emitHud(true);
      }
    } else if (this.pausedBeforePortrait) {
      this.pausedBeforePortrait = false;
      if (this.gameState === 'PAUSED') {
        this.gameState = 'PLAYING';
        soundEngine.duckMusic(false);
        this.lastTimestamp = performance.now();
        this.resetFpsMonitor();
        this.emitHud(true);
      }
    }
  }

  public setFallbackAutoPick(choice: FallbackChoiceId | null): void {
    this.fallbackAutoPick = choice;
    this.emitHud(true);
  }

  private applyFallbackChoiceEffect(choice: FallbackChoiceId): void {
    applyUpgradeToPlayer(this.player, choice);
    if (choice === 'bonus_medals') {
      this.spawnRing(this.player.x, this.player.y, '#FACC15', 56);
      soundEngine.playBonusMedalPickup();
    } else {
      this.spawnRing(this.player.x, this.player.y, '#10B981', 52);
      soundEngine.playSupplyPickup(false);
    }
  }

  private offerLevelUpChoices(ringColor: string, ringRadius: number): void {
    const choices = pickUpgradeOptions(
      this.player.ranks,
      this.player.evolutions,
      3 + this.player.extraUpgradeChoices,
      this.banishedUpgrades
    );
    if (isFallbackOptionList(choices) && this.fallbackAutoPick !== null) {
      this.applyFallbackChoiceEffect(this.fallbackAutoPick);
      this.emitHud(true);
      return;
    }
    this.spawnRing(this.player.x, this.player.y, ringColor, ringRadius);
    soundEngine.playLevelUp();
    this.upgradeChoices = choices;
    this.gameState = 'LEVEL_UP';
    soundEngine.duckMusic(true);
    this.clearJoystick();
    this.emitHud(true);
  }

  public selectUpgrade(upgradeId: UpgradeId, setAsDefault = false): void {
    if (this.gameState !== 'LEVEL_UP') return;
    if (isFallbackUpgradeId(upgradeId)) {
      this.applyFallbackChoiceEffect(upgradeId);
      if (setAsDefault) {
        this.fallbackAutoPick = upgradeId;
      }
      this.upgradeChoices = [];
      this.gameState = 'PLAYING';
      soundEngine.duckMusic(false);
      this.lastTimestamp = performance.now();
      this.resetFpsMonitor();
      this.emitHud(true);
      return;
    }
    const isEvo = isEvolutionId(upgradeId);
    applyUpgradeToPlayer(this.player, upgradeId);
    if (isEvo) {
      soundEngine.playEvolution();
      this.spawnRing(this.player.x, this.player.y, '#FACC15', 75);
      if (upgradeId === 'autonomous_bastion') {
        const stats = getTurretStats(Math.max(1, this.player.ranks.sentry_turret), true);
        for (let i = 0; i < this.turrets.activeCount; i++) {
          const t = this.turrets.items[i];
          if (!t.isEvolved) {
            t.isEvolved = true;
            t.maxLife = stats.duration * this.player.turretDurationMultiplier;
            t.life = Math.max(t.life, t.maxLife * 0.75);
            t.rocketTimer = 0.25;
            t.shieldTimer = 0.45;
            this.spawnRing(t.x, t.y, '#FACC15', 38);
          }
        }
      }
      let evolvedCount = 0;
      const evos = this.player.evolutions;
      for (const k in evos) {
        if (evos[k as keyof typeof evos]) evolvedCount++;
      }
      const reachedFullEvo = evolvedCount >= 6 && !this.reportedFullEvolvedRun;
      if (reachedFullEvo) {
        this.reportedFullEvolvedRun = true;
      }
      this.onProgressDelta?.({
        evolvedWeaponDelta: 1,
        fullEvolvedRunDelta: reachedFullEvo ? 1 : undefined,
      });
    }
    this.upgradeChoices = [];
    this.gameState = 'PLAYING';
    soundEngine.duckMusic(false);
    this.lastTimestamp = performance.now();
    this.resetFpsMonitor();
    this.emitHud(true);
  }

  public rerollUpgrades(): boolean {
    if (
      this.gameState !== 'LEVEL_UP' ||
      this.rerollsRemaining <= 0 ||
      this.upgradeChoices.length === 0 ||
      isFallbackOptionList(this.upgradeChoices)
    ) {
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
    if (
      this.gameState !== 'LEVEL_UP' ||
      this.banishesRemaining <= 0 ||
      isFallbackOptionList(this.upgradeChoices)
    ) {
      return false;
    }
    if (isFallbackUpgradeId(upgradeId) || isEvolutionId(upgradeId)) {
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
    this.beams.clear();
    this.turrets.clear();
    this.particles.clear();
    this.damageNumbers.clear();
    this.gems.clear();
    this.crates.clear();
    this.pickups.clear();
    this.fireZones.clear();
    this.clearBossMortars();
    Object.assign(this.player, this.createPlayerForCharacter(this.selectedCharacterId));
    this.clearJoystick();
    this.shakeTimer = 0;
    this.nukeFlashTimer = 0;
    this.bossKills = 0;
    this.reportedRunKills = 0;
    this.reportedRunBossKills = 0;
    this.reportedRunWholeSec = 0;
    this.reportedFullEvolvedRun = false;
    this.lastRunMedals = null;
    this.runFinished = false;
    this.upgradeChoices = [];
    this.fallbackAutoPick = null;
    this.banishedUpgrades.clear();
    this.rerollsRemaining = 2 + this.armoryRanks.rerollTokens;
    this.banishesRemaining = 2 + this.armoryRanks.banishTokens;
    this.activeSmokeCount = 0;
    this.resetFpsMonitor();
    this.elapsedSec = 0;
    this.gameSpeed = 1;
    this.timeRemaining = GAME_MODES[this.modeId].durationSec ?? 0;
    this.fieldPickupTimer = 18;
    this.eventTimer = MAP_EVENT_INTERVAL_SEC;
    this.clearMapEvent();
    this.resetZoneHazard();
    this.camX = 0;
    this.camY = 0;
    this.nextTimedBossSec = 60;
    this.timedBossWaveCount = 0;
    this.bossAlertTimer = 0;
    this.bossAlertInfo = null;
    this.majorBossUids.clear();
    this.enemyLosStamp.fill(0);
    this.enemyStuckTimer.fill(0);
    this.shieldBearerTimer = 9.0;
    this.flankerRaiderTimer = 7.5;
    this.gameState = 'TITLE';
    soundEngine.stopMusic(160);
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
    this.offerLevelUpChoices('#38BDF8', 58);
    return true;
  }

  public devSpawnBossNow(): boolean {
    if (this.gameState !== 'PLAYING' && this.gameState !== 'PAUSED') {
      return false;
    }
    const def = BOSS_LIST[this.devBossCycleIdx % BOSS_LIST.length];
    this.devBossCycleIdx = (this.devBossCycleIdx + 1) % BOSS_LIST.length;
    const isMajor = def.id === 'overclock_commander';
    const didSpawn = this.spawnBossArchetype(
      def.id,
      this.elapsedSec >= 180 ? 2 : 1,
      Math.random() * Math.PI * 2,
      true,
      isMajor,
      isMajor
    );
    if (didSpawn) {
      this.triggerBossAlert(def.id, isMajor);
    }
    this.emitHud(true);
    return didSpawn;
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

  public triggerUltimate(): boolean {
    if (this.gameState !== 'PLAYING') {
      return false;
    }
    const p = this.player;
    if (!p.ultimateName || p.ultimateCharge < 1) {
      return false;
    }

    p.ultimateCharge = 0;

    if (p.characterId === 'ballistics_engineer') {
      // Overcharged Rail-Salvo: fan of hyper-velocity piercing kinetic rail slugs + flash beams
      const stats = getGaussStats(Math.max(1, p.ranks.gauss_slug), true);
      const count = 11;
      const spreadStep = 0.085;
      const startAngle = p.aimAngle - ((count - 1) * spreadStep) * 0.5;
      const speed = stats.speed * 1.12 * p.projectileSpeedMultiplier;
      const salvoDmg = Math.round((stats.damage * 1.15 + p.level * 4) * p.damageMultiplier);
      const beamLen = 400 * p.rangeMultiplier;

      for (let i = 0; i < count; i++) {
        const angle = startAngle + i * spreadStep;
        const muzzleX = p.x + Math.cos(angle) * (p.radius + 9);
        const muzzleY = p.y + Math.sin(angle) * (p.radius + 9);

        if (i % 2 === 0) {
          this.spawnBeamSegment(
            muzzleX,
            muzzleY,
            muzzleX + Math.cos(angle) * beamLen,
            muzzleY + Math.sin(angle) * beamLen,
            BeamKind.RAIL_BEAM,
            0.22,
            6,
            0,
            '#22D3EE'
          );
        }

        const mIdx = this.missiles.activeCount;
        const m = this.missiles.acquire();
        if (!m) break;

        m.kind = MissileKind.RAILGUN_LANCE;
        m.isEvolved = true;
        m.leavesFireZone = false;
        m.x = muzzleX;
        m.y = muzzleY;
        m.prevX = muzzleX;
        m.prevY = muzzleY;
        m.vx = Math.cos(angle) * speed;
        m.vy = Math.sin(angle) * speed;
        m.radius = 8;
        m.damage = salvoDmg;
        m.maxLife = 0.95;
        m.life = m.maxLife;
        m.pierce = stats.pierce + p.bonusPierce + 3;
        m.bouncesLeft = 0;
        m.canSplit = false;
        m.trailTimer = 0.015;
        m.smokeTimer = 0;
        this.clearMissileHits(mIdx);
      }

      p.muzzleFlashTimer = 0.14;
      this.spawnRing(p.x, p.y, '#22D3EE', 68);
      this.spawnHitSparks(
        p.x + Math.cos(p.aimAngle) * 20,
        p.y + Math.sin(p.aimAngle) * 20,
        '#FEF08A',
        12
      );
      this.shakeTimer = Math.max(this.shakeTimer, 0.22);
      this.shakeIntensity = Math.max(this.shakeIntensity, 6.5);
      soundEngine.playRailSalvoUltimate();
    } else if (p.characterId === 'fortification_officer') {
      // Perimeter Bastion Drop: protective shockwave + ring of 4 auto-turrets
      const shockR = Math.round(165 * p.areaMultiplier);
      const shockDmg = Math.round((28 + p.level * 5) * p.damageMultiplier);
      this.spawnEmpRing(p.x, p.y, shockR);
      this.spawnRing(p.x, p.y, '#34D399', shockR * 0.85);
      this.spawnHitSparks(p.x, p.y, '#6EE7B7', 12);
      p.invulnTimer = Math.max(p.invulnTimer, 0.75);

      for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
        const e = this.enemies.items[j];
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const hitR = shockR + e.radius;
        const dSq = dx * dx + dy * dy;
        if (dSq <= hitR * hitR) {
          if (e.kind !== EnemyKind.BOSS_JET) {
            const d = Math.sqrt(dSq) || 1;
            e.x += (dx / d) * 115;
            e.y += (dy / d) * 115;
            e.stunTimer = Math.max(e.stunTimer, 0.75);
          }
          const dmg = this.rollCritDamage(shockDmg);
          this.damageEnemyAt(j, dmg, this.lastCritHit ? '#FACC15' : '#34D399');
        }
      }

      const evolved = p.evolutions.autonomous_bastion;
      const stats = getTurretStats(Math.max(1, p.ranks.sentry_turret), evolved);
      const ringCount = 4;
      const dropRadius = 68;

      for (let k = 0; k < ringCount; k++) {
        if (this.turrets.activeCount >= this.turrets.items.length) {
          let oldestIdx = 0;
          let minLife = this.turrets.items[0].life;
          for (let i = 1; i < this.turrets.activeCount; i++) {
            if (this.turrets.items[i].life < minLife) {
              minLife = this.turrets.items[i].life;
              oldestIdx = i;
            }
          }
          this.turrets.release(oldestIdx);
        }

        const t = this.turrets.acquire();
        if (!t) break;
        const angle = p.aimAngle + (k / ringCount) * Math.PI * 2;
        t.x = p.x + Math.cos(angle) * dropRadius;
        t.y = p.y + Math.sin(angle) * dropRadius;
        if (this.isMaskArena()) {
          this.resolveArenaCliffCollision(t, 16);
        } else if (this.theme.zoneMechanic === 'urban_blocks') {
          resolveUrbanBlockCollision(t, 16);
        }
        t.aimAngle = angle;
        t.maxLife = 8.5 * p.turretDurationMultiplier;
        t.life = t.maxLife;
        t.fireTimer = 0.12;
        t.burstLeft = 0;
        t.burstTimer = 0;
        t.rocketTimer = evolved ? 0.45 : 0;
        t.shieldTimer = evolved ? 0.9 : 0;
        t.muzzleFlashTimer = 0;
        t.recoil = 0;
        t.range = stats.range * 1.15 * p.rangeMultiplier;
        t.damage = Math.round(stats.damage * 1.15 * p.damageMultiplier);
        t.isEvolved = evolved;
        t.isUltimate = true;
        t.deployAnim = 0;

        this.spawnRing(t.x, t.y, '#34D399', 28);
      }

      this.shakeTimer = Math.max(this.shakeTimer, 0.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
      soundEngine.playBastionDropUltimate();
    }

    this.emitHud(true);
    return true;
  }

  public resize = (): void => {
    const rect = this.canvas.getBoundingClientRect();
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const rawW = rect.width >= 1 ? rect.width : vv && vv.width >= 1 ? vv.width : window.innerWidth;
    const rawH = rect.height >= 1 ? rect.height : vv && vv.height >= 1 ? vv.height : window.innerHeight;
    const w = Math.max(1, Math.round(rawW));
    const h = Math.max(1, Math.round(rawH));
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    this.currentDpr = dpr;
    this.viewWidth = w;
    this.viewHeight = h;

    const targetW = Math.max(1, Math.floor(w * dpr));
    const targetH = Math.max(1, Math.floor(h * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    // Let CSS (w-full h-full / 100dvh) own display sizing so fullscreen transitions never lag or clip
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.clampCameraToArena();
  };

  private clampCameraToArena(): void {
    if (!this.isMaskArena()) return;
    if (this.theme.id === 'arctic') {
      clampArcticCamera(
        this.camX,
        this.camY,
        this.viewWidth,
        this.viewHeight,
        this.cameraZoom,
        this.camClampScratch
      );
    } else if (this.theme.id === 'jungle') {
      clampJungleCamera(
        this.camX,
        this.camY,
        this.viewWidth,
        this.viewHeight,
        this.cameraZoom,
        this.camClampScratch
      );
    } else if (this.theme.id === 'naval') {
      clampNavalCamera(
        this.camX,
        this.camY,
        this.viewWidth,
        this.viewHeight,
        this.cameraZoom,
        this.camClampScratch
      );
    } else if (this.theme.id === 'urban') {
      clampUrbanCamera(
        this.camX,
        this.camY,
        this.viewWidth,
        this.viewHeight,
        this.cameraZoom,
        this.camClampScratch
      );
    } else if (this.theme.id === 'volcanic') {
      clampVolcanicCamera(
        this.camX,
        this.camY,
        this.viewWidth,
        this.viewHeight,
        this.cameraZoom,
        this.camClampScratch
      );
    } else {
      clampDesertCamera(
        this.camX,
        this.camY,
        this.viewWidth,
        this.viewHeight,
        this.cameraZoom,
        this.camClampScratch
      );
    }
    this.camX = this.camClampScratch.x;
    this.camY = this.camClampScratch.y;
  }

  private clearJoystick(): void {
    this.joystick.active = false;
    this.joystick.pointerId = -1;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.gameState !== 'PLAYING') return;
    if (this.joystick.active) return;

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    soundEngine.unlock();
    this.joystick.active = true;
    this.joystick.pointerId = e.pointerId;
    this.joystick.originX = px;
    this.joystick.originY = py;
    this.joystick.currentX = px;
    this.joystick.currentY = py;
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

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const rawDx = px - this.joystick.originX;
    const rawDy = py - this.joystick.originY;
    const dist = Math.hypot(rawDx, rawDy);
    const maxR = this.joystick.maxRadius;

    if (dist > maxR && dist > 0) {
      const scale = maxR / dist;
      this.joystick.currentX = this.joystick.originX + rawDx * scale;
      this.joystick.currentY = this.joystick.originY + rawDy * scale;
    } else {
      this.joystick.currentX = px;
      this.joystick.currentY = py;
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
      case 'Space':
      case 'KeyE':
        if (this.gameState === 'PLAYING' && this.triggerUltimate()) {
          e.preventDefault();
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

  private handleVisibilityChange = (): void => {
    if (typeof document !== 'undefined' && document.hidden) {
      this.handleBlur();
      if (this.gameState === 'PLAYING') {
        this.gameState = 'PAUSED';
        soundEngine.duckMusic(true);
        this.emitHud(true);
      }
      soundEngine.suspend();
    } else {
      soundEngine.resume();
    }
  };

  private handlePageHide = (): void => {
    this.handleBlur();
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      soundEngine.duckMusic(true);
      this.emitHud(true);
    }
    soundEngine.suspend();
  };

  private attachEvents(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('pagehide', this.handlePageHide);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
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
    window.removeEventListener('pagehide', this.handlePageHide);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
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
      const mag = this.shakeIntensity * Math.min(1, this.shakeTimer / 0.22);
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
      beams: this.beams,
      turrets: this.turrets,
      particles: this.particles,
      damageNumbers: this.damageNumbers,
      gems: this.gems,
      crates: this.crates,
      pickups: this.pickups,
      fireZones: this.fireZones,
      mapEvent: this.mapEvent,
      zoneHazard: this.zoneHazard,
      joystick: this.joystick,
      bossMortars: this.bossMortars,
      language: this.language,
      debugDesertColliders: this.debugDesertColliders,
      debugArcticColliders: this.debugArcticColliders,
      debugJungleColliders: this.debugJungleColliders,
      debugNavalColliders: this.debugNavalColliders,
      debugUrbanColliders: this.debugUrbanColliders,
      debugVolcanicColliders: this.debugVolcanicColliders,
    });

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    const p = this.player;

    this.losCacheFrameId = (this.losCacheFrameId + 1) | 0;
    if (this.losCacheFrameId <= 0 || this.losCacheFrameId > 0x70000000) {
      this.losCacheFrameId = 1;
      this.enemyLosStamp.fill(0);
    }

    if (this.bossAlertTimer > 0) {
      this.bossAlertTimer = Math.max(0, this.bossAlertTimer - dt);
      if (this.bossAlertTimer === 0 && this.bossAlertInfo) {
        this.bossAlertInfo = null;
        this.emitHud(true);
      }
    }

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

    // Zone mechanics update (sand gusts, ice traction & thermal vents, deck roll waves)
    this.updateZoneHazard(dt);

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

    if (p.overclockTimer > 0) {
      p.overclockTimer = Math.max(0, p.overclockTimer - dt);
    }
    const overclockActive = p.overclockTimer > 0;
    const activeMoveSpeed = overclockActive ? p.speed * 1.2 : p.speed;
    const targetVx = moveX * activeMoveSpeed;
    const targetVy = moveY * activeMoveSpeed;
    const mechanic = this.theme.zoneMechanic;
    this.zoneHazard.playerOnIce = mechanic === 'arctic_ice' && isPointInArcticIce(p.x, p.y);
    this.zoneHazard.playerInSand = mechanic === 'desert_gust' && isPointInDesertSand(p.x, p.y);

    if (this.zoneHazard.playerOnIce) {
      // Lowered traction/deceleration on Arctic slick ice -> smooth tactical slide momentum
      const slideBlend = 1 - Math.exp(-3.3 * dt);
      p.vx += (targetVx - p.vx) * slideBlend;
      p.vy += (targetVy - p.vy) * slideBlend;
    } else if (mechanic === 'arctic_ice') {
      const gripBlend = 1 - Math.exp(-18 * dt);
      p.vx += (targetVx - p.vx) * gripBlend;
      p.vy += (targetVy - p.vy) * gripBlend;
    } else {
      p.vx = targetVx;
      p.vy = targetVy;
    }

    let driftVx = 0;
    let driftVy = 0;
    if (
      this.zoneHazard.phase === 'active' &&
      (mechanic === 'desert_gust' || mechanic === 'naval_swell')
    ) {
      const pushSpeed = mechanic === 'desert_gust' ? 36 : 34;
      driftVx = this.zoneHazard.dirX * pushSpeed * this.zoneHazard.strength;
      driftVy = this.zoneHazard.dirY * pushSpeed * this.zoneHazard.strength;
    }

    p.x += (p.vx + driftVx) * dt;
    p.y += (p.vy + driftVy) * dt;

    if (this.isMaskArena()) {
      this.resolveArenaCliffCollision(p, p.radius);
    } else if (mechanic === 'urban_blocks') {
      resolveUrbanBlockCollision(p, p.radius);
    }

    if (mag > 0.05) {
      p.moveAngle = Math.atan2(moveY, moveX);
      p.walkPhase += dt * (overclockActive ? 16 : 13);
      if (overclockActive && !this.lowFpsMode && Math.random() < 0.3) {
        this.spawnHitSparks(p.x - moveX * p.radius * 0.7, p.y - moveY * p.radius * 0.7, '#22D3EE', 1);
      }
    }

    this.camX = p.x;
    this.camY = p.y;
    this.clampCameraToArena();

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.muzzleFlashTimer > 0) p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - dt);
    if (p.ultimateName && p.ultimateCharge < 1) {
      p.ultimateCharge = Math.min(1, p.ultimateCharge + dt / Math.max(1, p.ultimateCooldownSec));
    }

    // Wave Director, 35s Tactical Supply Crates, Low-Frequency Field Pickups & 90s Map Events
    this.updateWaveDirector(dt);

    this.crateTimer -= dt;
    if (this.crateTimer <= 0) {
      this.crateTimer = CRATE_INTERVAL_SEC;
      this.spawnSupplyCrate();
    }

    this.updateFieldPickups(dt);

    this.eventTimer -= dt;
    if (this.eventTimer <= 0) {
      this.eventTimer += MAP_EVENT_INTERVAL_SEC;
      this.spawnNextMapEvent();
    }
    if (this.mapEvent.active) {
      this.updateMapEvent(dt);
    }

    // Character facing angle (targets nearest visible enemy, convoy truck, or supply crate)
    const targetRange = 520 * p.rangeMultiplier;
    const maskLosActive = this.isMaskArena();
    const nearestIdx = this.findNearestEnemyIndex(p.x, p.y, targetRange, maskLosActive);
    const convoyTargetActive =
      this.mapEvent.active &&
      this.mapEvent.type === 'supply_convoy' &&
      Math.hypot(this.mapEvent.convoyX - p.x, this.mapEvent.convoyY - p.y) <= targetRange &&
      (!maskLosActive ||
        this.hasArenaLineOfSight(p.x, p.y, this.mapEvent.convoyX, this.mapEvent.convoyY));
    const nearestCrateIdx =
      nearestIdx === -1 && !convoyTargetActive
        ? this.findNearestCrateIndex(p.x, p.y, 420 * p.rangeMultiplier, maskLosActive)
        : -1;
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

    const weaponDt = overclockActive ? dt * 1.38 : dt;

    // 1. Homing Micro-Missiles / Evolved Swarm Barrage
    if (p.ranks.homing_missiles > 0) {
      p.missileCooldown -= weaponDt;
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
      p.orbitAngle += stats.spinSpeed * (overclockActive ? 1.32 : 1) * dt;
      if (evolved) {
        p.bladeSpinAngle += 14 * dt;
      }
      const dmg = Math.round(stats.damage * p.damageMultiplier);
      this.updateIsotopeOrbs(stats.count, dmg, stats.knockback, stats.hitCooldown, evolved);
    }

    // 3. Tactical Mortar Shells / Evolved Carpet Bombing
    if (p.ranks.mortar_shells > 0) {
      p.mortarCooldown -= weaponDt;
      if (p.mortarCooldown <= 0) {
        const evolved = p.evolutions.carpet_bombing;
        const stats = getMortarStats(p.ranks.mortar_shells, evolved);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        const splashR = Math.round(stats.splashRadius * p.areaMultiplier);
        this.fireMortarVolley(stats.count, splashR, dmg, evolved);
        p.mortarCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 4. EMP Shockwave Pulse / Evolved Ion Storm Generator
    if (p.ranks.emp_pulse > 0) {
      const evolved = p.evolutions.ion_storm;
      const stats = getEmpStats(p.ranks.emp_pulse, evolved);
      p.empCooldown -= weaponDt;
      if (p.empCooldown <= 0) {
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        const radius = Math.round(stats.radius * p.areaMultiplier);
        this.triggerEmpPulse(radius, dmg, stats.stunDuration);
        p.muzzleFlashTimer = Math.max(p.muzzleFlashTimer, 0.085);
        p.empCooldown = stats.interval * p.cooldownMultiplier;
      }
      if (evolved) {
        p.ionArcCooldown -= weaponDt;
        if (p.ionArcCooldown <= 0) {
          const arcDmg = Math.round(stats.chainDamage * p.damageMultiplier);
          this.triggerIonChainLightning(
            stats.chainCount,
            arcDmg,
            stats.chainRange * p.rangeMultiplier
          );
          p.muzzleFlashTimer = Math.max(p.muzzleFlashTimer, 0.075);
          p.ionArcCooldown = stats.chainInterval * p.cooldownMultiplier;
        }
      }
    }

    // 5. Ricochet Gauss Slug / Evolved Railgun Lance
    if (p.ranks.gauss_slug > 0) {
      p.gaussCooldown -= weaponDt;
      if (
        p.gaussCooldown <= 0 &&
        (nearestIdx !== -1 || convoyTargetActive || nearestCrateIdx !== -1)
      ) {
        const evolved = p.evolutions.railgun_lance;
        const stats = getGaussStats(p.ranks.gauss_slug, evolved);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        this.fireGaussVolley(
          p.aimAngle,
          stats.count,
          dmg,
          stats.speed,
          stats.bounces,
          stats.pierce,
          evolved
        );
        p.gaussCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 6. Deployable Sentry Turret / Evolved Autonomous Bastion
    if (p.ranks.sentry_turret > 0) {
      p.turretCooldown -= weaponDt;
      if (p.turretCooldown <= 0) {
        const evolved = p.evolutions.autonomous_bastion;
        const stats = getTurretStats(p.ranks.sentry_turret, evolved);
        this.deploySentryTurret(stats, evolved);
        p.turretCooldown = stats.deployInterval * p.cooldownMultiplier * p.turretDeploySpeedMultiplier;
      }
    }

    // 7. Spring-Loaded Mortar / Evolved Jack-in-the-Box Barrage (aerial arc, bypasses cliffs)
    if (p.ranks.spring_mortar > 0) {
      p.springMortarCooldown -= weaponDt;
      if (p.springMortarCooldown <= 0) {
        const evolved = p.evolutions.cluster_jackbox;
        const stats = getSpringMortarStats(p.ranks.spring_mortar, evolved);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        const splashR = Math.round(stats.splashRadius * p.areaMultiplier);
        this.fireSpringMortarVolley(stats.count, splashR, dmg, stats.clusterCount, evolved);
        p.springMortarCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 8. Pop-Up Minefield / Evolved Seismic Mine Ring (walkable ground mines)
    if (p.ranks.toy_minefield > 0) {
      p.mineCooldown -= weaponDt;
      if (p.mineCooldown <= 0) {
        const evolved = p.evolutions.seismic_carpet;
        const stats = getToyMineStats(p.ranks.toy_minefield, evolved);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        const splashR = Math.round(stats.splashRadius * p.areaMultiplier);
        this.deployToyMines(
          stats.count,
          splashR,
          dmg,
          stats.life,
          stats.triggerRadius * p.areaMultiplier,
          evolved
        );
        p.mineCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 9. Static Arc Coil / Evolved Tesla Overdrive (chain lightning arcs over cliffs)
    if (p.ranks.static_coil > 0) {
      p.staticCoilCooldown -= weaponDt;
      if (p.staticCoilCooldown <= 0) {
        const evolved = p.evolutions.tesla_overdrive;
        const stats = getStaticCoilStats(p.ranks.static_coil, evolved);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        this.triggerIonChainLightning(
          stats.chainCount,
          dmg,
          stats.chainRange * p.rangeMultiplier,
          evolved ? '#E879F9' : '#C084FC'
        );
        p.muzzleFlashTimer = Math.max(p.muzzleFlashTimer, 0.075);
        p.staticCoilCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 10. Ricochet Toy Disc / Evolved Hyper-Bounce Chakram (ground projectile, respects LoS)
    if (p.ranks.ricochet_disc > 0) {
      p.discCooldown -= weaponDt;
      if (
        p.discCooldown <= 0 &&
        (nearestIdx !== -1 || convoyTargetActive || nearestCrateIdx !== -1)
      ) {
        const evolved = p.evolutions.hyper_spinner;
        const stats = getRicochetDiscStats(p.ranks.ricochet_disc, evolved);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        this.fireRicochetDiscVolley(
          p.aimAngle,
          stats.count,
          dmg,
          stats.speed,
          stats.bounces + p.bonusPierce,
          evolved
        );
        p.discCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 11. Paperclip Recon Drone / Evolved Ace Paperclip Wing (drone exception: bypasses cliffs & LoS)
    if (p.ranks.recon_drone > 0) {
      if (p.ranks.isotope_orbs <= 0) {
        p.orbitAngle += (p.evolutions.sky_squadron ? 2.4 : 1.75) * dt;
      }
      p.droneCooldown -= weaponDt;
      if (p.droneCooldown <= 0) {
        const evolved = p.evolutions.sky_squadron;
        const stats = getReconDroneStats(p.ranks.recon_drone, evolved);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        this.fireReconDroneDarts(
          stats.droneCount,
          dmg,
          stats.speed,
          stats.range * p.rangeMultiplier,
          evolved
        );
        p.droneCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 12. Toy-Box Flak Cannon / Evolved Grand Broadside (ground cone, respects LoS)
    if (p.ranks.confetti_flak > 0) {
      p.flakCooldown -= weaponDt;
      if (
        p.flakCooldown <= 0 &&
        (nearestIdx !== -1 || convoyTargetActive || nearestCrateIdx !== -1)
      ) {
        const evolved = p.evolutions.party_broadside;
        const stats = getConfettiFlakStats(p.ranks.confetti_flak, evolved);
        const dmg = Math.round(stats.damage * p.damageMultiplier);
        this.fireConfettiFlakVolley(
          p.aimAngle,
          stats.pellets,
          dmg,
          stats.speed,
          stats.spreadRad,
          stats.range * p.rangeMultiplier,
          evolved
        );
        p.flakCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    this.updateTurrets(dt);
    this.updateMissiles(dt);
    this.updateBeams(dt);
    this.updateFireZones(dt);
    this.updateBossMortars(dt);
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
    const playtimeSecDelta = wholeSec - this.reportedRunWholeSec;
    if (killsDelta <= 0 && bossKillsDelta <= 0 && playtimeSecDelta <= 0) {
      return;
    }
    if (killsDelta > 0) this.reportedRunKills = this.player.kills;
    if (bossKillsDelta > 0) this.reportedRunBossKills = this.bossKills;
    if (playtimeSecDelta > 0) this.reportedRunWholeSec = wholeSec;
    this.onProgressDelta({
      killsDelta: killsDelta > 0 ? killsDelta : undefined,
      bossKillsDelta: bossKillsDelta > 0 ? bossKillsDelta : undefined,
      playtimeSecDelta: playtimeSecDelta > 0 ? playtimeSecDelta : undefined,
      survivalSec: wholeSec,
    });
  }

  private applySwarmCount(baseCount: number): number {
    if (!this.threatModifiers.double_swarm) return baseCount;
    const raw = baseCount * 1.4;
    const whole = Math.floor(raw);
    return whole + (Math.random() < raw - whole ? 1 : 0);
  }

  private clearBossMortars(): void {
    for (let i = 0; i < this.bossMortars.length; i++) {
      this.bossMortars[i].active = false;
    }
  }

  private getActiveBossCount(): number {
    let count = 0;
    for (let i = 0; i < this.enemies.activeCount; i++) {
      if (this.enemies.items[i].kind === EnemyKind.BOSS_JET) count++;
    }
    return count;
  }

  private hasActiveMajorBoss(): boolean {
    for (let i = 0; i < this.enemies.activeCount; i++) {
      const e = this.enemies.items[i];
      if (e.kind !== EnemyKind.BOSS_JET) continue;
      if (this.majorBossUids.has(this.enemyUids[i]) || e.bossType === 4) {
        return true;
      }
    }
    return false;
  }

  private triggerBossAlert(bossId: BossId, isMajor: boolean): void {
    const def = BOSS_DEFINITIONS[bossId];
    this.bossAlertInfo = {
      name: def.name,
      nameFa: def.nameFa,
      isMajor,
      accentColor: isMajor ? '#F43F5E' : def.accentColor,
    };
    this.bossAlertTimer = isMajor ? 2.8 : 2.2;
  }

  private spawnTimedBossMilestone(minuteMark: number, isMajor: boolean): void {
    const baseAngle = Math.random() * Math.PI * 2;
    if (isMajor) {
      // Every 3 minutes (3m, 6m, 9m...): prioritize major boss without double-stacking a standard boss
      const tier = Math.max(2, Math.floor(minuteMark / 3) + 1);
      const allowAboveCap = !this.hasActiveMajorBoss();
      const didSpawn = this.spawnBossArchetype(
        'overclock_commander',
        tier,
        baseAngle,
        true,
        true,
        allowAboveCap
      );
      if (didSpawn) {
        this.triggerBossAlert('overclock_commander', true);
        this.emitHud(true);
      }
      return;
    }

    const standardCycle: readonly BossId[] = [
      'baron_brickwall',
      'windup_titan',
      'mortar_crate',
      'marshal_paperclip',
    ];
    const bossId = standardCycle[this.timedBossWaveCount % standardCycle.length];
    this.timedBossWaveCount++;
    const tier = minuteMark >= 5 ? 2 : 1;

    let spawned = false;
    if (this.getActiveBossCount() < MAX_CONCURRENT_BOSSES) {
      spawned = this.spawnBossArchetype(bossId, tier, baseAngle, true, false, false);
    }
    if (
      spawned &&
      this.threatModifiers.twin_air_wing &&
      this.getActiveBossCount() < MAX_CONCURRENT_BOSSES
    ) {
      const companion: BossId =
        bossId === 'marshal_paperclip' ? 'baron_brickwall' : 'marshal_paperclip';
      this.spawnBossArchetype(companion, tier, baseAngle + Math.PI, false, false, false);
    }

    if (spawned) {
      this.triggerBossAlert(bossId, false);
      this.emitHud(true);
    }
  }

  private updateTimedBossDirector(elapsed: number): void {
    while (elapsed >= this.nextTimedBossSec) {
      const minuteMark = Math.round(this.nextTimedBossSec / 60);
      const isMajor = minuteMark % 3 === 0;
      this.spawnTimedBossMilestone(minuteMark, isMajor);
      this.nextTimedBossSec += 60;
    }
  }

  private updateWaveDirector(dt: number): void {
    const elapsed = this.elapsedSec;
    this.updateEliteWaves(dt);
    // Unified timed boss schedule across all modes: standard every 60s, major every 180s
    this.updateTimedBossDirector(elapsed);

    if (this.modeId === 'blitz') {
      const progress = Math.min(1, elapsed / 300);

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

    // Endless Mode continuous wave pressure scaling
    const minsFloat = elapsed / 60;
    const wholeMins = Math.floor(minsFloat);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.72, 2.35 - minsFloat * 0.14);
      const groupSize = Math.min(7, 3 + Math.floor(wholeMins / 2));
      this.spawnTrooperGroup(this.applySwarmCount(groupSize));
    }

    if (elapsed >= 60) {
      this.droneTimer -= dt;
      if (this.droneTimer <= 0) {
        this.droneTimer = Math.max(1.4, 4.2 - minsFloat * 0.22);
        const lineCount = Math.min(6, 3 + Math.floor(Math.max(0, wholeMins - 1) / 2));
        this.spawnDroneDiagonalSquad(this.applySwarmCount(lineCount));
      }
    }

    if (elapsed >= 120) {
      this.juggTimer -= dt;
      if (this.juggTimer <= 0) {
        this.juggTimer = Math.max(2.2, 6.8 - minsFloat * 0.35);
        const baseCount = Math.min(3, 1 + Math.floor(Math.max(0, wholeMins - 2) / 3));
        const count = this.applySwarmCount(baseCount);
        for (let i = 0; i < count; i++) {
          this.spawnJuggernaut();
        }
      }
    }
  }

  private updateEliteWaves(dt: number): void {
    const pacing = getPhaseElitePacing(this.modeId, this.elapsedSec, this.lowFpsMode);
    const poolHasHeadroom = this.enemies.activeCount < this.enemies.items.length - 16;

    if (pacing.flankerUnlocked) {
      this.flankerRaiderTimer -= dt;
      if (this.flankerRaiderTimer <= 0) {
        this.flankerRaiderTimer = pacing.flankerIntervalSec;
        if (poolHasHeadroom) {
          const count = this.lowFpsMode ? 1 : this.applySwarmCount(pacing.flankerBatchCount);
          const baseAngle = Math.random() * Math.PI * 2;
          for (let i = 0; i < count; i++) {
            const offset = (i - (count - 1) * 0.5) * 0.32;
            this.spawnFlankerRaider(baseAngle + offset);
          }
        }
      }
    }

    if (pacing.shieldUnlocked) {
      this.shieldBearerTimer -= dt;
      if (this.shieldBearerTimer <= 0) {
        this.shieldBearerTimer = pacing.shieldIntervalSec;
        if (poolHasHeadroom) {
          const count = this.lowFpsMode ? 1 : this.applySwarmCount(pacing.shieldBatchCount);
          const baseAngle = Math.random() * Math.PI * 2;
          for (let i = 0; i < count; i++) {
            const offset = (i - (count - 1) * 0.5) * 0.28;
            this.spawnShieldBearer(baseAngle + offset);
          }
        }
      }
    }
  }

  private getEnemyScaling(): {
    trooperHp: number;
    droneHp: number;
    juggHp: number;
    shieldHp: number;
    flankerHp: number;
    trooperSpeed: number;
    droneSpeed: number;
    juggSpeed: number;
    shieldSpeed: number;
    flankerSpeed: number;
  } {
    const elapsed = this.elapsedSec;
    const doc = TACTICAL_DOCTRINE_MAP[this.selectedDoctrineId];
    const hpMult = (this.threatModifiers.double_swarm ? 0.85 : 1) * doc.enemyHpMult;
    const speedMult = (this.threatModifiers.hyper_speed ? 1.25 : 1) * doc.enemySpeedMult;

    if (this.modeId === 'blitz') {
      const progress = Math.min(1, elapsed / 300);
      return {
        trooperHp: (1 + progress * 1.4) * hpMult,
        droneHp: (1 + progress * 1.1) * hpMult,
        juggHp: (1 + progress * 1.45) * hpMult,
        shieldHp: (1 + progress * 1.55) * hpMult,
        flankerHp: (1 + progress * 1.35) * hpMult,
        trooperSpeed: Math.round((82 + Math.min(24, elapsed * 0.08)) * speedMult),
        droneSpeed: Math.round((178 + Math.min(42, elapsed * 0.14)) * speedMult),
        juggSpeed: Math.round((62 + Math.min(16, elapsed * 0.05)) * speedMult),
        shieldSpeed: Math.round((74 + Math.min(18, elapsed * 0.06)) * speedMult),
        flankerSpeed: Math.round((132 + Math.min(34, elapsed * 0.11)) * speedMult),
      };
    }

    if (this.modeId === 'operation') {
      // Three 5-minute phases (0-5m, 5-10m, 10-15m) with smooth continuous ramp
      const phaseRamp = Math.min(2, elapsed / 300);
      const progress = Math.min(1, elapsed / 900);
      return {
        trooperHp: (1 + progress * 2.8 + phaseRamp * 0.25) * hpMult,
        droneHp: (1 + progress * 2.3 + phaseRamp * 0.2) * hpMult,
        juggHp: (1 + progress * 3.0 + phaseRamp * 0.3) * hpMult,
        shieldHp: (1 + progress * 3.1 + phaseRamp * 0.32) * hpMult,
        flankerHp: (1 + progress * 2.5 + phaseRamp * 0.24) * hpMult,
        trooperSpeed: Math.round((82 + Math.min(34, elapsed * 0.038)) * speedMult),
        droneSpeed: Math.round((178 + Math.min(54, elapsed * 0.06)) * speedMult),
        juggSpeed: Math.round((62 + Math.min(22, elapsed * 0.025)) * speedMult),
        shieldSpeed: Math.round((74 + Math.min(26, elapsed * 0.029)) * speedMult),
        flankerSpeed: Math.round((132 + Math.min(44, elapsed * 0.049)) * speedMult),
      };
    }

    // Endless Mode: smooth continuous HP & speed scaling
    const mins = elapsed / 60;
    const hpScale = 1 + mins * 0.32 + Math.max(0, mins - 5) * 0.12;
    const speedScale = Math.min(2.15, 1 + mins * 0.055) * speedMult;
    return {
      trooperHp: hpScale * hpMult,
      droneHp: hpScale * 0.92 * hpMult,
      juggHp: hpScale * 1.1 * hpMult,
      shieldHp: hpScale * 1.12 * hpMult,
      flankerHp: hpScale * 0.96 * hpMult,
      trooperSpeed: Math.round(82 * speedScale),
      droneSpeed: Math.round(178 * speedScale),
      juggSpeed: Math.round(62 * speedScale),
      shieldSpeed: Math.round(74 * speedScale),
      flankerSpeed: Math.round(132 * speedScale),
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
    const zoom = Math.max(0.4, this.cameraZoom);
    const halfViewW = (this.viewWidth * 0.5) / zoom + 24;
    const halfViewH = (this.viewHeight * 0.5) / zoom + 24;
    if (this.isMaskArena()) {
      this.getArenaEnemySpawnPoint(
        anchor.x,
        anchor.y,
        this.player.x,
        this.player.y,
        18,
        this.relayPosScratch,
        this.camX,
        this.camY,
        halfViewW,
        halfViewH
      );
      anchor.x = this.relayPosScratch.x;
      anchor.y = this.relayPosScratch.y;
    }
    const anchorX = anchor.x;
    const anchorY = anchor.y;

    for (let i = 0; i < groupSize; i++) {
      if (this.enemies.activeCount >= this.enemies.items.length) break;
      const idx = this.enemies.activeCount;
      const e = this.enemies.acquire();
      if (!e) break;

      const offsetAngle = (i / groupSize) * Math.PI * 2;
      const clusterR = i === 0 ? 0 : 28 + Math.random() * 18;
      e.x = anchorX + Math.cos(offsetAngle) * clusterR;
      e.y = anchorY + Math.sin(offsetAngle) * clusterR;
      e.radius = 15;
      if (this.isMaskArena() && !this.isArenaPointWalkable(e.x, e.y, e.radius)) {
        e.x = anchorX;
        e.y = anchorY;
        this.resolveArenaCliffCollision(e, e.radius);
      }
      e.vx = 0;
      e.vy = 0;
      e.kind = EnemyKind.TROOPER;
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
      e.eliteTimer = 0;
      e.elitePhase = 0;
      const variantRoll = Math.random();
      e.strafeSign = variantRoll < 0.65 ? 1 : variantRoll < 0.87 ? 2 : 3;
      e.shieldFlash = 0;

      this.registerEnemySpawn(idx, e.x, e.y);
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
      e.eliteTimer = 0;
      e.elitePhase = 0;
      e.strafeSign = 1;
      e.shieldFlash = 0;

      this.registerEnemySpawn(idx, e.x, e.y);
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
    e.radius = 23;
    if (this.isMaskArena()) {
      const zoom = Math.max(0.4, this.cameraZoom);
      this.getArenaEnemySpawnPoint(
        pos.x,
        pos.y,
        this.player.x,
        this.player.y,
        e.radius,
        e,
        this.camX,
        this.camY,
        (this.viewWidth * 0.5) / zoom + 24,
        (this.viewHeight * 0.5) / zoom + 24
      );
    }
    e.vx = 0;
    e.vy = 0;
    e.kind = EnemyKind.JUGGERNAUT;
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
    e.eliteTimer = 0;
    e.elitePhase = 0;
    e.strafeSign = Math.random() < 0.65 ? 1 : 2;
    e.shieldFlash = 0;

    this.registerEnemySpawn(idx, e.x, e.y);
  }

  private spawnShieldBearer(spawnAngle = Math.random() * Math.PI * 2): void {
    if (this.enemies.activeCount >= this.enemies.items.length) return;
    const idx = this.enemies.activeCount;
    const e = this.enemies.acquire();
    if (!e) return;

    const scaling = this.getEnemyScaling();
    const pos = this.getPerimeterPos(spawnAngle);

    e.x = pos.x;
    e.y = pos.y;
    e.radius = 19;
    if (this.isMaskArena()) {
      const zoom = Math.max(0.4, this.cameraZoom);
      this.getArenaEnemySpawnPoint(
        pos.x,
        pos.y,
        this.player.x,
        this.player.y,
        e.radius,
        e,
        this.camX,
        this.camY,
        (this.viewWidth * 0.5) / zoom + 24,
        (this.viewHeight * 0.5) / zoom + 24
      );
    }
    e.vx = 0;
    e.vy = 0;
    e.kind = EnemyKind.SHIELD_BEARER;
    e.maxHp = Math.round(72 * scaling.shieldHp);
    e.hp = e.maxHp;
    e.speed = scaling.shieldSpeed;
    e.damage = 18;
    e.xpValue = 24;
    e.hitFlash = 0;
    e.orbHitTimer = 0;
    e.stunTimer = 0;
    e.wobblePhase = Math.random() * Math.PI * 2;
    e.rotorPhase = 0;
    e.facingAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    e.bossState = 0;
    e.eliteTimer = 0;
    e.elitePhase = 0;
    e.strafeSign = 1;
    e.shieldFlash = 0;

    this.registerEnemySpawn(idx, e.x, e.y);
  }

  private spawnFlankerRaider(spawnAngle = Math.random() * Math.PI * 2): void {
    if (this.enemies.activeCount >= this.enemies.items.length) return;
    const idx = this.enemies.activeCount;
    const e = this.enemies.acquire();
    if (!e) return;

    const scaling = this.getEnemyScaling();
    const pos = this.getPerimeterPos(spawnAngle);

    e.x = pos.x;
    e.y = pos.y;
    e.radius = 14;
    if (this.isMaskArena()) {
      const zoom = Math.max(0.4, this.cameraZoom);
      this.getArenaEnemySpawnPoint(
        pos.x,
        pos.y,
        this.player.x,
        this.player.y,
        e.radius,
        e,
        this.camX,
        this.camY,
        (this.viewWidth * 0.5) / zoom + 24,
        (this.viewHeight * 0.5) / zoom + 24
      );
    }
    e.vx = 0;
    e.vy = 0;
    e.kind = EnemyKind.FLANKER_RAIDER;
    e.maxHp = Math.round(34 * scaling.flankerHp);
    e.hp = e.maxHp;
    e.speed = scaling.flankerSpeed;
    e.damage = 15;
    e.xpValue = 14;
    e.hitFlash = 0;
    e.orbHitTimer = 0;
    e.stunTimer = 0;
    e.wobblePhase = Math.random() * Math.PI * 2;
    e.rotorPhase = 0;
    e.facingAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    e.bossState = 0;
    e.eliteTimer = 1.4 + Math.random() * 0.9;
    e.elitePhase = 0;
    e.strafeSign = Math.random() < 0.5 ? -1 : 1;
    e.shieldFlash = 0;

    this.registerEnemySpawn(idx, e.x, e.y);
  }

  private registerEnemySpawn(idx: number, x: number, y: number): number {
    const uid = this.nextEnemyUid++;
    this.enemyUids[idx] = uid;
    this.enemyLastX[idx] = x;
    this.enemyLastY[idx] = y;
    this.enemyStuckTimer[idx] = 0;
    this.enemyUnstuckDir[idx] = (uid & 1) === 0 ? 1 : -1;
    this.enemyLosStamp[idx] = 0;
    return uid;
  }

  private spawnBossArchetype(
    bossId: BossId,
    tier: number,
    orbitAngle = Math.random() * Math.PI * 2,
    playSiren = true,
    isMajor = false,
    allowAboveCap = false
  ): boolean {
    if (this.enemies.activeCount >= this.enemies.items.length) return false;
    if (!allowAboveCap && this.getActiveBossCount() >= MAX_CONCURRENT_BOSSES) return false;

    const def = BOSS_DEFINITIONS[bossId];
    const idx = this.enemies.activeCount;
    const e = this.enemies.acquire();
    if (!e) return false;

    const mins = Math.floor(this.elapsedSec / 60);
    const endlessBoost = this.modeId === 'endless' ? 1 + mins * 0.16 : 1;
    const doc = TACTICAL_DOCTRINE_MAP[this.selectedDoctrineId];
    const tierHpMult = tier >= 2 ? 1.55 : 1.0;
    const majorHpMult = isMajor ? 1.22 : 1.0;
    const hpMult =
      (this.threatModifiers.double_swarm ? 0.85 : 1) *
      doc.enemyHpMult *
      tierHpMult *
      majorHpMult;
    const speedMult = (this.threatModifiers.hyper_speed ? 1.25 : 1) * doc.enemySpeedMult;

    if (def.isAerial) {
      const orbitR = 220;
      e.x = this.player.x + Math.cos(orbitAngle) * orbitR;
      e.y = this.player.y + Math.sin(orbitAngle) * orbitR;
    } else {
      const pos = this.getPerimeterPos(orbitAngle);
      e.x = pos.x;
      e.y = pos.y;
      if (this.isMaskArena()) {
        const zoom = Math.max(0.4, this.cameraZoom);
        this.getArenaEnemySpawnPoint(
          pos.x,
          pos.y,
          this.player.x,
          this.player.y,
          def.radius,
          e,
          this.camX,
          this.camY,
          (this.viewWidth * 0.5) / zoom + 40,
          (this.viewHeight * 0.5) / zoom + 40
        );
      } else if (this.theme.zoneMechanic === 'urban_blocks') {
        resolveUrbanBlockCollision(e, def.radius);
      }
    }

    e.vx = 0;
    e.vy = 0;
    e.kind = EnemyKind.BOSS_JET;
    e.bossType = def.typeIndex;
    e.bossPhase = 1;
    e.bossTelegraphRadius = 0;
    e.bossMaxTimer = 0;
    e.radius = def.radius;
    e.maxHp = Math.round(def.baseHp * endlessBoost * hpMult);
    e.hp = e.maxHp;
    e.speed = Math.round(def.baseSpeed * speedMult);
    e.damage = def.contactDamage;
    e.xpValue = def.xpValue;
    e.hitFlash = 0;
    e.orbHitTimer = 0;
    e.stunTimer = 0;
    e.wobblePhase = 0;
    e.rotorPhase = 0;
    e.facingAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    e.bossState = 0;
    e.bossTimer = def.isAerial ? 3.4 : 2.6;
    e.bossOrbitAngle = orbitAngle;
    e.laneX1 = 0;
    e.laneY1 = 0;
    e.laneX2 = 0;
    e.laneY2 = 0;
    e.bombTimer = 0;
    e.eliteTimer = 0;
    e.elitePhase = 0;
    e.strafeSign = 1;
    e.shieldFlash = 0;

    const uid = this.registerEnemySpawn(idx, e.x, e.y);
    if (isMajor) {
      this.majorBossUids.add(uid);
    }
    this.spawnRing(e.x, e.y, isMajor ? '#F43F5E' : def.accentColor, isMajor ? 104 : 84);
    if (playSiren) {
      soundEngine.playBossSiren();
    }
    return true;
  }

  private releaseEnemyAt(index: number): void {
    const removedUid = this.enemyUids[index];
    if (this.majorBossUids.size > 0) {
      this.majorBossUids.delete(removedUid);
    }
    const last = this.enemies.activeCount - 1;
    if (index !== last) {
      this.enemyUids[index] = this.enemyUids[last];
      this.enemyLastX[index] = this.enemyLastX[last];
      this.enemyLastY[index] = this.enemyLastY[last];
      this.enemyStuckTimer[index] = this.enemyStuckTimer[last];
      this.enemyUnstuckDir[index] = this.enemyUnstuckDir[last];
      this.enemyLosCache[index] = this.enemyLosCache[last];
      this.enemyLosStamp[index] = this.enemyLosStamp[last];
    }
    this.enemies.release(index);
  }

  private hasCachedPlayerLos(idx: number, targetX: number, targetY: number): boolean {
    if (this.enemyLosStamp[idx] === this.losCacheFrameId) {
      return this.enemyLosCache[idx] === 1;
    }
    const clear = this.hasArenaLineOfSight(this.player.x, this.player.y, targetX, targetY);
    this.enemyLosStamp[idx] = this.losCacheFrameId;
    this.enemyLosCache[idx] = clear ? 1 : 0;
    return clear;
  }

  private isAerialProjectile(kind: MissileKind): boolean {
    // High-arc aerial shells and hovering ally drone projectiles bypass ground cliffs
    return (
      kind === MissileKind.MORTAR ||
      kind === MissileKind.SPRING_MORTAR ||
      kind === MissileKind.DRONE_DART
    );
  }

  private findNearestEnemyIndex(
    x: number,
    y: number,
    maxRange: number,
    requireLos = false
  ): number {
    let bestIdx = -1;
    let bestDistSq = maxRange * maxRange;
    const count = this.enemies.activeCount;
    const items = this.enemies.items;
    const checkMaskLos = requireLos && this.isMaskArena();
    const fromPlayer = x === this.player.x && y === this.player.y;

    for (let i = 0; i < count; i++) {
      const e = items[i];
      const dx = e.x - x;
      const dy = e.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        const isAerialBoss =
          e.kind === EnemyKind.BOSS_JET && isBossTypeAerial(e.bossType);
        if (checkMaskLos && !isAerialBoss) {
          const losOk = fromPlayer
            ? this.hasCachedPlayerLos(i, e.x, e.y)
            : this.hasArenaLineOfSight(x, y, e.x, e.y);
          if (!losOk) continue;
        }
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  private findNearestCrateIndex(
    x: number,
    y: number,
    maxRange: number,
    requireLos = false
  ): number {
    let bestIdx = -1;
    let bestDistSq = maxRange * maxRange;
    const count = this.crates.activeCount;
    const items = this.crates.items;
    const checkMaskLos = requireLos && this.isMaskArena();

    for (let i = 0; i < count; i++) {
      const c = items[i];
      const dx = c.x - x;
      const dy = c.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        if (checkMaskLos && !this.hasArenaLineOfSight(x, y, c.x, c.y)) {
          continue;
        }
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
    if (this.isMaskArena()) {
      const zoom = Math.max(0.4, this.cameraZoom);
      this.getArenaEnemySpawnPoint(
        pos.x,
        pos.y,
        this.player.x,
        this.player.y,
        c.radius + 4,
        c,
        this.camX,
        this.camY,
        (this.viewWidth * 0.5) / zoom,
        (this.viewHeight * 0.5) / zoom
      );
      this.snapPointToWalkable(c, c.radius + 4);
    } else if (this.theme.zoneMechanic === 'urban_blocks') {
      resolveUrbanBlockCollision(c, c.radius + 4);
    }
  }

  private updateFieldPickups(dt: number): void {
    this.fieldPickupTimer -= dt;
    if (this.fieldPickupTimer > 0) return;

    if (this.lowFpsMode) {
      this.fieldPickupTimer = 42 + Math.random() * 10;
      if (this.pickups.activeCount >= 4) return;
    } else {
      this.fieldPickupTimer = 22 + Math.random() * 7;
      if (this.pickups.activeCount >= 8) return;
    }

    this.spawnFieldPickup();
  }

  private spawnFieldPickup(): void {
    const pk = this.pickups.acquire();
    if (!pk) return;

    const angle = Math.random() * Math.PI * 2;
    const dist = 230 + Math.random() * 150;
    pk.x = this.player.x + Math.cos(angle) * dist;
    pk.y = this.player.y + Math.sin(angle) * dist;
    pk.radius = 13.5;
    pk.bobPhase = Math.random() * Math.PI * 2;

    const roll = Math.random();
    if (roll < 0.28) {
      pk.kind = PickupKind.MEDKIT;
    } else if (roll < 0.52) {
      pk.kind = PickupKind.SUPER_MAGNET;
    } else if (roll < 0.78) {
      pk.kind = PickupKind.OVERCLOCK_SURGE;
    } else {
      pk.kind = PickupKind.BONUS_MEDAL;
    }

    this.snapPointToWalkable(pk, pk.radius + 4);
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
    this.relayPosScratch.x = ev.targetX;
    this.relayPosScratch.y = ev.targetY;
    this.snapPointToWalkable(this.relayPosScratch, 44);
    ev.targetX = this.relayPosScratch.x;
    ev.targetY = this.relayPosScratch.y;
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
    ev.convoyAngle = dir;
    ev.convoyX = ev.convoyStartX;
    ev.convoyY = ev.convoyStartY;
    ev.targetX = ev.convoyX;
    ev.targetY = ev.convoyY;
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
    this.relayPosScratch.x = ev.targetX;
    this.relayPosScratch.y = ev.targetY;
    this.snapPointToWalkable(this.relayPosScratch, 28);
    ev.targetX = this.relayPosScratch.x;
    ev.targetY = this.relayPosScratch.y;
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
      this.snapPointToWalkable(ac, 24);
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
      // Re-validate capture circle center so players can always enter it without being blocked by cliffs
      if (this.isMaskArena() && !this.isArenaPointWalkable(ev.targetX, ev.targetY, 28)) {
        this.relayPosScratch.x = ev.targetX;
        this.relayPosScratch.y = ev.targetY;
        this.snapPointToWalkable(this.relayPosScratch, 44);
        ev.targetX = this.relayPosScratch.x;
        ev.targetY = this.relayPosScratch.y;
      }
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
          this.snapPointToWalkable(pk, pk.radius + 4);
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
      e.eliteTimer = 0;
      e.elitePhase = 0;
      const variantRoll = Math.random();
      e.strafeSign = variantRoll < 0.65 ? 1 : variantRoll < 0.87 ? 2 : 3;
      e.shieldFlash = 0;

      this.registerEnemySpawn(idx, e.x, e.y);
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

      // Snap convoy loot to nearest walkable cell in case the truck detonates over a cliff/obstacle
      this.relayPosScratch.x = cx;
      this.relayPosScratch.y = cy;
      this.snapPointToWalkable(this.relayPosScratch, 22);
      const dropX = this.relayPosScratch.x;
      const dropY = this.relayPosScratch.y;

      // Cluster of 8 high-value XP gems
      for (let k = 0; k < 8; k++) {
        const g = this.gems.acquire();
        if (!g) break;
        const a = (k / 8) * Math.PI * 2;
        g.x = dropX + Math.cos(a) * 18;
        g.y = dropY + Math.sin(a) * 18;
        g.vx = Math.cos(a) * 85;
        g.vy = Math.sin(a) * 85;
        g.value = 18;
        g.tier = 2;
        g.radius = 8.5;
        g.magnetized = false;
        g.bobPhase = Math.random() * Math.PI * 2;
        if (this.isMaskArena() && !this.isArenaPointWalkable(g.x, g.y, g.radius + 2)) {
          this.resolveArenaCliffCollision(g, g.radius + 2);
        }
      }

      // Guaranteed Medkit pickup
      const pk = this.pickups.acquire();
      if (pk) {
        pk.x = dropX;
        pk.y = dropY;
        pk.radius = 14;
        pk.kind = PickupKind.MEDKIT;
        pk.bobPhase = 0;
        this.snapPointToWalkable(pk, pk.radius + 4);
      }

      this.clearMapEvent();
    }
  }

  private clearMissileHits(mIdx: number): void {
    const base = mIdx * 6;
    this.missileHits[base] = 0;
    this.missileHits[base + 1] = 0;
    this.missileHits[base + 2] = 0;
    this.missileHits[base + 3] = 0;
    this.missileHits[base + 4] = 0;
    this.missileHits[base + 5] = 0;
  }

  private hasMissileHit(mIdx: number, eUid: number): boolean {
    const base = mIdx * 6;
    return (
      this.missileHits[base] === eUid ||
      this.missileHits[base + 1] === eUid ||
      this.missileHits[base + 2] === eUid ||
      this.missileHits[base + 3] === eUid ||
      this.missileHits[base + 4] === eUid ||
      this.missileHits[base + 5] === eUid
    );
  }

  private recordMissileHit(mIdx: number, eUid: number): void {
    const base = mIdx * 6;
    for (let s = 0; s < 6; s++) {
      if (this.missileHits[base + s] === 0) {
        this.missileHits[base + s] = eUid;
        return;
      }
    }
    this.missileHits[base] = eUid;
  }

  private rollCritDamage(baseDamage: number): number {
    if (this.player.critChance > 0 && Math.random() < this.player.critChance) {
      this.lastCritHit = true;
      return Math.round(baseDamage * 1.75);
    }
    this.lastCritHit = false;
    return baseDamage;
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
      m.pierce = Math.ceil(p.bonusPierce * 0.5);
      m.bouncesLeft = 0;
      m.canSplit = false;
      m.trailTimer = 0;
      m.smokeTimer = 0.02;

      this.clearMissileHits(mIdx);
    }

    p.muzzleFlashTimer = Math.max(p.muzzleFlashTimer, 0.085);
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
      const dist = (evolved ? 70 + Math.random() * 195 : 85 + Math.random() * 155) * p.rangeMultiplier;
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
      m.bouncesLeft = 0;
      m.canSplit = false;
      m.trailTimer = 0;
      m.smokeTimer = 0;

      this.clearMissileHits(mIdx);
    }

    p.muzzleFlashTimer = Math.max(p.muzzleFlashTimer, 0.085);
    soundEngine.playShoot();
  }

  private fireSpringMortarVolley(
    count: number,
    splashRadius: number,
    damage: number,
    clusterCount: number,
    evolved: boolean
  ): void {
    const p = this.player;
    for (let i = 0; i < count; i++) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const angle = Math.random() * Math.PI * 2;
      const dist = (evolved ? 80 + Math.random() * 190 : 75 + Math.random() * 165) * p.rangeMultiplier;
      const tx = p.x + Math.cos(angle) * dist;
      const ty = p.y + Math.sin(angle) * dist;
      const speed = (evolved ? 380 : 320) * p.projectileSpeedMultiplier;
      const flightTime = Math.max(0.38, Math.min(0.82, dist / speed));

      m.kind = MissileKind.SPRING_MORTAR;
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
      m.radius = evolved ? 9 : 8;
      m.damage = damage;
      m.maxLife = flightTime;
      m.life = flightTime;
      m.splashRadius = splashRadius;
      m.arcProgress = 0;
      m.pierce = clusterCount;
      m.bouncesLeft = 0;
      m.canSplit = clusterCount > 0;
      m.trailTimer = 0;
      m.smokeTimer = 0;
      this.clearMissileHits(mIdx);
    }
    p.muzzleFlashTimer = Math.max(p.muzzleFlashTimer, 0.085);
    soundEngine.playShoot();
  }

  private deployToyMines(
    count: number,
    splashRadius: number,
    damage: number,
    life: number,
    triggerRadius: number,
    evolved: boolean
  ): void {
    const p = this.player;
    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const angle = baseAngle + (i * Math.PI * 2) / Math.max(1, count);
      const dist = (evolved ? 64 : 36) + Math.random() * 24;
      let mx = p.x + Math.cos(angle) * dist;
      let my = p.y + Math.sin(angle) * dist;
      if (this.isMaskArena()) {
        const safe = this.findNearestWalkableArenaPoint(mx, my, 14);
        mx = safe.x;
        my = safe.y;
      }

      m.kind = MissileKind.TOY_MINE;
      m.isEvolved = evolved;
      m.leavesFireZone = evolved;
      m.startX = mx;
      m.startY = my;
      m.x = mx;
      m.y = my;
      m.prevX = mx;
      m.prevY = my;
      m.targetX = mx;
      m.targetY = my;
      m.vx = 0;
      m.vy = 0;
      m.radius = triggerRadius;
      m.damage = damage;
      m.maxLife = life;
      m.life = life;
      m.splashRadius = splashRadius;
      m.arcProgress = 0;
      m.pierce = 0;
      m.bouncesLeft = 0;
      m.canSplit = false;
      m.trailTimer = 0.35; // arming delay
      m.smokeTimer = 0;
      this.clearMissileHits(mIdx);
    }
    soundEngine.playShoot();
  }

  private fireRicochetDiscVolley(
    baseAngle: number,
    count: number,
    damage: number,
    baseSpeed: number,
    bounces: number,
    evolved: boolean
  ): void {
    const p = this.player;
    const speed = baseSpeed * p.projectileSpeedMultiplier;
    const spread = 0.24;
    for (let i = 0; i < count; i++) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const offset = count > 1 ? (i - (count - 1) / 2) * spread : 0;
      const angle = baseAngle + offset;
      m.kind = MissileKind.RICOCHET_DISC;
      m.isEvolved = evolved;
      m.leavesFireZone = false;
      m.startX = p.x;
      m.startY = p.y;
      m.x = p.x + Math.cos(angle) * 18;
      m.y = p.y + Math.sin(angle) * 18;
      m.prevX = m.x;
      m.prevY = m.y;
      m.targetX = 0;
      m.targetY = 0;
      m.vx = Math.cos(angle) * speed;
      m.vy = Math.sin(angle) * speed;
      m.radius = evolved ? 11 : 9;
      m.damage = damage;
      m.maxLife = 2.0 * p.rangeMultiplier;
      m.life = m.maxLife;
      m.splashRadius = 0;
      m.arcProgress = 0;
      m.pierce = 0;
      m.bouncesLeft = bounces;
      m.canSplit = false;
      m.trailTimer = 0;
      m.smokeTimer = 0;
      this.clearMissileHits(mIdx);
    }
    p.muzzleFlashTimer = Math.max(p.muzzleFlashTimer, 0.08);
    soundEngine.playShoot();
  }

  private fireReconDroneDarts(
    droneCount: number,
    damage: number,
    baseSpeed: number,
    range: number,
    evolved: boolean
  ): void {
    const p = this.player;
    const orbitR = evolved ? 56 : 48;
    const speed = baseSpeed * p.projectileSpeedMultiplier;
    let fired = false;

    for (let d = 0; d < droneCount; d++) {
      const a = p.orbitAngle * 1.15 + (d * Math.PI * 2) / droneCount;
      const dx = p.x + Math.cos(a) * orbitR;
      const dy = p.y + Math.sin(a) * orbitR;
      // Drone exception: bypasses Desert LoS check and ground cliff blocking
      const targetIdx = this.findNearestEnemyIndex(dx, dy, range, false);
      const convoyTarget =
        targetIdx === -1 &&
        this.mapEvent.active &&
        this.mapEvent.type === 'supply_convoy' &&
        Math.hypot(this.mapEvent.convoyX - dx, this.mapEvent.convoyY - dy) <= range;
      const crateIdx =
        targetIdx === -1 && !convoyTarget
          ? this.findNearestCrateIndex(dx, dy, range, false)
          : -1;

      if (targetIdx === -1 && !convoyTarget && crateIdx === -1) continue;

      let tx = dx;
      let ty = dy;
      if (targetIdx !== -1) {
        tx = this.enemies.items[targetIdx].x;
        ty = this.enemies.items[targetIdx].y;
      } else if (convoyTarget) {
        tx = this.mapEvent.convoyX;
        ty = this.mapEvent.convoyY;
      } else {
        tx = this.crates.items[crateIdx].x;
        ty = this.crates.items[crateIdx].y;
      }

      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const angle = Math.atan2(ty - dy, tx - dx);
      m.kind = MissileKind.DRONE_DART;
      m.isEvolved = evolved;
      m.leavesFireZone = false;
      m.startX = dx;
      m.startY = dy;
      m.x = dx;
      m.y = dy;
      m.prevX = dx;
      m.prevY = dy;
      m.targetX = 0;
      m.targetY = 0;
      m.vx = Math.cos(angle) * speed;
      m.vy = Math.sin(angle) * speed;
      m.radius = evolved ? 6.5 : 5.5;
      m.damage = damage;
      m.maxLife = Math.max(0.5, (range * 1.15) / speed);
      m.life = m.maxLife;
      m.splashRadius = 0;
      m.arcProgress = 0;
      m.pierce = p.bonusPierce;
      m.bouncesLeft = 0;
      m.canSplit = false;
      m.trailTimer = 0;
      m.smokeTimer = 0;
      this.clearMissileHits(mIdx);
      fired = true;
    }

    if (fired) {
      soundEngine.playShoot();
    }
  }

  private fireConfettiFlakVolley(
    baseAngle: number,
    pellets: number,
    damage: number,
    baseSpeed: number,
    spreadRad: number,
    range: number,
    evolved: boolean
  ): void {
    const p = this.player;
    const speed = baseSpeed * p.projectileSpeedMultiplier;
    const maxLife = Math.max(0.32, range / speed);
    for (let i = 0; i < pellets; i++) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const frac = pellets > 1 ? i / (pellets - 1) - 0.5 : 0;
      const jitter = (Math.random() - 0.5) * 0.08;
      const angle = baseAngle + frac * spreadRad + jitter;
      const pSpeed = speed * (0.9 + Math.random() * 0.22);

      m.kind = MissileKind.FLAK_PELLET;
      m.isEvolved = evolved;
      m.leavesFireZone = false;
      m.startX = p.x;
      m.startY = p.y;
      m.x = p.x + Math.cos(angle) * 16;
      m.y = p.y + Math.sin(angle) * 16;
      m.prevX = m.x;
      m.prevY = m.y;
      m.targetX = 0;
      m.targetY = 0;
      m.vx = Math.cos(angle) * pSpeed;
      m.vy = Math.sin(angle) * pSpeed;
      m.radius = evolved ? 6.5 : 5.5;
      m.damage = damage;
      m.maxLife = maxLife;
      m.life = maxLife;
      m.splashRadius = 0;
      m.arcProgress = 0;
      m.pierce = p.bonusPierce;
      m.bouncesLeft = 0;
      m.canSplit = false;
      m.trailTimer = 0;
      m.smokeTimer = 0;
      this.clearMissileHits(mIdx);
    }
    p.muzzleFlashTimer = Math.max(p.muzzleFlashTimer, 0.09);
    soundEngine.playShoot();
  }

  private fireGaussVolley(
    baseAngle: number,
    count: number,
    damage: number,
    baseSpeed: number,
    baseBounces: number,
    basePierce: number,
    evolved: boolean
  ): void {
    const p = this.player;
    const spreadStep = evolved ? 0.09 : 0.14;
    const startAngle = baseAngle - ((count - 1) * spreadStep) * 0.5;
    const speed = baseSpeed * p.projectileSpeedMultiplier;

    for (let i = 0; i < count; i++) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const angle = startAngle + i * spreadStep;
      const muzzleX = p.x + Math.cos(angle) * (p.radius + 7);
      const muzzleY = p.y + Math.sin(angle) * (p.radius + 7);

      m.kind = evolved ? MissileKind.RAILGUN_LANCE : MissileKind.GAUSS_SLUG;
      m.isEvolved = evolved;
      m.leavesFireZone = false;
      m.x = muzzleX;
      m.y = muzzleY;
      m.prevX = muzzleX;
      m.prevY = muzzleY;
      m.vx = Math.cos(angle) * speed;
      m.vy = Math.sin(angle) * speed;
      m.radius = evolved ? 7.5 : 5.5;
      m.damage = damage;
      m.maxLife = evolved ? 0.95 : 1.25;
      m.life = m.maxLife;
      m.pierce = (evolved ? basePierce : 0) + p.bonusPierce;
      m.bouncesLeft = evolved ? 0 : baseBounces + p.bonusPierce;
      m.canSplit = evolved;
      m.trailTimer = 0.015;
      m.smokeTimer = 0;

      this.clearMissileHits(mIdx);
    }

    p.muzzleFlashTimer = Math.max(p.muzzleFlashTimer, 0.085);
    soundEngine.playGaussFire(evolved);
  }

  private spawnBeamSegment(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    kind: BeamKind,
    life: number,
    width: number,
    damage: number,
    color: string
  ): void {
    const b = this.beams.acquire();
    if (!b) return;
    b.x1 = x1;
    b.y1 = y1;
    b.x2 = x2;
    b.y2 = y2;
    b.kind = kind;
    b.maxLife = life;
    b.life = life;
    b.width = width;
    b.damage = damage;
    b.tickTimer = 0.12;
    b.color = color;
    b.seed = Math.random() * 1000;
  }

  private triggerIonChainLightning(
    chainCount: number,
    damage: number,
    maxRange: number,
    color = '#38BDF8'
  ): void {
    const p = this.player;
    const count = this.enemies.activeCount;
    if (count === 0) return;

    this.chainHitUids.fill(0);
    let srcX = p.x;
    let srcY = p.y;
    let chained = 0;
    const jumpRange = Math.max(155 * this.player.areaMultiplier, maxRange * 0.55);

    const checkMaskLos = this.isMaskArena();

    for (let step = 0; step < chainCount; step++) {
      const searchR = step === 0 ? maxRange : jumpRange;
      const searchSq = searchR * searchR;
      let bestIdx = -1;
      let bestDistSq = searchSq;

      for (let i = 0; i < this.enemies.activeCount; i++) {
        const e = this.enemies.items[i];
        const eUid = this.enemyUids[i];
        let alreadyHit = false;
        for (let k = 0; k < chained; k++) {
          if (this.chainHitUids[k] === eUid) {
            alreadyHit = true;
            break;
          }
        }
        if (alreadyHit) continue;

        const dx = e.x - srcX;
        const dy = e.y - srcY;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          const isAerialBoss =
            e.kind === EnemyKind.BOSS_JET && isBossTypeAerial(e.bossType);
          if (checkMaskLos && !isAerialBoss) {
            const losOk =
              step === 0
                ? this.hasCachedPlayerLos(i, e.x, e.y)
                : this.hasArenaLineOfSight(srcX, srcY, e.x, e.y);
            if (!losOk) continue;
          }
          bestDistSq = dSq;
          bestIdx = i;
        }
      }

      if (bestIdx === -1) break;

      const target = this.enemies.items[bestIdx];
      const targetUid = this.enemyUids[bestIdx];
      const tx = target.x;
      const ty = target.y;
      if (chained < this.chainHitUids.length) {
        this.chainHitUids[chained++] = targetUid;
      }

      this.spawnBeamSegment(srcX, srcY, tx, ty, BeamKind.LIGHTNING, 0.16, 3.2, 0, color);
      this.spawnHitSparks(tx, ty, '#7DD3FC', 4);

      if (target.kind !== EnemyKind.BOSS_JET) {
        const kdx = tx - srcX;
        const kdy = ty - srcY;
        const kd = Math.hypot(kdx, kdy) || 1;
        target.x += (kdx / kd) * 6;
        target.y += (kdy / kd) * 6;
      }

      const dmg = this.rollCritDamage(damage);
      this.damageEnemyAt(bestIdx, dmg, this.lastCritHit ? '#FACC15' : color);
      if (bestIdx < this.enemies.activeCount && this.enemies.items[bestIdx] === target) {
        target.stunTimer = Math.max(target.stunTimer, target.kind === EnemyKind.BOSS_JET ? 0.08 : 0.28);
      }

      srcX = tx;
      srcY = ty;
    }

    if (chained > 0) {
      soundEngine.playLightningArc();
    } else if (this.mapEvent.active && this.mapEvent.type === 'supply_convoy') {
      const dx = this.mapEvent.convoyX - p.x;
      const dy = this.mapEvent.convoyY - p.y;
      if (dx * dx + dy * dy <= maxRange * maxRange) {
        this.spawnBeamSegment(
          p.x,
          p.y,
          this.mapEvent.convoyX,
          this.mapEvent.convoyY,
          BeamKind.LIGHTNING,
          0.16,
          3.2,
          0,
          color
        );
        this.damageConvoy(this.rollCritDamage(damage));
        soundEngine.playLightningArc();
      }
    }
  }

  private deploySentryTurret(
    stats: ReturnType<typeof getTurretStats>,
    evolved: boolean
  ): void {
    const p = this.player;
    const maxRegular = stats.maxActive + p.turretMaxActiveBonus;

    // Recycle oldest regular turret if at max active regular cap (never evict Perimeter Bastion ult turrets)
    while (true) {
      let regularCount = 0;
      let oldestRegularIdx = -1;
      let minLife = Infinity;
      for (let i = 0; i < this.turrets.activeCount; i++) {
        const cur = this.turrets.items[i];
        if (cur.isUltimate) continue;
        regularCount++;
        if (cur.life < minLife) {
          minLife = cur.life;
          oldestRegularIdx = i;
        }
      }
      if (regularCount < maxRegular || oldestRegularIdx === -1) break;
      const old = this.turrets.items[oldestRegularIdx];
      this.spawnSmokePuff(old.x, old.y);
      this.turrets.release(oldestRegularIdx);
    }

    if (this.turrets.activeCount >= this.turrets.items.length) {
      let oldestIdx = 0;
      let minLife = this.turrets.items[0].life;
      for (let i = 1; i < this.turrets.activeCount; i++) {
        if (this.turrets.items[i].life < minLife) {
          minLife = this.turrets.items[i].life;
          oldestIdx = i;
        }
      }
      this.turrets.release(oldestIdx);
    }

    const t = this.turrets.acquire();
    if (!t) return;

    const dropAngle = p.aimAngle + (Math.random() - 0.5) * 1.4;
    const dropDist = 42 + Math.random() * 18;
    t.x = p.x + Math.cos(dropAngle) * dropDist;
    t.y = p.y + Math.sin(dropAngle) * dropDist;
    if (this.isMaskArena()) {
      this.resolveArenaCliffCollision(t, 16);
    } else if (this.theme.zoneMechanic === 'urban_blocks') {
      resolveUrbanBlockCollision(t, 16);
    }
    t.aimAngle = p.aimAngle;
    t.maxLife = stats.duration * p.turretDurationMultiplier;
    t.life = t.maxLife;
    t.fireTimer = 0.25 * p.turretFireRateMultiplier;
    t.burstLeft = 0;
    t.burstTimer = 0;
    t.rocketTimer = evolved ? 0.6 * p.turretFireRateMultiplier : 0;
    t.shieldTimer = evolved ? 1.1 * p.turretFireRateMultiplier : 0;
    t.muzzleFlashTimer = 0;
    t.recoil = 0;
    t.range = stats.range * p.rangeMultiplier;
    t.damage = Math.round(stats.damage * p.damageMultiplier);
    t.isEvolved = evolved;
    t.isUltimate = false;
    t.deployAnim = 0;

    p.muzzleFlashTimer = Math.max(p.muzzleFlashTimer, 0.085);
    this.spawnRing(t.x, t.y, evolved ? '#FACC15' : '#34D399', evolved ? 38 : 28);
    soundEngine.playTurretDeploy(evolved);
  }

  private updateTurrets(dt: number): void {
    const p = this.player;
    const rank = Math.max(1, p.ranks.sentry_turret);

    for (let i = this.turrets.activeCount - 1; i >= 0; i--) {
      const t = this.turrets.items[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.spawnHitSparks(t.x, t.y, t.isEvolved ? '#FACC15' : '#34D399', 6);
        this.spawnSmokePuff(t.x, t.y);
        this.turrets.release(i);
        continue;
      }

      if (t.deployAnim < 1) {
        t.deployAnim = Math.min(1, t.deployAnim + dt * 5.5);
      }
      if (t.muzzleFlashTimer > 0) t.muzzleFlashTimer = Math.max(0, t.muzzleFlashTimer - dt);
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 16);

      const stats = getTurretStats(rank, t.isEvolved);
      t.range = stats.range * p.rangeMultiplier;
      t.damage = Math.round(stats.damage * p.damageMultiplier);

      // Find nearest visible target from the turret's own vantage point
      const maskLos = this.isMaskArena();
      const enemyIdx = this.findNearestEnemyIndex(t.x, t.y, t.range, maskLos);
      const convoyInRange =
        enemyIdx === -1 &&
        this.mapEvent.active &&
        this.mapEvent.type === 'supply_convoy' &&
        Math.hypot(this.mapEvent.convoyX - t.x, this.mapEvent.convoyY - t.y) <= t.range &&
        (!maskLos ||
          this.hasArenaLineOfSight(t.x, t.y, this.mapEvent.convoyX, this.mapEvent.convoyY));
      const crateIdx =
        enemyIdx === -1 && !convoyInRange
          ? this.findNearestCrateIndex(t.x, t.y, t.range, maskLos)
          : -1;

      const hasTarget = enemyIdx !== -1 || convoyInRange || crateIdx !== -1;
      if (hasTarget) {
        let tx = t.x;
        let ty = t.y;
        if (enemyIdx !== -1) {
          tx = this.enemies.items[enemyIdx].x;
          ty = this.enemies.items[enemyIdx].y;
        } else if (convoyInRange) {
          tx = this.mapEvent.convoyX;
          ty = this.mapEvent.convoyY;
        } else {
          tx = this.crates.items[crateIdx].x;
          ty = this.crates.items[crateIdx].y;
        }

        const desired = Math.atan2(ty - t.y, tx - t.x);
        let diff = desired - t.aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = 11 * dt;
        t.aimAngle += diff > maxTurn ? maxTurn : diff < -maxTurn ? -maxTurn : diff;
      } else {
        t.aimAngle += 0.65 * dt;
      }

      // Rapid burst gun fire
      if (t.burstLeft > 0) {
        t.burstTimer -= dt;
        if (t.burstTimer <= 0) {
          t.burstLeft--;
          t.burstTimer = 0.085 * p.turretFireRateMultiplier;
          this.fireTurretRound(t);
        }
      } else {
        t.fireTimer -= dt;
        if (t.fireTimer <= 0 && hasTarget) {
          if (t.isEvolved) {
            this.fireTurretTwinShot(t);
          } else {
            this.fireTurretRound(t);
            t.burstLeft = Math.max(0, stats.burstCount - 1);
            t.burstTimer = 0.085 * p.turretFireRateMultiplier;
          }
          t.fireTimer = stats.fireInterval * p.cooldownMultiplier * p.turretFireRateMultiplier;
        }
      }

      // Autonomous Bastion micro-rocket salvo & local knockback shield pulse
      if (t.isEvolved) {
        t.rocketTimer -= dt;
        if (t.rocketTimer <= 0 && hasTarget) {
          this.fireTurretRocketSalvo(t);
          t.rocketTimer = stats.rocketInterval * p.cooldownMultiplier * p.turretFireRateMultiplier;
        }

        t.shieldTimer -= dt;
        if (t.shieldTimer <= 0) {
          const shieldR = Math.round(96 * p.areaMultiplier);
          this.triggerTurretShieldPulse(t, shieldR, Math.round(24 * p.damageMultiplier));
          t.shieldTimer = stats.shieldInterval * p.cooldownMultiplier * p.turretFireRateMultiplier;
        }
      }
    }
  }

  private fireTurretRound(t: SentryTurret): void {
    const p = this.player;
    const mIdx = this.missiles.activeCount;
    const m = this.missiles.acquire();
    if (!m) return;

    const jitter = (Math.random() - 0.5) * 0.06;
    const angle = t.aimAngle + jitter;
    const speed = 590 * p.projectileSpeedMultiplier;
    const mx = t.x + Math.cos(angle) * 18;
    const my = t.y + Math.sin(angle) * 18;

    m.kind = MissileKind.TURRET_BULLET;
    m.isEvolved = t.isEvolved;
    m.leavesFireZone = false;
    m.x = mx;
    m.y = my;
    m.prevX = mx;
    m.prevY = my;
    m.vx = Math.cos(angle) * speed;
    m.vy = Math.sin(angle) * speed;
    m.radius = 4.5;
    m.damage = t.damage;
    m.maxLife = 0.85;
    m.life = m.maxLife;
    m.pierce = p.bonusPierce;
    m.bouncesLeft = 0;
    m.canSplit = false;
    m.trailTimer = 0;
    m.smokeTimer = 0;
    this.clearMissileHits(mIdx);

    t.muzzleFlashTimer = 0.05;
    t.recoil = 3.5;
    soundEngine.playTurretShot(t.isEvolved);
  }

  private fireTurretTwinShot(t: SentryTurret): void {
    const p = this.player;
    const perpX = -Math.sin(t.aimAngle);
    const perpY = Math.cos(t.aimAngle);
    const speed = 640 * p.projectileSpeedMultiplier;

    for (let barrel = -1; barrel <= 1; barrel += 2) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const angle = t.aimAngle + (Math.random() - 0.5) * 0.05;
      const mx = t.x + Math.cos(angle) * 20 + perpX * barrel * 5.5;
      const my = t.y + Math.sin(angle) * 20 + perpY * barrel * 5.5;

      m.kind = MissileKind.TURRET_BULLET;
      m.isEvolved = true;
      m.leavesFireZone = false;
      m.x = mx;
      m.y = my;
      m.prevX = mx;
      m.prevY = my;
      m.vx = Math.cos(angle) * speed;
      m.vy = Math.sin(angle) * speed;
      m.radius = 5;
      m.damage = t.damage;
      m.maxLife = 0.9;
      m.life = m.maxLife;
      m.pierce = 1 + p.bonusPierce;
      m.bouncesLeft = 0;
      m.canSplit = false;
      m.trailTimer = 0;
      m.smokeTimer = 0;
      this.clearMissileHits(mIdx);
    }

    t.muzzleFlashTimer = 0.055;
    t.recoil = 4;
    soundEngine.playTurretShot(true);
  }

  private fireTurretRocketSalvo(t: SentryTurret): void {
    const p = this.player;
    const speed = 480 * p.projectileSpeedMultiplier;
    for (let side = -1; side <= 1; side += 2) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;
      const angle = t.aimAngle + side * 0.22;
      const mx = t.x + Math.cos(angle) * 14;
      const my = t.y + Math.sin(angle) * 14;

      m.kind = MissileKind.TURRET_ROCKET;
      m.isEvolved = true;
      m.leavesFireZone = false;
      m.x = mx;
      m.y = my;
      m.prevX = mx;
      m.prevY = my;
      m.vx = Math.cos(angle) * speed;
      m.vy = Math.sin(angle) * speed;
      m.radius = 5.5;
      m.damage = Math.round(28 * p.damageMultiplier);
      m.maxLife = 1.45;
      m.life = m.maxLife;
      m.pierce = 0;
      m.bouncesLeft = 0;
      m.canSplit = false;
      m.trailTimer = 0;
      m.smokeTimer = 0.02;
      this.clearMissileHits(mIdx);
    }
    soundEngine.playShoot();
  }

  private triggerTurretShieldPulse(t: SentryTurret, radius: number, damage: number): void {
    let hitAny = false;
    for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
      const e = this.enemies.items[j];
      const dx = e.x - t.x;
      const dy = e.y - t.y;
      const hitR = radius + e.radius;
      if (dx * dx + dy * dy <= hitR * hitR) {
        hitAny = true;
        if (e.kind !== EnemyKind.BOSS_JET) {
          const d = Math.hypot(dx, dy) || 1;
          e.x += (dx / d) * 34;
          e.y += (dy / d) * 34;
        }
        const dmg = this.rollCritDamage(damage);
        this.damageEnemyAt(j, dmg, this.lastCritHit ? '#FACC15' : '#38BDF8');
      }
    }
    if (hitAny) {
      this.spawnRing(t.x, t.y, '#38BDF8', radius);
      soundEngine.playOrbZap();
    }
  }

  private updateBeams(dt: number): void {
    for (let i = this.beams.activeCount - 1; i >= 0; i--) {
      const b = this.beams.items[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.beams.release(i);
        continue;
      }

      if (b.kind === BeamKind.ELECTRIC_TRAIL && b.damage > 0) {
        b.tickTimer -= dt;
        if (b.tickTimer <= 0) {
          b.tickTimer = 0.2;
          const segDx = b.x2 - b.x1;
          const segDy = b.y2 - b.y1;
          const segLenSq = segDx * segDx + segDy * segDy || 1;
          const halfW = b.width * 0.75;

          for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
            const e = this.enemies.items[j];
            let proj = ((e.x - b.x1) * segDx + (e.y - b.y1) * segDy) / segLenSq;
            if (proj < 0) proj = 0;
            else if (proj > 1) proj = 1;
            const cx = b.x1 + segDx * proj;
            const cy = b.y1 + segDy * proj;
            const dx = e.x - cx;
            const dy = e.y - cy;
            const hitR = halfW + e.radius;
            if (dx * dx + dy * dy <= hitR * hitR) {
              const dmg = this.rollCritDamage(b.damage);
              this.damageEnemyAt(j, dmg, this.lastCritHit ? '#FACC15' : '#38BDF8');
            }
          }
        }
      }
    }
  }

  private spawnRailSplitShards(
    ix: number,
    iy: number,
    baseVx: number,
    baseVy: number,
    damage: number,
    excludeUid: number
  ): void {
    const baseAngle = Math.atan2(baseVy, baseVx);
    const speed = Math.hypot(baseVx, baseVy) * 0.92;
    const shardDmg = Math.max(12, Math.round(damage * 0.55));

    for (let side = -1; side <= 1; side += 2) {
      const mIdx = this.missiles.activeCount;
      const shard = this.missiles.acquire();
      if (!shard) break;

      const angle = baseAngle + side * 0.48;
      shard.kind = MissileKind.RAILGUN_LANCE;
      shard.isEvolved = true;
      shard.leavesFireZone = false;
      shard.x = ix;
      shard.y = iy;
      shard.prevX = ix;
      shard.prevY = iy;
      shard.vx = Math.cos(angle) * speed;
      shard.vy = Math.sin(angle) * speed;
      shard.radius = 5.5;
      shard.damage = shardDmg;
      shard.maxLife = 0.45;
      shard.life = shard.maxLife;
      shard.pierce = 2;
      shard.bouncesLeft = 0;
      shard.canSplit = false;
      shard.trailTimer = 0.02;
      shard.smokeTimer = 0;
      this.clearMissileHits(mIdx);
      if (excludeUid !== 0) {
        this.recordMissileHit(mIdx, excludeUid);
      }
    }
  }

  private findNearestUnhitEnemyIndex(
    x: number,
    y: number,
    maxRange: number,
    mIdx: number,
    requireLos = false
  ): number {
    let bestIdx = -1;
    let bestDistSq = maxRange * maxRange;
    const count = this.enemies.activeCount;
    const items = this.enemies.items;
    const checkLos = requireLos && this.isMaskArena();
    const fromPlayer = x === this.player.x && y === this.player.y;

    for (let i = 0; i < count; i++) {
      const eUid = this.enemyUids[i];
      if (this.hasMissileHit(mIdx, eUid)) continue;
      const e = items[i];
      const dx = e.x - x;
      const dy = e.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        if (checkLos) {
          const isAerialBoss =
            e.kind === EnemyKind.BOSS_JET && isBossTypeAerial(e.bossType);
          if (!isAerialBoss) {
            const losOk = fromPlayer
              ? this.hasCachedPlayerLos(i, e.x, e.y)
              : this.hasArenaLineOfSight(x, y, e.x, e.y);
            if (!losOk) continue;
          }
        }
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  private triggerEmpPulse(radius: number, damage: number, stunDuration: number): void {
    const p = this.player;
    this.spawnEmpRing(p.x, p.y, radius);
    this.shakeTimer = Math.max(this.shakeTimer, 0.11);
    this.shakeIntensity = Math.max(this.shakeIntensity, 2.4);
    soundEngine.playEmpPulse();

    for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
      const e = this.enemies.items[j];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const hitR = radius + e.radius;
      const dSq = dx * dx + dy * dy;
      if (dSq <= hitR * hitR) {
        if (e.kind !== EnemyKind.BOSS_JET) {
          const d = Math.sqrt(dSq) || 1;
          e.x += (dx / d) * 16;
          e.y += (dy / d) * 16;
        }
        const dmg = this.rollCritDamage(damage);
        this.damageEnemyAt(j, dmg, this.lastCritHit ? '#FACC15' : '#38BDF8');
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
          const dmg = this.rollCritDamage(damage);
          this.damageEnemyAt(j, dmg, this.lastCritHit ? '#FACC15' : sparkColor);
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
        const roll = Math.random();
        pk.x = cx;
        pk.y = cy;
        pk.radius = 14;
        pk.kind =
          roll < 0.28
            ? PickupKind.MEDKIT
            : roll < 0.54
              ? PickupKind.SUPER_MAGNET
              : roll < 0.74
                ? PickupKind.OVERCLOCK_SURGE
                : roll < 0.9
                  ? PickupKind.BONUS_MEDAL
                  : PickupKind.TACTICAL_NUKE;
        pk.bobPhase = 0;
        this.snapPointToWalkable(pk, pk.radius + 4);
      }

      this.crates.release(index);
    }
  }

  private damageEnemyAt(index: number, amount: number, numberColor: string): void {
    const e = this.enemies.items[index];
    let finalAmount = amount;
    let finalColor = numberColor;
    if (e.kind === EnemyKind.BOSS_JET) {
      if (e.bossType === 0 && e.bossState === 3) {
        // Col. Wind-Up Titan overheat punish window
        finalAmount = Math.round(amount * 1.35);
        finalColor = '#FACC15';
      } else if ((e.bossType === 1 || e.bossType === 4) && e.bossState === 3 && e.stunTimer > 0) {
        // Baron Brickwall / Commander cliff-stun punish window
        finalAmount = Math.round(amount * 1.25);
        finalColor = '#38BDF8';
      }
    }
    e.hp -= finalAmount;
    e.hitFlash = 0.08;
    this.spawnDamageNumber(e.x, e.y - e.radius - 6, finalAmount, finalColor);
    soundEngine.playEnemyHit();

    if (e.hp <= 0) {
      this.defeatEnemy(index);
    }
  }

  private releaseMissileAt(index: number): void {
    const last = this.missiles.activeCount - 1;
    if (index !== last) {
      const dstBase = index * 6;
      const srcBase = last * 6;
      this.missileHits[dstBase] = this.missileHits[srcBase];
      this.missileHits[dstBase + 1] = this.missileHits[srcBase + 1];
      this.missileHits[dstBase + 2] = this.missileHits[srcBase + 2];
      this.missileHits[dstBase + 3] = this.missileHits[srcBase + 3];
      this.missileHits[dstBase + 4] = this.missileHits[srcBase + 4];
      this.missileHits[dstBase + 5] = this.missileHits[srcBase + 5];
    }
    this.missiles.release(index);
  }

  private updateMissiles(dt: number): void {
    const sandWindActive =
      this.theme.zoneMechanic === 'desert_gust' && this.zoneHazard.phase === 'active';
    const windDriftVx = sandWindActive
      ? this.zoneHazard.dirX * 30 * this.zoneHazard.strength
      : 0;
    const windDriftVy = sandWindActive
      ? this.zoneHazard.dirY * 30 * this.zoneHazard.strength
      : 0;

    for (let i = this.missiles.activeCount - 1; i >= 0; i--) {
      const m = this.missiles.items[i];
      m.prevX = m.x;
      m.prevY = m.y;

      if (m.kind === MissileKind.MORTAR || m.kind === MissileKind.SPRING_MORTAR) {
        m.life -= dt;
        if (sandWindActive) {
          m.targetX += windDriftVx * 0.45 * dt;
          m.targetY += windDriftVy * 0.45 * dt;
        }
        const progress = Math.min(1, 1 - m.life / m.maxLife);
        m.arcProgress = progress;
        const groundX = m.startX + (m.targetX - m.startX) * progress;
        const groundY = m.startY + (m.targetY - m.startY) * progress;
        const lift = Math.sin(progress * Math.PI) * (m.kind === MissileKind.SPRING_MORTAR ? 82 : 56);
        m.x = groundX;
        m.y = groundY - lift;

        if (m.life <= 0) {
          const hitX = m.targetX;
          const hitY = m.targetY;
          const splashR = m.splashRadius;
          const dmg = m.damage;
          const leavesFire = m.leavesFireZone;
          const shouldSplit = m.kind === MissileKind.SPRING_MORTAR && m.canSplit && m.pierce > 0;
          const splitCount = m.pierce;
          this.detonateMortar(hitX, hitY, splashR, dmg, leavesFire);
          this.releaseMissileAt(i);
          if (shouldSplit) {
            for (let c = 0; c < splitCount; c++) {
              const cmIdx = this.missiles.activeCount;
              const cm = this.missiles.acquire();
              if (!cm) break;
              const ca = (c * Math.PI * 2) / splitCount + Math.random() * 0.45;
              const cd = 52 + Math.random() * 34;
              cm.kind = MissileKind.SPRING_MORTAR;
              cm.isEvolved = true;
              cm.leavesFireZone = false;
              cm.startX = hitX;
              cm.startY = hitY;
              cm.x = hitX;
              cm.y = hitY;
              cm.prevX = hitX;
              cm.prevY = hitY;
              cm.targetX = hitX + Math.cos(ca) * cd;
              cm.targetY = hitY + Math.sin(ca) * cd;
              cm.vx = 0;
              cm.vy = 0;
              cm.radius = 6;
              cm.damage = Math.round(dmg * 0.6);
              cm.maxLife = 0.34;
              cm.life = 0.34;
              cm.splashRadius = Math.round(splashR * 0.65);
              cm.arcProgress = 0;
              cm.pierce = 0;
              cm.bouncesLeft = 0;
              cm.canSplit = false;
              cm.trailTimer = 0;
              cm.smokeTimer = 0;
              this.clearMissileHits(cmIdx);
            }
          }
        }
        continue;
      }

      if (m.kind === MissileKind.TOY_MINE) {
        m.life -= dt;
        if (m.trailTimer > 0) {
          m.trailTimer = Math.max(0, m.trailTimer - dt);
        }
        let triggered = m.life <= 0;
        if (!triggered && m.trailTimer <= 0) {
          const trigR = m.radius;
          for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
            const e = this.enemies.items[j];
            const dx = e.x - m.x;
            const dy = e.y - m.y;
            const r = trigR + e.radius;
            if (dx * dx + dy * dy <= r * r) {
              triggered = true;
              break;
            }
          }
        }
        if (triggered) {
          this.detonateMortar(m.x, m.y, m.splashRadius, m.damage, m.leavesFireZone);
          this.releaseMissileAt(i);
        }
        continue;
      }

      if (m.kind === MissileKind.HOMING || m.kind === MissileKind.TURRET_ROCKET) {
        const maskLos = this.isMaskArena();
        const homeRange = (m.kind === MissileKind.TURRET_ROCKET ? 340 : 280) * this.player.rangeMultiplier;
        const targetIdx = this.findNearestEnemyIndex(m.x, m.y, homeRange, maskLos);
        const convoyTarget =
          this.mapEvent.active &&
          this.mapEvent.type === 'supply_convoy' &&
          Math.hypot(this.mapEvent.convoyX - m.x, this.mapEvent.convoyY - m.y) <= homeRange &&
          (!maskLos ||
            this.hasArenaLineOfSight(m.x, m.y, this.mapEvent.convoyX, this.mapEvent.convoyY));
        const targetCrateIdx =
          targetIdx === -1 && !convoyTarget
            ? this.findNearestCrateIndex(m.x, m.y, homeRange, maskLos)
            : -1;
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

        m.smokeTimer -= dt;
        if (m.smokeTimer <= 0) {
          m.smokeTimer = this.lowFpsMode ? 0.09 : 0.045;
          this.spawnSmokePuff(m.x, m.y);
        }
      }

      if (sandWindActive) {
        const windScale =
          m.kind === MissileKind.GAUSS_SLUG || m.kind === MissileKind.RAILGUN_LANCE ? 0.4 : 1;
        m.x += (m.vx + windDriftVx * windScale) * dt;
        m.y += (m.vy + windDriftVy * windScale) * dt;
      } else {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
      }
      m.life -= dt;

      if (m.kind === MissileKind.RAILGUN_LANCE) {
        m.trailTimer -= dt;
        if (m.trailTimer <= 0) {
          m.trailTimer = m.canSplit
            ? this.lowFpsMode
              ? 0.045
              : 0.025
            : this.lowFpsMode
              ? 0.08
              : 0.045;
          const trailDmg = Math.round(14 * this.player.damageMultiplier);
          this.spawnBeamSegment(
            m.prevX,
            m.prevY,
            m.x,
            m.y,
            BeamKind.ELECTRIC_TRAIL,
            0.72,
            12 * this.player.areaMultiplier,
            trailDmg,
            '#22D3EE'
          );
        }
      }

      if (
        this.isMaskArena() &&
        !this.isAerialProjectile(m.kind) &&
        this.raycastArenaWall(m.prevX, m.prevY, m.x, m.y, this.wallHitScratch)
      ) {
        if (!this.lowFpsMode) {
          this.spawnHitSparks(
            this.wallHitScratch.x,
            this.wallHitScratch.y,
            m.kind === MissileKind.GAUSS_SLUG || m.kind === MissileKind.RAILGUN_LANCE
              ? '#38BDF8'
              : this.theme.id === 'arctic'
                ? '#BAE6FD'
                : this.theme.id === 'jungle'
                  ? '#BEF264'
                  : this.theme.id === 'naval'
                    ? '#CBD5E1'
                    : this.theme.id === 'urban'
                      ? '#FDE68A'
                      : this.theme.id === 'volcanic'
                        ? '#FB923C'
                        : '#E2C08D',
            2
          );
        }
        this.releaseMissileAt(i);
        continue;
      }

      if (m.life <= 0) {
        this.releaseMissileAt(i);
        continue;
      }

      let consumed = false;
      let rocketSplashDmg = 0;
      let rocketSplashX = 0;
      let rocketSplashY = 0;
      let rocketSplashSkipUid = 0;
      for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
        const e = this.enemies.items[j];
        const eUid = this.enemyUids[j];

        if (this.hasMissileHit(i, eUid)) {
          continue;
        }

        const dx = e.x - m.x;
        const dy = e.y - m.y;
        const hitR = e.radius + m.radius;
        if (dx * dx + dy * dy <= hitR * hitR) {
          this.recordMissileHit(i, eUid);

          let shieldedHit = false;
          if (e.kind === EnemyKind.SHIELD_BEARER) {
            const hitDot =
              (m.x - e.x) * Math.cos(e.facingAngle) + (m.y - e.y) * Math.sin(e.facingAngle);
            shieldedHit = hitDot > 0.15 * e.radius;
          }

          if (e.kind !== EnemyKind.BOSS_JET) {
            const mLen = Math.hypot(m.vx, m.vy) || 1;
            const baseKb =
              m.kind === MissileKind.RAILGUN_LANCE
                ? 9
                : m.kind === MissileKind.GAUSS_SLUG
                  ? 7
                  : 5;
            const kb = shieldedHit ? baseKb * 0.35 : baseKb;
            e.x += (m.vx / mLen) * kb;
            e.y += (m.vy / mLen) * kb;
          }

          const sparkColor = shieldedHit
            ? '#38BDF8'
            : m.kind === MissileKind.RAILGUN_LANCE
              ? '#7DD3FC'
              : m.kind === MissileKind.GAUSS_SLUG
                ? '#22D3EE'
                : m.kind === MissileKind.TURRET_BULLET
                  ? '#FEF08A'
                  : m.isEvolved
                    ? '#FACC15'
                    : this.theme.explosions.hitSpark;

          this.spawnHitSparks(
            m.x,
            m.y,
            sparkColor,
            shieldedHit || m.kind === MissileKind.RAILGUN_LANCE ? 5 : 3
          );
          if (shieldedHit) {
            e.shieldFlash = 0.15;
            soundEngine.playOrbZap();
          } else if (m.kind === MissileKind.HOMING || m.kind === MissileKind.TURRET_ROCKET) {
            soundEngine.playExplosion(false);
            if (m.kind === MissileKind.TURRET_ROCKET || m.isEvolved) {
              soundEngine.vibrateImpact(false);
            }
          } else if (m.kind === MissileKind.RAILGUN_LANCE) {
            soundEngine.vibrateImpact(false);
          }

          let dmg = this.rollCritDamage(m.damage);
          if (shieldedHit) {
            const shieldScale = m.kind === MissileKind.RAILGUN_LANCE ? 0.75 : 0.55;
            dmg = Math.max(1, Math.round(dmg * shieldScale));
          }
          const numColor = shieldedHit
            ? '#94A3B8'
            : this.lastCritHit
              ? '#FACC15'
              : m.kind === MissileKind.GAUSS_SLUG || m.kind === MissileKind.RAILGUN_LANCE
                ? '#7DD3FC'
                : m.isEvolved
                  ? '#FACC15'
                  : '#F8FAFC';
          this.damageEnemyAt(j, dmg, numColor);

          if (m.kind === MissileKind.TURRET_ROCKET) {
            rocketSplashDmg = Math.max(8, Math.round(dmg * 0.55));
            rocketSplashX = m.x;
            rocketSplashY = m.y;
            rocketSplashSkipUid = eUid;
          }

          if (m.kind === MissileKind.RAILGUN_LANCE && m.canSplit) {
            m.canSplit = false;
            this.spawnRing(m.x, m.y, '#38BDF8', 24);
            this.spawnRailSplitShards(m.x, m.y, m.vx, m.vy, m.damage, eUid);
          }

          if (
            (m.kind === MissileKind.GAUSS_SLUG || m.kind === MissileKind.RICOCHET_DISC) &&
            m.bouncesLeft > 0
          ) {
            m.bouncesLeft--;
            const bounceIdx = this.findNearestUnhitEnemyIndex(
              m.x,
              m.y,
              270 * this.player.rangeMultiplier * this.player.ricochetRangeMultiplier,
              i,
              this.theme.id === 'desert'
            );
            if (bounceIdx !== -1) {
              const target = this.enemies.items[bounceIdx];
              const speed = Math.hypot(m.vx, m.vy);
              const bAngle = Math.atan2(target.y - m.y, target.x - m.x);
              m.vx = Math.cos(bAngle) * speed;
              m.vy = Math.sin(bAngle) * speed;
              m.life = Math.max(m.life, 0.55);
              this.spawnRing(
                m.x,
                m.y,
                m.kind === MissileKind.RICOCHET_DISC
                  ? m.isEvolved
                    ? '#FACC15'
                    : '#38BDF8'
                  : '#22D3EE',
                16
              );
              soundEngine.playGaussBounce();
              break;
            } else if (this.player.ricochetRangeMultiplier > 1) {
              const speed = Math.hypot(m.vx, m.vy);
              const deflect = Math.atan2(m.vy, m.vx) + ((i & 1) === 0 ? 0.42 : -0.42);
              m.vx = Math.cos(deflect) * speed;
              m.vy = Math.sin(deflect) * speed;
              m.life = Math.max(m.life, 0.4);
              this.spawnRing(m.x, m.y, '#22D3EE', 14);
              soundEngine.playGaussBounce();
              break;
            }
          }

          if (m.pierce > 0) {
            m.pierce--;
          } else {
            consumed = true;
            break;
          }
        }
      }

      if (rocketSplashDmg > 0) {
        const splashR = 36 * this.player.areaMultiplier;
        this.spawnRing(rocketSplashX, rocketSplashY, '#F97316', splashR);
        for (let sj = this.enemies.activeCount - 1; sj >= 0; sj--) {
          if (this.enemyUids[sj] === rocketSplashSkipUid) continue;
          const se = this.enemies.items[sj];
          const sdx = se.x - rocketSplashX;
          const sdy = se.y - rocketSplashY;
          const sr = splashR + se.radius;
          if (sdx * sdx + sdy * sdy <= sr * sr) {
            this.damageEnemyAt(sj, rocketSplashDmg, '#FB923C');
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
            if (m.kind === MissileKind.HOMING || m.kind === MissileKind.TURRET_ROCKET) {
              soundEngine.playExplosion(false);
            }
            this.damageConvoy(this.rollCritDamage(m.damage));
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
            if (m.kind === MissileKind.HOMING || m.kind === MissileKind.TURRET_ROCKET) {
              soundEngine.playExplosion(false);
            }
            this.damageCrateAt(cIdx, this.rollCritDamage(m.damage));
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
    this.spawnHitSparks(bx, by, this.theme.explosions.mortarCore, this.lowFpsMode ? 5 : 10);
    this.shakeTimer = Math.max(this.shakeTimer, leavesFireZone ? 0.13 : 0.085);
    this.shakeIntensity = Math.max(this.shakeIntensity, leavesFireZone ? 3.2 : 1.9);
    soundEngine.playExplosion(false);
    soundEngine.vibrateImpact(leavesFireZone);

    if (leavesFireZone) {
      const fz = this.fireZones.acquire();
      if (fz) {
        fz.x = bx;
        fz.y = by;
        if (this.isMaskArena()) {
          this.snapPointToWalkable(fz, 16);
        }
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
          if (!this.lowFpsMode) {
            this.spawnHitSparks(p.x, p.y, '#4ADE80', 10);
          }
          soundEngine.playSupplyPickup(false);
        } else if (kind === PickupKind.SUPER_MAGNET) {
          for (let gIdx = 0; gIdx < this.gems.activeCount; gIdx++) {
            this.gems.items[gIdx].magnetized = true;
          }
          this.spawnRing(p.x, p.y, '#38BDF8', 85);
          if (!this.lowFpsMode) {
            this.spawnHitSparks(p.x, p.y, '#38BDF8', 12);
          }
          soundEngine.playSupplyPickup(false);
        } else if (kind === PickupKind.OVERCLOCK_SURGE) {
          p.overclockTimer = Math.max(p.overclockTimer, 8.0);
          this.shakeTimer = Math.max(this.shakeTimer, 0.1);
          this.shakeIntensity = Math.max(this.shakeIntensity, 2.2);
          this.spawnRing(p.x, p.y, '#22D3EE', 58);
          if (!this.lowFpsMode) {
            this.spawnHitSparks(p.x, p.y, '#FACC15', 10);
          }
          soundEngine.playOverclockPickup();
          this.emitHud(true);
        } else if (kind === PickupKind.BONUS_MEDAL) {
          p.bonusMedals += 5;
          this.spawnRing(p.x, p.y, '#FACC15', 52);
          if (!this.lowFpsMode) {
            this.spawnHitSparks(p.x, p.y, '#FDE047', 10);
          }
          soundEngine.playBonusMedalPickup();
          this.emitHud(true);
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
          this.offerLevelUpChoices('#FACC15', 70);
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
      const bossDef = getBossDefinitionByType(e.bossType);
      this.bossKills++;
      this.player.bonusMedals += bossDef.bonusMedals;
      if (this.onBossDefeated) {
        this.onBossDefeated(bossDef.id);
      }
      // Subtle screen shake + celebratory burst + 100ms vibration on Boss defeat
      this.shakeTimer = 0.38;
      this.shakeIntensity = 9;
      this.spawnHitSparks(ex, ey, bossDef.accentColor, 26);
      this.spawnRing(ex, ey, bossDef.accentColor, 105);
      soundEngine.playExplosion(true);
      soundEngine.vibrateBossDefeat();

      // Emergency Supply Drop Armory upgrade: grant bonus Reroll & Banish tokens on Boss defeat
      const emergencyBonus = this.armoryRanks.emergencySupply;
      if (emergencyBonus > 0) {
        this.rerollsRemaining += emergencyBonus;
        this.banishesRemaining += emergencyBonus;
        this.spawnRing(this.player.x, this.player.y, '#22D3EE', 56);
      }
      this.emitHud(true);

      // Snap boss loot strictly to walkable floor (bosses can traverse and die inside cliffs)
      this.relayPosScratch.x = ex;
      this.relayPosScratch.y = ey;
      this.snapPointToWalkable(this.relayPosScratch, 22);
      const dropX = this.relayPosScratch.x;
      const dropY = this.relayPosScratch.y;

      // Drop 6 high-value Gold/Emerald XP gems
      for (let k = 0; k < 6; k++) {
        const g = this.gems.acquire();
        if (!g) break;
        const a = (k / 6) * Math.PI * 2;
        g.x = dropX + Math.cos(a) * 18;
        g.y = dropY + Math.sin(a) * 18;
        g.vx = Math.cos(a) * 75;
        g.vy = Math.sin(a) * 75;
        g.value = 15;
        g.tier = 2;
        g.radius = 8.5;
        g.magnetized = false;
        g.bobPhase = Math.random() * Math.PI * 2;
        if (this.isMaskArena() && !this.isArenaPointWalkable(g.x, g.y, g.radius + 2)) {
          this.resolveArenaCliffCollision(g, g.radius + 2);
        }
      }

      // Boss Supply Drop chest/pod (can grant ready Weapon Evolutions!)
      const pk = this.pickups.acquire();
      if (pk) {
        pk.x = dropX;
        pk.y = dropY;
        pk.radius = 15;
        pk.kind = PickupKind.BOSS_DROP;
        pk.bobPhase = 0;
        this.snapPointToWalkable(pk, pk.radius + 4);
      }
    } else {
      const burstColor =
        kind === EnemyKind.SHIELD_BEARER
          ? '#38BDF8'
          : kind === EnemyKind.FLANKER_RAIDER
            ? '#FB7185'
            : kind === EnemyKind.JUGGERNAUT
              ? exPalette.juggernautSpark
              : kind === EnemyKind.DRONE
                ? exPalette.droneSpark
                : exPalette.trooperSpark;

      const sparkCount =
        kind === EnemyKind.SHIELD_BEARER || kind === EnemyKind.JUGGERNAUT
          ? 12
          : kind === EnemyKind.FLANKER_RAIDER
            ? 9
            : 7;
      this.spawnHitSparks(ex, ey, burstColor, sparkCount);
      if (!this.lowFpsMode) {
        if (kind === EnemyKind.SHIELD_BEARER) {
          this.spawnRing(ex, ey, '#38BDF8', 42);
        } else if (kind === EnemyKind.FLANKER_RAIDER) {
          this.spawnRing(ex, ey, '#FB7185', 28);
        } else if (kind === EnemyKind.JUGGERNAUT) {
          this.spawnRing(ex, ey, exPalette.juggernautSpark, 36);
        }
      }

      if (this.gems.activeCount >= this.gems.items.length - 3) {
        this.mergeNearbyGems();
      }
      if (kind === EnemyKind.SHIELD_BEARER) {
        // Drop 2 high-value Tier-2 XP gems + 20% chance for tactical supply pickup
        for (let k = 0; k < 2; k++) {
          const g = this.gems.acquire();
          if (!g) break;
          const sign = k === 0 ? -1 : 1;
          g.x = ex + sign * 10;
          g.y = ey;
          g.vx = sign * 52 + (Math.random() - 0.5) * 18;
          g.vy = (Math.random() - 0.5) * 45;
          g.value = 12;
          g.tier = 2;
          g.radius = 8.5;
          g.magnetized = false;
          g.bobPhase = Math.random() * Math.PI * 2;
          if (this.isMaskArena() && !this.isArenaPointWalkable(g.x, g.y, g.radius + 2)) {
            this.resolveArenaCliffCollision(g, g.radius + 2);
          }
        }
        if (Math.random() < 0.2 && this.pickups.activeCount < this.pickups.items.length) {
          const pk = this.pickups.acquire();
          if (pk) {
            pk.x = ex;
            pk.y = ey;
            pk.radius = 12;
            pk.kind = Math.random() < 0.65 ? PickupKind.MEDKIT : PickupKind.SUPER_MAGNET;
            pk.bobPhase = Math.random() * Math.PI * 2;
            this.snapPointToWalkable(pk, pk.radius + 4);
          }
        }
      } else {
        const g = this.gems.acquire();
        if (g) {
          g.x = ex;
          g.y = ey;
          g.vx = (Math.random() - 0.5) * 40;
          g.vy = (Math.random() - 0.5) * 40;
          g.value = xpVal;
          g.tier =
            kind === EnemyKind.JUGGERNAUT
              ? 2
              : kind === EnemyKind.DRONE || kind === EnemyKind.FLANKER_RAIDER
                ? 1
                : 0;
          g.radius = kind === EnemyKind.JUGGERNAUT ? 8.5 : kind === EnemyKind.FLANKER_RAIDER ? 7.5 : 7;
          g.magnetized = false;
          g.bobPhase = Math.random() * Math.PI * 2;
          if (this.isMaskArena() && !this.isArenaPointWalkable(g.x, g.y, g.radius + 2)) {
            this.resolveArenaCliffCollision(g, g.radius + 2);
          }
        }
      }
      soundEngine.playEnemyDefeat(
        kind === EnemyKind.JUGGERNAUT || kind === EnemyKind.SHIELD_BEARER
      );
    }

    this.player.kills++;
    if (this.player.ultimateName && this.player.ultimateCharge < 1) {
      this.player.ultimateCharge = Math.min(1, this.player.ultimateCharge + 0.018);
    }
    this.releaseEnemyAt(index);
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const playerStationary = p.vx * p.vx + p.vy * p.vy < 625;
    const mechanic = this.theme.zoneMechanic;
    const sandActive = mechanic === 'desert_gust';
    const maskArenaActive = this.isMaskArena();
    const urbanBlocksActive = mechanic === 'urban_blocks' && !maskArenaActive;
    let zoneDriftVx = 0;
    let zoneDriftVy = 0;
    if (
      this.zoneHazard.phase === 'active' &&
      (mechanic === 'desert_gust' || mechanic === 'naval_swell')
    ) {
      const pushSpeed = mechanic === 'desert_gust' ? 46 : 44;
      zoneDriftVx = this.zoneHazard.dirX * pushSpeed * this.zoneHazard.strength;
      zoneDriftVy = this.zoneHazard.dirY * pushSpeed * this.zoneHazard.strength;
    }

    if (maskArenaActive) {
      this.updateArenaFlowField(p.x, p.y, performance.now());
    }

    for (let i = this.enemies.activeCount - 1; i >= 0; i--) {
      const e = this.enemies.items[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.orbHitTimer > 0) e.orbHitTimer = Math.max(0, e.orbHitTimer - dt);
      if (e.shieldFlash > 0) e.shieldFlash = Math.max(0, e.shieldFlash - dt);

      if (e.kind === EnemyKind.BOSS_JET) {
        this.updateBossByArchetype(e, dt, maskArenaActive, urbanBlocksActive);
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
        const inSand = sandActive && isPointInDesertSand(e.x, e.y);
        const isHeavyGround =
          e.kind === EnemyKind.JUGGERNAUT || e.kind === EnemyKind.SHIELD_BEARER;
        const groundSpeedMult = inSand ? (isHeavyGround ? 0.72 : 0.92) : 1;

        let steerTargetX = p.x;
        let steerTargetY = p.y;

        if (e.kind === EnemyKind.FLANKER_RAIDER) {
          // Flanker Raider: lateral weave + telegraphed flank dash burst, speeds up vs stationary player
          e.wobblePhase += dt * 12;
          e.eliteTimer -= dt;
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const distSq = dx * dx + dy * dy;

          if (distSq > 1) {
            const dist = Math.sqrt(distSq);
            let nx = dx / dist;
            let ny = dy / dist;
            if (maskArenaActive) {
              this.getArenaFlowDirection(e.x, e.y, p.x, p.y, this.flowDirScratch);
              nx = this.flowDirScratch.x;
              ny = this.flowDirScratch.y;
              steerTargetX = e.x + nx * 120;
              steerTargetY = e.y + ny * 120;
            }
            const perpX = -ny;
            const perpY = nx;

            if (e.elitePhase === 0) {
              if (e.eliteTimer <= 0 && dist < 370) {
                e.elitePhase = 1;
                e.eliteTimer = 0.44;
                e.strafeSign = -e.strafeSign;
              }
              const approachScale = (playerStationary ? 1.22 : 1.0) * groundSpeedMult;
              const moveX = nx * 0.76 + perpX * e.strafeSign * 0.65;
              const moveY = ny * 0.76 + perpY * e.strafeSign * 0.65;
              e.vx = moveX * e.speed * approachScale;
              e.vy = moveY * e.speed * approachScale;
              e.facingAngle = Math.atan2(moveY, moveX);
            } else if (e.elitePhase === 1) {
              // Telegraphed crouch before flank dash
              if (e.eliteTimer <= 0) {
                e.elitePhase = 2;
                e.eliteTimer = 0.46;
              }
              const dashDirX = nx * 0.66 + perpX * e.strafeSign * 0.75;
              const dashDirY = ny * 0.66 + perpY * e.strafeSign * 0.75;
              e.vx = dashDirX * e.speed * 0.42 * groundSpeedMult;
              e.vy = dashDirY * e.speed * 0.42 * groundSpeedMult;
              e.facingAngle = Math.atan2(dashDirY, dashDirX);
            } else {
              // High-speed flank dash burst
              if (e.eliteTimer <= 0) {
                e.elitePhase = 0;
                e.eliteTimer = playerStationary ? 1.55 : 2.35;
              }
              const dashScale = (playerStationary ? 2.05 : 1.82) * groundSpeedMult;
              const dashDirX = nx * 0.66 + perpX * e.strafeSign * 0.75;
              const dashDirY = ny * 0.66 + perpY * e.strafeSign * 0.75;
              e.vx = dashDirX * e.speed * dashScale;
              e.vy = dashDirY * e.speed * dashScale;
              e.facingAngle = Math.atan2(dashDirY, dashDirX);
              if (!this.lowFpsMode && Math.random() < 0.28) {
                this.spawnHitSparks(e.x, e.y, '#FB7185', 1);
              }
            }
          } else {
            e.vx = 0;
            e.vy = 0;
          }
          e.x += (e.vx + zoneDriftVx) * dt;
          e.y += (e.vy + zoneDriftVy) * dt;
        } else if (e.kind === EnemyKind.SHIELD_BEARER) {
          // Vanguard Shield-Bearer marches steadily and rotates frontal blast shield with finite turn speed
          e.wobblePhase += dt * 6.5;
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const distSq = dx * dx + dy * dy;

          if (distSq > 1) {
            let nx = 0;
            let ny = 0;
            if (maskArenaActive) {
              this.getArenaFlowDirection(e.x, e.y, p.x, p.y, this.flowDirScratch);
              nx = this.flowDirScratch.x;
              ny = this.flowDirScratch.y;
              steerTargetX = e.x + nx * 120;
              steerTargetY = e.y + ny * 120;
            } else {
              const dist = Math.sqrt(distSq);
              nx = dx / dist;
              ny = dy / dist;
            }
            e.vx = nx * e.speed * groundSpeedMult;
            e.vy = ny * e.speed * groundSpeedMult;
            const targetAngle = Math.atan2(ny, nx);
            let diff = targetAngle - e.facingAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const maxTurn = 2.6 * dt;
            e.facingAngle += diff > maxTurn ? maxTurn : diff < -maxTurn ? -maxTurn : diff;
          } else {
            e.vx = 0;
            e.vy = 0;
          }
          e.x += (e.vx + zoneDriftVx) * dt;
          e.y += (e.vy + zoneDriftVy) * dt;
        } else {
          // Troopers & Juggernauts chase player via flow-field routing on Desert
          e.wobblePhase += dt * (e.kind === EnemyKind.JUGGERNAUT ? 6 : 9);
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const distSq = dx * dx + dy * dy;

          if (distSq > 1) {
            let nx = 0;
            let ny = 0;
            if (maskArenaActive) {
              this.getArenaFlowDirection(e.x, e.y, p.x, p.y, this.flowDirScratch);
              nx = this.flowDirScratch.x;
              ny = this.flowDirScratch.y;
              steerTargetX = e.x + nx * 120;
              steerTargetY = e.y + ny * 120;
            } else {
              const dist = Math.sqrt(distSq);
              nx = dx / dist;
              ny = dy / dist;
            }
            e.vx = nx * e.speed * groundSpeedMult;
            e.vy = ny * e.speed * groundSpeedMult;
            e.facingAngle = Math.atan2(ny, nx);
          } else {
            e.vx = 0;
            e.vy = 0;
          }
          e.x += (e.vx + zoneDriftVx) * dt;
          e.y += (e.vy + zoneDriftVy) * dt;
        }

        if (urbanBlocksActive) {
          resolveUrbanBlockEnemyCollision(e, e.radius, p.x, p.y, e.speed * 0.75 * dt);
        } else if (maskArenaActive) {
          this.resolveArenaEnemyCliffCollision(
            e,
            e.radius,
            steerTargetX,
            steerTargetY,
            e.speed * 0.85 * dt,
            this.enemyUnstuckDir[i]
          );
          // Zero-GC unstuck check: if a chasing ground unit stalls against a corner/swarm, flip slide dir & nudge tangentially
          this.enemyStuckTimer[i] += dt;
          if (this.enemyStuckTimer[i] >= 0.45) {
            const movedX = e.x - this.enemyLastX[i];
            const movedY = e.y - this.enemyLastY[i];
            if (movedX * movedX + movedY * movedY < 14 * 14) {
              const pdx = p.x - e.x;
              const pdy = p.y - e.y;
              const pd = Math.hypot(pdx, pdy) || 1;
              if (pd > p.radius + e.radius + 18) {
                const dir = this.enemyUnstuckDir[i] >= 0 ? -1 : 1;
                this.enemyUnstuckDir[i] = dir;
                if (e.kind === EnemyKind.FLANKER_RAIDER) {
                  e.strafeSign = dir;
                }
                const nudge = Math.max(10, e.radius * 0.75);
                const tnx = -pdy / pd;
                const tny = pdx / pd;
                e.x += tnx * dir * nudge;
                e.y += tny * dir * nudge;
                this.resolveArenaEnemyCliffCollision(
                  e,
                  e.radius,
                  steerTargetX,
                  steerTargetY,
                  e.speed * 0.85 * dt,
                  dir
                );
              }
            }
            this.enemyLastX[i] = e.x;
            this.enemyLastY[i] = e.y;
            this.enemyStuckTimer[i] = 0;
          }
        }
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
      if (urbanBlocksActive) {
        resolveUrbanBlockEnemyCollision(a, a.radius, p.x, p.y, a.speed * 0.75 * dt);
      } else if (maskArenaActive) {
        this.resolveArenaCliffCollision(a, a.radius);
      }
    }
  }

  private spawnBossMortarSalvo(boss: Enemy, count: number, radius = 68): void {
    const p = this.player;
    let placed = 0;
    for (let i = 0; i < this.bossMortars.length && placed < count; i++) {
      const bm = this.bossMortars[i];
      if (bm.active) continue;
      const spreadA = (placed / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.7;
      const spreadR = placed === 0 ? 18 : 75 + Math.random() * 65;
      let tx = p.x + Math.cos(spreadA) * spreadR;
      let ty = p.y + Math.sin(spreadA) * spreadR;
      if (this.isMaskArena()) {
        const safe = this.findNearestWalkableArenaPoint(tx, ty, radius * 0.65);
        tx = safe.x;
        ty = safe.y;
      } else if (this.theme.zoneMechanic === 'urban_blocks') {
        const scratch = { x: tx, y: ty };
        resolveUrbanBlockCollision(scratch, radius * 0.5);
        tx = scratch.x;
        ty = scratch.y;
      }
      bm.active = true;
      bm.startX = boss.x;
      bm.startY = boss.y;
      bm.x = tx;
      bm.y = ty;
      bm.radius = radius;
      bm.maxTimer = 1.35 + placed * 0.14;
      bm.timer = bm.maxTimer;
      bm.damage = 19;
      placed++;
    }
  }

  private updateBossMortars(dt: number): void {
    const p = this.player;
    for (let i = 0; i < this.bossMortars.length; i++) {
      const bm = this.bossMortars[i];
      if (!bm.active) continue;
      bm.timer -= dt;
      if (bm.timer <= 0) {
        bm.active = false;
        this.spawnRing(bm.x, bm.y, '#10B981', bm.radius);
        this.spawnHitSparks(bm.x, bm.y, '#FACC15', 10);
        soundEngine.playExplosion(false);
        const dx = p.x - bm.x;
        const dy = p.y - bm.y;
        const hitR = bm.radius + p.radius - 6;
        if (dx * dx + dy * dy <= hitR * hitR && p.invulnTimer <= 0) {
          this.applyPlayerDamage(bm.damage);
        }
      }
    }
  }

  private updateBossByArchetype(
    e: Enemy,
    dt: number,
    desertMaskActive: boolean,
    urbanBlocksActive: boolean
  ): void {
    const hpRatio = Math.max(0, e.hp / Math.max(1, e.maxHp));
    const maxPhases = getBossDefinitionByType(e.bossType).maxPhases;
    const nextPhase =
      maxPhases === 3
        ? hpRatio <= 0.34
          ? 3
          : hpRatio <= 0.67
            ? 2
            : 1
        : hpRatio <= 0.5
          ? 2
          : 1;
    if (nextPhase > e.bossPhase) {
      e.bossPhase = nextPhase;
      this.spawnRing(e.x, e.y, getBossDefinitionByType(e.bossType).accentColor, 110);
      this.spawnHitSparks(e.x, e.y, '#FACC15', 16);
      this.shakeTimer = Math.max(this.shakeTimer, 0.22);
      this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
      soundEngine.playBossSiren();
      this.emitHud(true);
    }

    if (e.bossType === 0) {
      this.updateWindUpTitan(e, dt, desertMaskActive, urbanBlocksActive);
    } else if (e.bossType === 1) {
      this.updateBaronBrickwall(e, dt, desertMaskActive, urbanBlocksActive);
    } else if (e.bossType === 3) {
      this.updateMortarCrate(e, dt, desertMaskActive, urbanBlocksActive);
    } else if (e.bossType === 4) {
      this.updateToyboxCommander(e, dt, desertMaskActive, urbanBlocksActive);
    } else {
      this.updateBossJet(e, dt);
    }
    this.clampBossToArenaBounds(e);
  }

  private steerGroundBoss(
    e: Enemy,
    dt: number,
    speedMult: number,
    _desertMaskActive: boolean,
    _urbanBlocksActive: boolean
  ): boolean {
    const p = this.player;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d;
    const ny = dy / d;
    // Bosses and big bosses traverse directly through yellow cliffs/obstacles while staying clamped to arena bounds
    e.x += nx * e.speed * speedMult * dt;
    e.y += ny * e.speed * speedMult * dt;
    e.facingAngle = Math.atan2(ny, nx);
    this.clampBossToArenaBounds(e);
    return false;
  }

  private updateWindUpTitan(
    e: Enemy,
    dt: number,
    desertMaskActive: boolean,
    urbanBlocksActive: boolean
  ): void {
    const p = this.player;
    const doc = TACTICAL_DOCTRINE_MAP[this.selectedDoctrineId];
    const hyperMult = (this.threatModifiers.hyper_speed ? 1.25 : 1) * doc.enemySpeedMult;
    const stunSlow = e.stunTimer > 0 ? 0.55 : 1;
    if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
    e.wobblePhase += dt * (e.bossState === 0 ? 1.9 : 0.8);

    if (e.bossState === 0) {
      this.steerGroundBoss(e, dt, hyperMult * stunSlow * (e.bossPhase >= 2 ? 1.15 : 1), desertMaskActive, urbanBlocksActive);
      e.bossTimer -= dt;
      if (e.bossTimer <= 0 || Math.hypot(p.x - e.x, p.y - e.y) < 120) {
        e.bossState = 1;
        e.bossTelegraphRadius = e.bossPhase >= 2 ? 175 : 155;
        e.bossMaxTimer = e.bossPhase >= 2 ? 0.95 : 1.15;
        e.bossTimer = e.bossMaxTimer;
        e.laneX1 = 0;
        e.laneX2 = 0;
        e.laneY1 = 0;
        e.laneY2 = 0;
      }
    } else if (e.bossState === 1) {
      e.bossTimer -= dt;
      if (e.bossTimer <= 0) {
        const hitR = e.bossTelegraphRadius + p.radius - 6;
        this.spawnRing(e.x, e.y, '#F59E0B', e.bossTelegraphRadius);
        this.spawnHitSparks(e.x, e.y, '#FEF08A', 18);
        this.shakeTimer = Math.max(this.shakeTimer, 0.24);
        this.shakeIntensity = Math.max(this.shakeIntensity, 6.5);
        soundEngine.playExplosion(true);
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        if (dx * dx + dy * dy <= hitR * hitR && p.invulnTimer <= 0) {
          this.applyPlayerDamage(22);
        }
        e.bossState = 3;
        e.bossTelegraphRadius = 0;
        e.bossMaxTimer = e.bossPhase >= 2 ? 1.9 : 2.4;
        e.bossTimer = e.bossMaxTimer;
      }
    } else {
      // Overheat punish window (takes 1.35x damage!)
      if (!this.lowFpsMode && Math.random() < 0.18) {
        this.spawnHitSparks(e.x, e.y - 10, '#FACC15', 1);
      }
      e.bossTimer -= dt;
      if (e.bossTimer <= 0) {
        e.bossState = 0;
        e.bossTimer = e.bossPhase >= 2 ? 2.5 : 3.2;
      }
    }
  }

  private updateBaronBrickwall(
    e: Enemy,
    dt: number,
    desertMaskActive: boolean,
    urbanBlocksActive: boolean
  ): void {
    const p = this.player;
    const doc = TACTICAL_DOCTRINE_MAP[this.selectedDoctrineId];
    const hyperMult = (this.threatModifiers.hyper_speed ? 1.25 : 1) * doc.enemySpeedMult;
    e.wobblePhase += dt * 2.2;

    if (e.bossState === 0) {
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
      this.steerGroundBoss(e, dt, hyperMult * (e.bossPhase >= 2 ? 1.15 : 1), desertMaskActive, urbanBlocksActive);
      e.bossTimer -= dt;
      if (e.bossTimer <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < 460) {
        const ang = Math.atan2(p.y - e.y, p.x - e.x);
        const len = e.bossPhase >= 2 ? 440 : 390;
        e.laneX1 = e.x;
        e.laneY1 = e.y;
        e.laneX2 = e.x + Math.cos(ang) * len;
        e.laneY2 = e.y + Math.sin(ang) * len;
        e.facingAngle = ang;
        e.bossTelegraphRadius = 0;
        e.bossState = 1;
        e.bossMaxTimer = e.bossPhase >= 2 ? 0.85 : 1.0;
        e.bossTimer = e.bossMaxTimer;
      }
    } else if (e.bossState === 1) {
      e.bossTimer -= dt;
      e.facingAngle = Math.atan2(e.laneY2 - e.laneY1, e.laneX2 - e.laneX1);
      if (e.bossTimer <= 0) {
        e.bossState = 2;
        e.bossTimer = 1.1;
      }
    } else if (e.bossState === 2) {
      const dx = e.laneX2 - e.laneX1;
      const dy = e.laneY2 - e.laneY1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = dx / len;
      const ny = dy / len;
      const chargeSpeed = (e.bossPhase >= 2 ? 490 : 440) * hyperMult;
      e.x += nx * chargeSpeed * dt;
      e.y += ny * chargeSpeed * dt;
      e.facingAngle = Math.atan2(ny, nx);

      // Charge bypasses yellow cliffs/obstacles; only outer arena bounds clamp the boss
      const hitEdge = this.clampBossToArenaBounds(e);
      if (hitEdge) {
        e.bossState = 0;
        e.bossTimer = e.bossPhase >= 2 ? 2.1 : 2.8;
        e.laneX1 = 0;
        e.laneX2 = 0;
        e.laneY1 = 0;
        e.laneY2 = 0;
        this.spawnHitSparks(e.x, e.y, '#FB923C', 10);
        return;
      }

      const prog = (e.x - e.laneX1) * nx + (e.y - e.laneY1) * ny;
      e.bossTimer -= dt;
      if (prog >= len || e.bossTimer <= 0) {
        e.bossState = 0;
        e.bossTimer = e.bossPhase >= 2 ? 2.1 : 2.8;
        e.laneX1 = 0;
        e.laneX2 = 0;
        e.laneY1 = 0;
        e.laneY2 = 0;
      }
    } else {
      // Stunned / dizzy recovery
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
      e.bossTimer -= dt;
      if (e.bossTimer <= 0) {
        e.bossState = 0;
        e.bossTimer = e.bossPhase >= 2 ? 2.0 : 2.6;
      }
    }
  }

  private updateMortarCrate(
    e: Enemy,
    dt: number,
    desertMaskActive: boolean,
    urbanBlocksActive: boolean
  ): void {
    const p = this.player;
    const doc = TACTICAL_DOCTRINE_MAP[this.selectedDoctrineId];
    const hyperMult = (this.threatModifiers.hyper_speed ? 1.25 : 1) * doc.enemySpeedMult;
    e.wobblePhase += dt * 1.4;
    if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);

    const dist = Math.hypot(p.x - e.x, p.y - e.y);
    e.facingAngle = Math.atan2(p.y - e.y, p.x - e.x);

    if (dist > 260) {
      this.steerGroundBoss(e, dt, hyperMult, desertMaskActive, urbanBlocksActive);
    }

    e.bossTimer -= dt;
    if (e.bossTimer <= 0) {
      const salvoCount = e.bossPhase >= 2 ? 4 : 3;
      this.spawnBossMortarSalvo(e, salvoCount, e.bossPhase >= 2 ? 72 : 66);
      this.spawnRing(e.x, e.y, '#10B981', 54);
      e.bossState = 1;
      e.bossTimer = e.bossPhase >= 2 ? 2.9 : 3.6;
    } else if (e.bossTimer < 1.2) {
      e.bossState = 0;
    }
  }

  private updateToyboxCommander(
    e: Enemy,
    dt: number,
    desertMaskActive: boolean,
    urbanBlocksActive: boolean
  ): void {
    const p = this.player;
    const doc = TACTICAL_DOCTRINE_MAP[this.selectedDoctrineId];
    const hyperMult = (this.threatModifiers.hyper_speed ? 1.25 : 1) * doc.enemySpeedMult;
    e.wobblePhase += dt * (e.bossPhase >= 3 ? 2.6 : 1.9);

    if (e.bossState === 0) {
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
      this.steerGroundBoss(
        e,
        dt,
        hyperMult * (e.bossPhase >= 3 ? 1.22 : e.bossPhase === 2 ? 1.1 : 1),
        desertMaskActive,
        urbanBlocksActive
      );
      e.bossTimer -= dt;
      if (e.bossTimer <= 0) {
        e.elitePhase = (e.elitePhase + 1) % (e.bossPhase === 1 ? 1 : e.bossPhase === 2 ? 2 : 3);
        if (e.elitePhase === 0) {
          // Shockwave wind-up
          e.bossState = 1;
          e.bossTelegraphRadius = e.bossPhase >= 3 ? 180 : 155;
          e.bossMaxTimer = e.bossPhase >= 3 ? 0.9 : 1.1;
          e.bossTimer = e.bossMaxTimer;
          e.laneX1 = 0;
          e.laneX2 = 0;
          e.laneY1 = 0;
          e.laneY2 = 0;
        } else if (e.elitePhase === 1) {
          // Cliff-checked charge + walkable mortar salvo
          const ang = Math.atan2(p.y - e.y, p.x - e.x);
          e.laneX1 = e.x;
          e.laneY1 = e.y;
          e.laneX2 = e.x + Math.cos(ang) * 420;
          e.laneY2 = e.y + Math.sin(ang) * 420;
          e.bossTelegraphRadius = 0;
          e.bossState = 1;
          e.bossMaxTimer = e.bossPhase >= 3 ? 0.78 : 0.95;
          e.bossTimer = e.bossMaxTimer;
          this.spawnBossMortarSalvo(e, e.bossPhase >= 3 ? 3 : 2, 66);
        } else {
          // Phase 3 Overclocked escort spawn + mortar barrage
          this.spawnBossMortarSalvo(e, 3, 68);
          if (this.enemies.activeCount < this.enemies.items.length - 12) {
            this.spawnTrooperGroup(3);
          }
          this.spawnRing(e.x, e.y, '#E11D48', 74);
          e.bossTimer = 2.4;
        }
      }
    } else if (e.bossState === 1) {
      e.bossTimer -= dt;
      if (e.bossTimer <= 0) {
        if (e.bossTelegraphRadius > 0) {
          const hitR = e.bossTelegraphRadius + p.radius - 6;
          this.spawnRing(e.x, e.y, '#E11D48', e.bossTelegraphRadius);
          this.spawnHitSparks(e.x, e.y, '#FACC15', 20);
          this.shakeTimer = Math.max(this.shakeTimer, 0.24);
          this.shakeIntensity = Math.max(this.shakeIntensity, 6.5);
          soundEngine.playExplosion(true);
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          if (dx * dx + dy * dy <= hitR * hitR && p.invulnTimer <= 0) {
            this.applyPlayerDamage(24);
          }
          e.bossTelegraphRadius = 0;
          e.bossState = 0;
          e.bossTimer = e.bossPhase >= 3 ? 1.9 : 2.5;
        } else {
          e.bossState = 2;
          e.bossTimer = 0.95;
        }
      }
    } else if (e.bossState === 2) {
      const dx = e.laneX2 - e.laneX1;
      const dy = e.laneY2 - e.laneY1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = dx / len;
      const ny = dy / len;
      const chargeSpeed = (e.bossPhase >= 3 ? 500 : 450) * hyperMult;
      e.x += nx * chargeSpeed * dt;
      e.y += ny * chargeSpeed * dt;
      e.facingAngle = Math.atan2(ny, nx);

      // Major boss charge bypasses interior cliffs/obstacles; only outer arena bounds clamp
      const hitEdge = this.clampBossToArenaBounds(e);
      if (hitEdge) {
        e.bossState = 0;
        e.bossTimer = e.bossPhase >= 3 ? 1.8 : 2.3;
        e.laneX1 = 0;
        e.laneX2 = 0;
        e.laneY1 = 0;
        e.laneY2 = 0;
        this.spawnHitSparks(e.x, e.y, '#F43F5E', 12);
        return;
      }

      const prog = (e.x - e.laneX1) * nx + (e.y - e.laneY1) * ny;
      e.bossTimer -= dt;
      if (prog >= len || e.bossTimer <= 0) {
        e.bossState = 0;
        e.bossTimer = e.bossPhase >= 3 ? 1.8 : 2.3;
        e.laneX1 = 0;
        e.laneX2 = 0;
        e.laneY1 = 0;
        e.laneY2 = 0;
      }
    } else {
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
      e.bossTimer -= dt;
      if (e.bossTimer <= 0) {
        e.bossState = 0;
        e.bossTimer = e.bossPhase >= 3 ? 1.8 : 2.2;
      }
    }
  }

  private updateBossJet(e: Enemy, dt: number): void {
    const p = this.player;
    const doc = TACTICAL_DOCTRINE_MAP[this.selectedDoctrineId];
    const hyperMult = (this.threatModifiers.hyper_speed ? 1.25 : 1) * doc.enemySpeedMult;
    const speedScale = (e.stunTimer > 0 ? 0.5 : 1) * hyperMult * (e.bossPhase >= 2 ? 1.15 : 1);
    if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);

    if (e.bossState === 0) {
      // Circle the arena around the player (elevated flyer bypasses cliffs)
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
        e.bossTimer = e.bossPhase >= 2 ? 1.0 : 1.25;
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
        e.bombTimer = e.bossPhase >= 2 ? 0.13 : 0.16;
        this.detonateAirstrikeBomb(e.x, e.y);
      }

      // Check if jet completed the pass
      const prog = (e.x - e.laneX1) * nx + (e.y - e.laneY1) * ny;
      if (prog >= len) {
        e.bossState = 0;
        e.bossTimer = e.bossPhase >= 2 ? 2.6 : 3.6;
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
    if (this.runFinished || this.gameState !== 'PLAYING') return;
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
    if (this.runFinished || this.gameState !== 'PLAYING') return;
    this.runFinished = true;

    const modeCfg = GAME_MODES[this.modeId];
    const resolvedVictory = this.modeId === 'endless' ? false : victory;
    const survivedSec =
      resolvedVictory && modeCfg.durationSec !== null
        ? modeCfg.durationSec
        : Math.max(0, Math.floor(this.elapsedSec));
    const threatBonusPct = getThreatMedalBonusPct(this.threatModifiers);
    const doc = TACTICAL_DOCTRINE_MAP[this.selectedDoctrineId];
    const reward = calculateRunMedals(
      this.player.kills,
      this.bossKills,
      survivedSec,
      resolvedVictory,
      this.armoryRanks.medalGain,
      this.modeId === 'endless' ? 1.0 : modeCfg.victoryMedalMultiplier,
      threatBonusPct,
      doc.medalBonusPct,
      this.player.bonusMedals,
      this.modeId === 'endless' ? 0 : modeCfg.completionBonusMedals,
      this.modeId
    );
    const highestWeapon = getHighestWeaponSummary(this.player.ranks, this.player.evolutions);
    this.lastRunMedals = reward;
    this.gameState = resolvedVictory ? 'VICTORY' : 'GAME_OVER';
    if (resolvedVictory) {
      soundEngine.playVictory();
    } else {
      soundEngine.playDefeat();
    }
    this.clearJoystick();

    if (this.onProgressDelta) {
      const killsDelta = this.player.kills - this.reportedRunKills;
      const bossKillsDelta = this.bossKills - this.reportedRunBossKills;
      const playtimeSecDelta = Math.max(0, survivedSec - this.reportedRunWholeSec);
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
        playtimeSecDelta: playtimeSecDelta > 0 ? playtimeSecDelta : undefined,
        survivalSec: survivedSec,
        runComplete: {
          victory: resolvedVictory,
          modeId: this.modeId,
          characterId: this.selectedCharacterId,
          themeId: this.theme.id,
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
        doctrineId: this.selectedDoctrineId,
        threatModifiers: { ...this.threatModifiers },
        timeSurvivedSec: survivedSec,
        kills: this.player.kills,
        victory: resolvedVictory,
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
    this.lowFpsMode = this.performanceMode === 'saver';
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
      this.lastRollingFps = this.frameDtCount / Math.max(0.001, this.frameDtSum);
    } else {
      const oldest = this.frameDtBuffer[this.frameDtIndex];
      this.frameDtSum = this.frameDtSum - oldest + sampleDt;
      this.frameDtBuffer[this.frameDtIndex] = sampleDt;
      this.frameDtIndex = (this.frameDtIndex + 1) % 30;
      this.lastRollingFps = 30 / Math.max(0.001, this.frameDtSum);
    }

    if (this.performanceMode === 'saver') {
      this.lowFpsMode = true;
      return;
    }
    if (this.performanceMode === 'quality') {
      this.lowFpsMode = false;
      return;
    }

    if (this.frameDtCount >= 30) {
      const rollingFps = this.lastRollingFps;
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
    const mechanic = this.theme.zoneMechanic;
    let gemDriftVx = 0;
    let gemDriftVy = 0;
    if (
      this.zoneHazard.phase === 'active' &&
      (mechanic === 'desert_gust' || mechanic === 'naval_swell')
    ) {
      gemDriftVx = this.zoneHazard.dirX * 14 * this.zoneHazard.strength;
      gemDriftVy = this.zoneHazard.dirY * 14 * this.zoneHazard.strength;
    }

    for (let i = this.gems.activeCount - 1; i >= 0; i--) {
      const g = this.gems.items[i];
      g.bobPhase += dt * 5;

      if (!g.magnetized) {
        g.x += (g.vx + gemDriftVx) * dt;
        g.y += (g.vy + gemDriftVy) * dt;
        g.vx *= 0.88;
        g.vy *= 0.88;
        if (this.isMaskArena() && !this.isArenaPointWalkable(g.x, g.y, g.radius + 2)) {
          this.resolveArenaCliffCollision(g, g.radius + 2);
          g.vx *= 0.25;
          g.vy *= 0.25;
        }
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
          this.offerLevelUpChoices('#38BDF8', 58);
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
      } else if (pt.kind === ParticleKind.SMOKE || pt.kind === ParticleKind.WIND_STREAK) {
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
    const effectiveCount = this.lowFpsMode ? Math.max(1, Math.ceil(count * 0.4)) : count;
    for (let i = 0; i < effectiveCount; i++) {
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

  private createInitialZoneHazard(): ZoneHazardState {
    const vents: ThermalVent[] = [];
    for (let i = 0; i < 3; i++) {
      vents.push({
        active: false,
        x: 0,
        y: 0,
        radius: 56,
        timer: 0,
        maxTimer: 1.9,
        eruptTimer: 0,
      });
    }
    return {
      mechanic: this.theme.zoneMechanic,
      phase: 'idle',
      timer: 0,
      maxTimer: 1.8,
      cooldown: 11.5,
      dirX: 1,
      dirY: 0,
      strength: 0,
      streakTimer: 0,
      playerOnIce: false,
      playerInSand: false,
      vents,
    };
  }

  private resetZoneHazard(): void {
    const zh = this.zoneHazard;
    zh.mechanic = this.theme.zoneMechanic;
    zh.phase = 'idle';
    zh.timer = 0;
    zh.maxTimer = 1.8;
    zh.cooldown = 10.5;
    zh.dirX = 1;
    zh.dirY = 0;
    zh.strength = 0;
    zh.streakTimer = 0;
    zh.playerOnIce = false;
    zh.playerInSand = false;
    for (let i = 0; i < zh.vents.length; i++) {
      zh.vents[i].active = false;
      zh.vents[i].eruptTimer = 0;
    }
  }

  private updateZoneHazard(dt: number): void {
    const zh = this.zoneHazard;
    const mechanic = this.theme.zoneMechanic;
    zh.mechanic = mechanic;

    if (mechanic === 'desert_gust' || mechanic === 'naval_swell') {
      const isWind = mechanic === 'desert_gust';
      if (zh.phase === 'idle') {
        zh.strength = 0;
        zh.cooldown -= dt;
        if (zh.cooldown <= 0) {
          const angle = isWind
            ? (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.9
            : (Math.random() < 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5) +
              (Math.random() - 0.5) * 0.45;
          zh.dirX = Math.cos(angle);
          zh.dirY = Math.sin(angle);
          zh.maxTimer = 1.8;
          zh.timer = zh.maxTimer;
          zh.phase = 'telegraph';
          soundEngine.playZoneTelegraph(isWind ? 'wind' : 'swell');
        }
      } else if (zh.phase === 'telegraph') {
        zh.timer -= dt;
        if (zh.timer <= 0) {
          zh.maxTimer = isWind ? 3.2 : 3.0;
          zh.timer = zh.maxTimer;
          zh.phase = 'active';
          zh.streakTimer = 0.04;
          soundEngine.playZoneTrigger(isWind ? 'wind' : 'swell');
        }
      } else {
        zh.timer -= dt;
        const progress = Math.max(0, Math.min(1, 1 - zh.timer / zh.maxTimer));
        zh.strength = Math.sin(progress * Math.PI);

        if (!this.lowFpsMode) {
          zh.streakTimer -= dt;
          if (zh.streakTimer <= 0) {
            zh.streakTimer = isWind ? 0.08 : 0.11;
            const zoom = Math.max(0.45, this.cameraZoom);
            const halfW = (this.viewWidth * 0.5) / zoom + 60;
            const halfH = (this.viewHeight * 0.5) / zoom + 60;
            const sx = this.camX + (Math.random() - 0.5) * halfW * 1.8 - zh.dirX * 140;
            const sy = this.camY + (Math.random() - 0.5) * halfH * 1.8 - zh.dirY * 140;
            const spd = isWind ? 460 : 340;
            this.spawnWindStreak(
              sx,
              sy,
              zh.dirX * spd,
              zh.dirY * spd,
              isWind ? 28 : 22,
              isWind ? '#FDE68A' : '#E0F2FE'
            );
          }
        }

        if (zh.timer <= 0) {
          zh.phase = 'idle';
          zh.strength = 0;
          zh.cooldown = 12.0 + Math.random() * 2.5;
        }
      }
      return;
    }

    if (mechanic === 'arctic_ice') {
      const p = this.player;
      let anyVentActive = false;

      for (let i = 0; i < zh.vents.length; i++) {
        const v = zh.vents[i];
        if (!v.active) continue;
        anyVentActive = true;

        if (v.timer > 0) {
          v.timer -= dt;
          if (v.timer <= 0) {
            v.timer = 0;
            v.eruptTimer = 0.45;
            this.spawnRing(v.x, v.y, '#FB923C', v.radius * 1.15);
            if (!this.lowFpsMode) {
              this.spawnHitSparks(v.x, v.y, '#FDE047', 8);
            }
            soundEngine.playZoneTrigger('thermal');

            const hitR = v.radius + p.radius * 0.7;
            const dxP = p.x - v.x;
            const dyP = p.y - v.y;
            if (dxP * dxP + dyP * dyP <= hitR * hitR && p.invulnTimer <= 0) {
              this.applyPlayerDamage(12);
              if (this.gameState === 'GAME_OVER') return;
            }

            // Thermal burst also scorches enemies standing over the vent
            for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
              const e = this.enemies.items[j];
              const dxE = e.x - v.x;
              const dyE = e.y - v.y;
              const eHitR = v.radius + e.radius;
              if (dxE * dxE + dyE * dyE <= eHitR * eHitR) {
                this.damageEnemyAt(j, 26, '#FB923C');
              }
            }
          }
        } else if (v.eruptTimer > 0) {
          v.eruptTimer -= dt;
          if (v.eruptTimer <= 0) {
            v.active = false;
          }
        }
      }

      if (!anyVentActive) {
        zh.cooldown -= dt;
        if (zh.cooldown <= 0) {
          const ventCount = 2;
          const baseAngle = Math.random() * Math.PI * 2;
          for (let i = 0; i < ventCount; i++) {
            const v = zh.vents[i];
            const angle = baseAngle + i * (Math.PI * 0.85) + (Math.random() - 0.5) * 0.4;
            const dist = 115 + Math.random() * 115;
            v.active = true;
            let vx = p.x + Math.cos(angle) * dist;
            let vy = p.y + Math.sin(angle) * dist;
            if (this.theme.id === 'arctic') {
              const safe = findNearestWalkableArcticPoint(vx, vy, 28);
              vx = safe.x;
              vy = safe.y;
            }
            v.x = vx;
            v.y = vy;
            v.radius = 56;
            v.maxTimer = 1.9;
            v.timer = v.maxTimer;
            v.eruptTimer = 0;
          }
          soundEngine.playZoneTelegraph('thermal');
          zh.cooldown = 11.5 + Math.random() * 2.5;
        }
      }
    }
  }

  private spawnWindStreak(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string
  ): void {
    const pt = this.particles.acquire();
    if (!pt) return;
    pt.x = x;
    pt.y = y;
    pt.vx = vx;
    pt.vy = vy;
    pt.size = size;
    pt.maxLife = 0.34;
    pt.life = pt.maxLife;
    pt.color = color;
    pt.kind = ParticleKind.WIND_STREAK;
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

  private getActiveBossHudSummary(): { key: string; summary: ActiveBossHudSummary | null } {
    let primary: Enemy | null = null;
    let primaryIsMajor = false;
    let total = 0;
    for (let i = 0; i < this.enemies.activeCount; i++) {
      const e = this.enemies.items[i];
      if (e.kind !== EnemyKind.BOSS_JET) continue;
      total++;
      const eIsMajor = this.majorBossUids.has(this.enemyUids[i]) || e.bossType === 4;
      if (
        !primary ||
        (eIsMajor && !primaryIsMajor) ||
        (eIsMajor === primaryIsMajor && e.hp < primary.hp)
      ) {
        primary = e;
        primaryIsMajor = eIsMajor;
      }
    }
    if (!primary) return { key: '', summary: null };
    const def = getBossDefinitionByType(primary.bossType);
    const hp = Math.max(0, Math.ceil(primary.hp));
    const maxHp = Math.max(1, Math.ceil(primary.maxHp));
    let statusTag: ActiveBossHudSummary['statusTag'] = 'none';
    if (primary.bossType === 0 && primary.bossState === 3) {
      statusTag = 'overheat';
    } else if ((primary.bossType === 1 || primary.bossType === 4) && primary.bossState === 3 && primary.stunTimer > 0) {
      statusTag = 'stunned';
    } else if ((primary.bossType === 1 || primary.bossType === 4) && primary.bossState === 2) {
      statusTag = 'charging';
    } else if (primary.bossType === 3 && primary.bossState === 1) {
      statusTag = 'mortar';
    }
    const key = `${def.id}:${hp}:${primary.bossPhase}:${statusTag}:${total}:${primaryIsMajor ? 1 : 0}`;
    return {
      key,
      summary: {
        id: def.id,
        name: def.name,
        nameFa: def.nameFa,
        hp,
        maxHp,
        phase: primary.bossPhase,
        maxPhases: def.maxPhases,
        isAerial: def.isAerial,
        isMajor: primaryIsMajor,
        accentColor: primaryIsMajor ? '#F43F5E' : def.accentColor,
        statusTag,
        extraActiveCount: Math.max(0, total - 1),
      },
    };
  }

  private emitHud(force: boolean): void {
    const nowMs = performance.now();
    const minIntervalMs = this.lowFpsMode ? 160 : 100;
    if (!force && nowMs - this.lastHudEmitAtMs < minIntervalMs) {
      return;
    }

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
    const { key: bossKey, summary: activeBoss } = this.getActiveBossHudSummary();
    const ultimateChargePct = this.player.ultimateName
      ? Math.min(100, Math.floor(this.player.ultimateCharge * 100))
      : 0;
    const overclockSec =
      this.player.overclockTimer > 0 ? Math.ceil(this.player.overclockTimer) : 0;
    const bonusMedals = this.player.bonusMedals;

    const bossAlert = this.bossAlertTimer > 0 ? this.bossAlertInfo : null;
    const bossAlertKey = bossAlert ? `${bossAlert.name}:${bossAlert.isMajor ? 1 : 0}` : '';

    if (
      !force &&
      this.gameState === this.lastHudState &&
      this.modeId === this.lastHudMode &&
      this.gameSpeed === this.lastHudGameSpeed &&
      this.cameraZoom === this.lastHudZoom &&
      this.selectedCharacterId === this.lastHudChar &&
      this.selectedDoctrineId === this.lastHudDoctrine &&
      secKey === this.lastHudSec &&
      hp === this.lastHudHp &&
      maxHp === this.lastHudMaxHp &&
      xp === this.lastHudXp &&
      level === this.lastHudLevel &&
      kills === this.lastHudKills &&
      eventKey === this.lastHudEventKey &&
      bossKey === this.lastHudBossKey &&
      bossAlertKey === this.lastHudBossAlertKey &&
      ultimateChargePct === this.lastHudUltimatePct &&
      overclockSec === this.lastHudOverclockSec &&
      bonusMedals === this.lastHudBonusMedals &&
      this.fallbackAutoPick === this.lastHudFallbackAutoPick
    ) {
      return;
    }

    this.lastHudEmitAtMs = nowMs;
    this.lastHudState = this.gameState;
    this.lastHudMode = this.modeId;
    this.lastHudGameSpeed = this.gameSpeed;
    this.lastHudZoom = this.cameraZoom;
    this.lastHudChar = this.selectedCharacterId;
    this.lastHudDoctrine = this.selectedDoctrineId;
    this.lastHudSec = secKey;
    this.lastHudHp = hp;
    this.lastHudMaxHp = maxHp;
    this.lastHudXp = xp;
    this.lastHudLevel = level;
    this.lastHudKills = kills;
    this.lastHudEventKey = eventKey;
    this.lastHudBossKey = bossKey;
    this.lastHudBossAlertKey = bossAlertKey;
    this.lastHudUltimatePct = ultimateChargePct;
    this.lastHudOverclockSec = overclockSec;
    this.lastHudBonusMedals = bonusMedals;
    this.lastHudFallbackAutoPick = this.fallbackAutoPick;

    const highestWeapon = getHighestWeaponSummary(this.player.ranks, this.player.evolutions);

    this.onHudChange({
      gameState: this.gameState,
      modeId: this.modeId,
      gameSpeed: this.gameSpeed,
      cameraZoom: this.cameraZoom,
      characterId: this.selectedCharacterId,
      themeId: this.theme.id,
      doctrineId: this.selectedDoctrineId,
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
      ranks: { ...this.player.ranks },
      evolutions: { ...this.player.evolutions },
      upgradeChoices: this.upgradeChoices,
      rerollsRemaining: this.rerollsRemaining,
      banishesRemaining: this.banishesRemaining,
      threatModifiers: { ...this.threatModifiers },
      lastRunMedals: this.lastRunMedals,
      activeEvent,
      activeBoss,
      bossAlert,
      ultimateName: this.player.ultimateName,
      ultimateChargePct,
      overclockSec,
      bonusMedals,
      fallbackAutoPick: this.fallbackAutoPick,
    });
  }
}
