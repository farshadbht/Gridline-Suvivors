export type GameState =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_UP'
  | 'VICTORY'
  | 'GAME_OVER';

export type CharacterId = 'supreme_leader' | 'field_marshal' | 'nuclear_scientist';

export type WeaponKind = 'homing_missile' | 'mortar' | 'isotope_orb';

export type UpgradeId =
  | 'homing_missiles'
  | 'isotope_orbs'
  | 'mortar_shells'
  | 'emp_pulse'
  | 'combat_boots'
  | 'radar_magnet'
  | 'reactive_plating'
  | 'supply_drop';

export interface UpgradeRanks {
  homing_missiles: number;
  isotope_orbs: number;
  mortar_shells: number;
  emp_pulse: number;
  combat_boots: number;
  radar_magnet: number;
  reactive_plating: number;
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
  // Fighter Jet Boss state machine fields (zero-GC)
  bossState: number; // 0 = circle arena, 1 = telegraph lane, 2 = swoop bombing run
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

export interface PlayerState {
  characterId: CharacterId;
  weaponKind: WeaponKind;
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
  cooldownMultiplier: number;
  projectileSpeedMultiplier: number;
  missileCooldown: number;
  mortarCooldown: number;
  empCooldown: number;
  orbitAngle: number;
  orbitRadius: number;
  orbSize: number;
  ranks: UpgradeRanks;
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

export interface UpgradeOption {
  id: UpgradeId;
  title: string;
  effect: string;
  category: 'Weapon' | 'Passive' | 'Supply';
  accentColor: string;
  currentRank: number;
  nextRank: number;
  maxRank: number;
}

export interface HudSnapshot {
  gameState: GameState;
  characterId: CharacterId;
  timeRemainingSec: number;
  timeSurvivedSec: number;
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  kills: number;
  gemsCollected: number;
  upgradeChoices: UpgradeOption[];
}
