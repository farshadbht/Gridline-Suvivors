import type { BossId } from '../config/bosses';
import type { CharacterId, StartingWeaponId } from '../config/characters';
import type { GameModeId } from '../config/modes';
import type { ThemeId, ThemeZoneMechanicId } from '../config/themes';
import type { ThreatModifierId, ThreatModifiersState } from '../config/threats';
import type { BaseUpgradeId, EvolutionId, FallbackChoiceId, UpgradeId } from '../config/weapons';

export type {
  BaseUpgradeId,
  CharacterId,
  EvolutionId,
  FallbackChoiceId,
  GameModeId,
  StartingWeaponId,
  ThemeId,
  ThreatModifierId,
  ThreatModifiersState,
  UpgradeId,
};

export type GameState =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_UP'
  | 'VICTORY'
  | 'GAME_OVER';

export type CameraZoomLevel = 0.55 | 0.65 | 0.85;

export type TacticalDoctrineId =
  | 'standard'
  | 'vanguard_tempo'
  | 'bastion_logistics'
  | 'high_stakes';

export interface TacticalDoctrineConfig {
  id: TacticalDoctrineId;
  name: string;
  shortLabel: string;
  effectSummary: string;
  accentColor: string;
  damageMult: number;
  cooldownMult: number;
  armorMult: number;
  maxHpMult: number;
  pickupRadiusMult: number;
  xpMult: number;
  enemyHpMult: number;
  enemySpeedMult: number;
  medalBonusPct: number;
}

export const TACTICAL_DOCTRINES: TacticalDoctrineConfig[] = [
  {
    id: 'standard',
    name: 'Standard Issue',
    shortLabel: 'Standard',
    effectSummary: 'Balanced baseline ops spec',
    accentColor: '#94A3B8',
    damageMult: 1.0,
    cooldownMult: 1.0,
    armorMult: 1.0,
    maxHpMult: 1.0,
    pickupRadiusMult: 1.0,
    xpMult: 1.0,
    enemyHpMult: 1.0,
    enemySpeedMult: 1.0,
    medalBonusPct: 0,
  },
  {
    id: 'vanguard_tempo',
    name: 'Blitz Tempo',
    shortLabel: 'Blitz',
    effectSummary: '+18% DMG, +12% Fire Rate · -15% Max HP',
    accentColor: '#F97316',
    damageMult: 1.18,
    cooldownMult: 0.88,
    armorMult: 1.0,
    maxHpMult: 0.85,
    pickupRadiusMult: 1.0,
    xpMult: 1.0,
    enemyHpMult: 1.0,
    enemySpeedMult: 1.0,
    medalBonusPct: 0,
  },
  {
    id: 'bastion_logistics',
    name: 'Iron Logistics',
    shortLabel: 'Iron',
    effectSummary: '+20% HP, -12% Taken, +35% Mag · -10% DMG',
    accentColor: '#10B981',
    damageMult: 0.9,
    cooldownMult: 1.0,
    armorMult: 0.88,
    maxHpMult: 1.2,
    pickupRadiusMult: 1.35,
    xpMult: 1.0,
    enemyHpMult: 1.0,
    enemySpeedMult: 1.0,
    medalBonusPct: 0,
  },
  {
    id: 'high_stakes',
    name: 'Overclock Hazard',
    shortLabel: 'Overclock',
    effectSummary: '+30% XP & +15% Medals · Foes +20% HP, +12% Spd',
    accentColor: '#F43F5E',
    damageMult: 1.05,
    cooldownMult: 0.95,
    armorMult: 1.0,
    maxHpMult: 1.0,
    pickupRadiusMult: 1.15,
    xpMult: 1.3,
    enemyHpMult: 1.2,
    enemySpeedMult: 1.12,
    medalBonusPct: 15,
  },
];

export const TACTICAL_DOCTRINE_MAP: Record<TacticalDoctrineId, TacticalDoctrineConfig> =
  TACTICAL_DOCTRINES.reduce(
    (acc, doc) => {
      acc[doc.id] = doc;
      return acc;
    },
    {} as Record<TacticalDoctrineId, TacticalDoctrineConfig>
  );

export interface UpgradeRanks {
  homing_missiles: number;
  isotope_orbs: number;
  mortar_shells: number;
  emp_pulse: number;
  gauss_slug: number;
  sentry_turret: number;
  spring_mortar: number;
  toy_minefield: number;
  static_coil: number;
  ricochet_disc: number;
  recon_drone: number;
  confetti_flak: number;
  combat_boots: number;
  radar_magnet: number;
  reactive_plating: number;
  capacitor_coil: number;
  gyro_stabilizer: number;
  targeting_optics: number;
  ammo_crate: number;
  blast_fuse: number;
  overclock_chip: number;
  rubber_bumper: number;
  wing_battery: number;
  brass_powder: number;
}

export interface EvolutionsState {
  swarm_barrage: boolean;
  plasma_sawblades: boolean;
  carpet_bombing: boolean;
  ion_storm: boolean;
  railgun_lance: boolean;
  autonomous_bastion: boolean;
  cluster_jackbox: boolean;
  seismic_carpet: boolean;
  tesla_overdrive: boolean;
  hyper_spinner: boolean;
  sky_squadron: boolean;
  party_broadside: boolean;
}

export const enum EnemyKind {
  TROOPER = 0,
  DRONE = 1,
  JUGGERNAUT = 2,
  BOSS_JET = 3,
  SHIELD_BEARER = 4,
  FLANKER_RAIDER = 5,
}

export const enum MissileKind {
  HOMING = 0,
  MORTAR = 1,
  GAUSS_SLUG = 2,
  RAILGUN_LANCE = 3,
  TURRET_BULLET = 4,
  TURRET_ROCKET = 5,
  SPRING_MORTAR = 6,
  TOY_MINE = 7,
  RICOCHET_DISC = 8,
  DRONE_DART = 9,
  FLAK_PELLET = 10,
}

export const enum BeamKind {
  LIGHTNING = 0,
  RAIL_BEAM = 1,
  ELECTRIC_TRAIL = 2,
}

export const enum ParticleKind {
  SPARK = 0,
  RING = 1,
  SMOKE = 2,
  EMP_RING = 3,
  WIND_STREAK = 4,
}

export const enum PickupKind {
  MEDKIT = 0,
  SUPER_MAGNET = 1,
  TACTICAL_NUKE = 2,
  BOSS_DROP = 3,
  OVERCLOCK_SURGE = 4,
  BONUS_MEDAL = 5,
}

export interface Enemy {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xpValue: number;
  kind: EnemyKind;
  hitFlash: number;
  orbHitTimer: number;
  stunTimer: number;
  wobblePhase: number;
  rotorPhase: number;
  facingAngle: number;
  bossState: number;
  bossTimer: number;
  bossOrbitAngle: number;
  laneX1: number;
  laneY1: number;
  laneX2: number;
  laneY2: number;
  bombTimer: number;
  bossType: number;
  bossPhase: number;
  bossTelegraphRadius: number;
  bossMaxTimer: number;
  eliteTimer: number;
  elitePhase: number;
  strafeSign: number;
  shieldFlash: number;
}

export interface Missile {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  pierce: number;
  bouncesLeft: number;
  canSplit: boolean;
  trailTimer: number;
  kind: MissileKind;
  isEvolved: boolean;
  leavesFireZone: boolean;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  splashRadius: number;
  arcProgress: number;
  smokeTimer: number;
}

export interface BeamSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  width: number;
  damage: number;
  tickTimer: number;
  color: string;
  kind: BeamKind;
  seed: number;
}

export interface SentryTurret {
  x: number;
  y: number;
  aimAngle: number;
  life: number;
  maxLife: number;
  fireTimer: number;
  burstLeft: number;
  burstTimer: number;
  rocketTimer: number;
  shieldTimer: number;
  muzzleFlashTimer: number;
  recoil: number;
  range: number;
  damage: number;
  isEvolved: boolean;
  isUltimate: boolean;
  deployAnim: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: ParticleKind;
}

export interface DamageNumber {
  x: number;
  y: number;
  vy: number;
  value: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface XpGem {
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  radius: number;
  tier: number;
  magnetized: boolean;
  bobPhase: number;
}

export interface SupplyCrate {
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  orbHitTimer: number;
}

export interface Pickup {
  x: number;
  y: number;
  radius: number;
  kind: PickupKind;
  bobPhase: number;
}

export interface FireZone {
  x: number;
  y: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  tickTimer: number;
}

export interface PlayerState {
  characterId: CharacterId;
  startingWeapon: StartingWeaponId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  aimAngle: number;
  moveAngle: number;
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  baseSpeed: number;
  speed: number;
  basePickupRadius: number;
  pickupRadius: number;
  armorMultiplier: number;
  baseDamageMultiplier: number;
  damageMultiplier: number;
  baseCooldownMultiplier: number;
  cooldownMultiplier: number;
  baseProjectileSpeedMultiplier: number;
  projectileSpeedMultiplier: number;
  baseAreaMultiplier: number;
  areaMultiplier: number;
  baseBonusPierce: number;
  bonusPierce: number;
  ricochetRangeMultiplier: number;
  turretDeploySpeedMultiplier: number;
  turretDurationMultiplier: number;
  turretFireRateMultiplier: number;
  turretMaxActiveBonus: number;
  critChance: number;
  rangeMultiplier: number;
  xpMultiplier: number;
  extraUpgradeChoices: number;
  ultimateName: string | null;
  ultimateCharge: number;
  ultimateCooldownSec: number;
  missileCooldown: number;
  mortarCooldown: number;
  empCooldown: number;
  ionArcCooldown: number;
  gaussCooldown: number;
  turretCooldown: number;
  springMortarCooldown: number;
  mineCooldown: number;
  staticCoilCooldown: number;
  discCooldown: number;
  droneCooldown: number;
  flakCooldown: number;
  orbitAngle: number;
  bladeSpinAngle: number;
  orbitRadius: number;
  orbSize: number;
  ranks: UpgradeRanks;
  evolutions: EvolutionsState;
  invulnTimer: number;
  overclockTimer: number;
  walkPhase: number;
  muzzleFlashTimer: number;
  kills: number;
  gemsCollected: number;
  bonusMedals: number;
}

export interface JoystickState {
  active: boolean;
  pointerId: number;
  originX: number;
  originY: number;
  currentX: number;
  currentY: number;
  dx: number;
  dy: number;
  maxRadius: number;
}

export interface UpgradeEvolutionHint {
  evolutionId: EvolutionId;
  evolutionTitle: string;
  partnerId: BaseUpgradeId;
  partnerTitle: string;
  partnerOwned: boolean;
  prerequisitesMet: boolean;
  completesPrerequisites: boolean;
}

export interface UpgradeOption {
  id: UpgradeId;
  title: string;
  effect: string;
  category: 'Weapon' | 'Passive' | 'Evolution' | 'Supply';
  accentColor: string;
  currentRank: number;
  nextRank: number;
  maxRank: number;
  isEvolution?: boolean;
  isFallback?: boolean;
  lockedAction?: boolean;
  evolutionHint?: UpgradeEvolutionHint;
}

export interface RunMedalReward {
  combatMedals: number;
  survivalMedals: number;
  victoryBonus: number;
  baseAcquiredMedals?: number;
  modeCompletionBonus?: number;
  medalGainMultiplier: number;
  modeMultiplier: number;
  threatBonusPct: number;
  threatMultiplier: number;
  doctrineBonusPct?: number;
  bonusMedals?: number;
  totalEarned: number;
}

export interface RunCompletePayload {
  reward: RunMedalReward;
  modeId: GameModeId;
  characterId: CharacterId;
  themeId: ThemeId;
  doctrineId: TacticalDoctrineId;
  threatModifiers: ThreatModifiersState;
  timeSurvivedSec: number;
  kills: number;
  victory: boolean;
  highestWeaponName: string;
  highestWeaponLevel: number;
  highestWeaponEvolved: boolean;
}

export type MapEventType = 'signal_relay' | 'supply_convoy' | 'danger_airstrike';

export interface AirstrikeCircle {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  fuse: number;
  maxFuse: number;
}

export interface ActiveMapEvent {
  active: boolean;
  type: MapEventType;
  label: string;
  accentColor: string;
  targetX: number;
  targetY: number;
  relayRadius: number;
  relayProgress: number;
  relayTimeLeft: number;
  relaySwarmTimer: number;
  playerInsideRelay: boolean;
  convoyStartX: number;
  convoyStartY: number;
  convoyEndX: number;
  convoyEndY: number;
  convoyX: number;
  convoyY: number;
  convoyAngle: number;
  convoySpeed: number;
  convoyRadius: number;
  convoyHp: number;
  convoyMaxHp: number;
  convoyHitFlash: number;
  convoyOrbHitTimer: number;
  convoySmokeTimer: number;
  airstrikeWavesLeft: number;
  airstrikeWaveTimer: number;
  airstrikeCircles: AirstrikeCircle[];
}

export interface ThermalVent {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  eruptTimer: number;
}

export interface ZoneHazardState {
  mechanic: ThemeZoneMechanicId;
  phase: 'idle' | 'telegraph' | 'active';
  timer: number;
  maxTimer: number;
  cooldown: number;
  dirX: number;
  dirY: number;
  strength: number;
  streakTimer: number;
  playerOnIce: boolean;
  playerInSand: boolean;
  vents: ThermalVent[];
}

export interface HudEventSummary {
  type: MapEventType;
  label: string;
  accentColor: string;
  detail: string;
}

export interface ActiveBossHudSummary {
  id: BossId;
  name: string;
  nameFa: string;
  hp: number;
  maxHp: number;
  phase: number;
  maxPhases: number;
  isAerial: boolean;
  isMajor: boolean;
  accentColor: string;
  statusTag: 'none' | 'overheat' | 'stunned' | 'charging' | 'mortar';
  extraActiveCount: number;
}

export interface BossAlertSummary {
  name: string;
  nameFa: string;
  isMajor: boolean;
  accentColor: string;
}

export interface HudSnapshot {
  gameState: GameState;
  modeId: GameModeId;
  gameSpeed: 1 | 2;
  cameraZoom: CameraZoomLevel;
  characterId: CharacterId;
  themeId: ThemeId;
  doctrineId: TacticalDoctrineId;
  timeRemainingSec: number;
  timeSurvivedSec: number;
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  kills: number;
  gemsCollected: number;
  highestWeaponName: string;
  highestWeaponLevel: number;
  highestWeaponEvolved: boolean;
  ranks: UpgradeRanks;
  evolutions: EvolutionsState;
  upgradeChoices: UpgradeOption[];
  rerollsRemaining: number;
  banishesRemaining: number;
  threatModifiers: ThreatModifiersState;
  lastRunMedals: RunMedalReward | null;
  activeEvent: HudEventSummary | null;
  activeBoss: ActiveBossHudSummary | null;
  bossAlert: BossAlertSummary | null;
  ultimateName: string | null;
  ultimateChargePct: number;
  overclockSec: number;
  bonusMedals: number;
  fallbackAutoPick: FallbackChoiceId | null;
}
