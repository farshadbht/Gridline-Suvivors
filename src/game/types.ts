import type { CharacterId, StartingWeaponId } from '../config/characters';
import type { GameModeId } from '../config/modes';
import type { ThemeId } from '../config/themes';
import type { ThreatModifierId, ThreatModifiersState } from '../config/threats';
import type { BaseUpgradeId, EvolutionId, UpgradeId } from '../config/weapons';

export type {
  BaseUpgradeId,
  CharacterId,
  EvolutionId,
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

export interface UpgradeRanks {
  homing_missiles: number;
  isotope_orbs: number;
  mortar_shells: number;
  emp_pulse: number;
  combat_boots: number;
  radar_magnet: number;
  reactive_plating: number;
}

export interface EvolutionsState {
  swarm_barrage: boolean;
  plasma_sawblades: boolean;
  carpet_bombing: boolean;
}

export const enum EnemyKind {
  TROOPER = 0,
  DRONE = 1,
  JUGGERNAUT = 2,
  BOSS_JET = 3,
}

export const enum MissileKind {
  HOMING = 0,
  MORTAR = 1,
}

export const enum ParticleKind {
  SPARK = 0,
  RING = 1,
  SMOKE = 2,
  EMP_RING = 3,
}

export const enum PickupKind {
  MEDKIT = 0,
  SUPER_MAGNET = 1,
  TACTICAL_NUKE = 2,
  BOSS_DROP = 3,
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
  damageMultiplier: number;
  cooldownMultiplier: number;
  projectileSpeedMultiplier: number;
  areaMultiplier: number;
  xpMultiplier: number;
  extraUpgradeChoices: number;
  missileCooldown: number;
  mortarCooldown: number;
  empCooldown: number;
  orbitAngle: number;
  bladeSpinAngle: number;
  orbitRadius: number;
  orbSize: number;
  ranks: UpgradeRanks;
  evolutions: EvolutionsState;
  invulnTimer: number;
  walkPhase: number;
  muzzleFlashTimer: number;
  kills: number;
  gemsCollected: number;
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
  evolutionHint?: UpgradeEvolutionHint;
}

export interface RunMedalReward {
  combatMedals: number;
  survivalMedals: number;
  victoryBonus: number;
  medalGainMultiplier: number;
  modeMultiplier: number;
  threatBonusPct: number;
  threatMultiplier: number;
  totalEarned: number;
}

export interface RunCompletePayload {
  reward: RunMedalReward;
  modeId: GameModeId;
  characterId: CharacterId;
  themeId: ThemeId;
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

export interface HudEventSummary {
  type: MapEventType;
  label: string;
  accentColor: string;
  detail: string;
}

export interface HudSnapshot {
  gameState: GameState;
  modeId: GameModeId;
  gameSpeed: 1 | 2;
  cameraZoom: CameraZoomLevel;
  characterId: CharacterId;
  themeId: ThemeId;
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
  upgradeChoices: UpgradeOption[];
  rerollsRemaining: number;
  banishesRemaining: number;
  threatModifiers: ThreatModifiersState;
  lastRunMedals: RunMedalReward | null;
  activeEvent: HudEventSummary | null;
}
