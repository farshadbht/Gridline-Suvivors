/**
 * Modular Weapon, Passive & Evolution Configuration
 * ---------------------------------------------------------------------------
 * Defines all 6 auto-firing weapons, 6 paired passives, 6 Level-5 evolutions,
 * and rank scaling formulas in one standalone module.
 */

export const MAX_UPGRADE_RANK = 5;

export type WeaponUpgradeId =
  | 'homing_missiles'
  | 'isotope_orbs'
  | 'mortar_shells'
  | 'emp_pulse'
  | 'gauss_slug'
  | 'sentry_turret';

export type PassiveUpgradeId =
  | 'combat_boots'
  | 'radar_magnet'
  | 'reactive_plating'
  | 'capacitor_coil'
  | 'gyro_stabilizer'
  | 'targeting_optics';

export type BaseUpgradeId = WeaponUpgradeId | PassiveUpgradeId;

export type EvolutionId =
  | 'swarm_barrage'
  | 'plasma_sawblades'
  | 'carpet_bombing'
  | 'ion_storm'
  | 'railgun_lance'
  | 'autonomous_bastion';

export type FallbackChoiceId = 'supply_drop' | 'bonus_medals';

export type UpgradeId = BaseUpgradeId | EvolutionId | FallbackChoiceId;

export interface UpgradePoolEntry {
  id: BaseUpgradeId;
  title: string;
  category: 'Weapon' | 'Passive';
  accentColor: string;
  newEffect: string;
  rankEffect: string;
}

export interface EvolutionConfig {
  id: EvolutionId;
  title: string;
  weaponKey: WeaponUpgradeId;
  passiveKey: PassiveUpgradeId;
  effect: string;
}

export interface MissileWeaponStats {
  count: number;
  interval: number;
  damage: number;
  speed: number;
}

export interface OrbWeaponStats {
  count: number;
  spinSpeed: number;
  damage: number;
  knockback: number;
  hitCooldown: number;
}

export interface MortarWeaponStats {
  count: number;
  interval: number;
  splashRadius: number;
  damage: number;
}

export interface EmpWeaponStats {
  interval: number;
  radius: number;
  damage: number;
  stunDuration: number;
  chainCount: number;
  chainInterval: number;
  chainDamage: number;
  chainRange: number;
}

export interface GaussWeaponStats {
  count: number;
  interval: number;
  damage: number;
  speed: number;
  bounces: number;
  pierce: number;
}

export interface TurretWeaponStats {
  maxActive: number;
  deployInterval: number;
  duration: number;
  fireInterval: number;
  burstCount: number;
  damage: number;
  range: number;
  rocketInterval: number;
  shieldInterval: number;
}

export const EVOLUTION_POOL: EvolutionConfig[] = [
  {
    id: 'swarm_barrage',
    title: 'Swarm Barrage',
    weaponKey: 'homing_missiles',
    passiveKey: 'radar_magnet',
    effect: 'Evolved! Fires continuous streams of high-speed golden micro-missiles.',
  },
  {
    id: 'plasma_sawblades',
    title: 'Plasma Sawblades',
    weaponKey: 'isotope_orbs',
    passiveKey: 'combat_boots',
    effect: 'Evolved! Permanent fast-spinning energy blades with wider orbit radius.',
  },
  {
    id: 'carpet_bombing',
    title: 'Carpet Bombing',
    weaponKey: 'mortar_shells',
    passiveKey: 'reactive_plating',
    effect: 'Evolved! Rapid multi-shell cluster strikes leaving lingering fire zones.',
  },
  {
    id: 'ion_storm',
    title: 'Ion Storm Generator',
    weaponKey: 'emp_pulse',
    passiveKey: 'capacitor_coil',
    effect: 'Evolved! Continuous chain-lightning arcs plus wider high-voltage stun pulses.',
  },
  {
    id: 'railgun_lance',
    title: 'Railgun Lance',
    weaponKey: 'gauss_slug',
    passiveKey: 'gyro_stabilizer',
    effect: 'Evolved! Piercing beam-slugs leave electrified ground trails and split on impact.',
  },
  {
    id: 'autonomous_bastion',
    title: 'Autonomous Bastion',
    weaponKey: 'sentry_turret',
    passiveKey: 'targeting_optics',
    effect: 'Evolved! Long-lived twin-barrel heavy turrets with micro-rockets & shield pulses.',
  },
];

export const UPGRADE_POOL: UpgradePoolEntry[] = [
  {
    id: 'homing_missiles',
    title: 'Homing Micro-Missiles',
    category: 'Weapon',
    accentColor: '#F43F5E',
    newEffect: 'Fires mini rockets with smoke trails at nearest enemies.',
    rankEffect: '+1 missile per volley and faster reload speed.',
  },
  {
    id: 'isotope_orbs',
    title: 'Orbiting Isotope Orbs',
    category: 'Weapon',
    accentColor: '#22C55E',
    newEffect: 'Glowing green spheres orbit you and knock back foes.',
    rankEffect: '+1 orbiting sphere and faster rotation speed.',
  },
  {
    id: 'mortar_shells',
    title: 'Tactical Mortar Shells',
    category: 'Weapon',
    accentColor: '#F59E0B',
    newEffect: 'Lobs shells to nearby spots creating AoE blast rings.',
    rankEffect: 'Larger blast radius and heavier explosion damage.',
  },
  {
    id: 'emp_pulse',
    title: 'EMP Shockwave Pulse',
    category: 'Weapon',
    accentColor: '#38BDF8',
    newEffect: 'Emits an electric ring that damages and stuns foes.',
    rankEffect: 'Wider shockwave ring, longer stun, faster recharge.',
  },
  {
    id: 'gauss_slug',
    title: 'Ricochet Gauss Slug',
    category: 'Weapon',
    accentColor: '#22D3EE',
    newEffect: 'Fires high-velocity kinetic darts that bounce between targets.',
    rankEffect: '+1 bounce/dart scaling, faster velocity & heavier kinetic hit.',
  },
  {
    id: 'sentry_turret',
    title: 'Deployable Sentry Turret',
    category: 'Weapon',
    accentColor: '#34D399',
    newEffect: 'Drops self-targeting auto-turrets firing rapid kinetic bursts.',
    rankEffect: 'More active turrets, longer uptime, and faster burst fire.',
  },
  {
    id: 'radar_magnet',
    title: 'Radar Magnet',
    category: 'Passive',
    accentColor: '#0EA5E9',
    newEffect: '+25% XP gem pickup radius per rank.',
    rankEffect: '+25% XP gem pickup radius.',
  },
  {
    id: 'combat_boots',
    title: 'Combat Boots',
    category: 'Passive',
    accentColor: '#10B981',
    newEffect: '+12% movement speed per rank.',
    rankEffect: '+12% movement speed.',
  },
  {
    id: 'reactive_plating',
    title: 'Reactive Plating',
    category: 'Passive',
    accentColor: '#FB7185',
    newEffect: '+15 Max HP and restores 20% HP on pickup.',
    rankEffect: '+15 Max HP and restores 20% HP.',
  },
  {
    id: 'capacitor_coil',
    title: 'Capacitor Coil',
    category: 'Passive',
    accentColor: '#06B6D4',
    newEffect: '+7% Cooldown Speed & +8% Weapon Area per rank.',
    rankEffect: '+7% Cooldown Speed & +8% Weapon Area.',
  },
  {
    id: 'gyro_stabilizer',
    title: 'Gyro Stabilizer',
    category: 'Passive',
    accentColor: '#38BDF8',
    newEffect: '+12% Projectile Speed & +1 Pierce/Bounce per rank.',
    rankEffect: '+12% Projectile Speed & +1 Pierce/Bounce.',
  },
  {
    id: 'targeting_optics',
    title: 'Targeting Optics',
    category: 'Passive',
    accentColor: '#A855F7',
    newEffect: '+7% Crit Chance (1.75x DMG) & +10% Weapon Range per rank.',
    rankEffect: '+7% Crit Chance & +10% Weapon Range.',
  },
];

export function getMissileStats(rank: number, evolved: boolean): MissileWeaponStats {
  if (evolved) {
    return {
      count: 2,
      interval: 0.14,
      damage: 32,
      speed: 640,
    };
  }
  return {
    count: rank,
    interval: Math.max(0.32, 0.72 - (rank - 1) * 0.095),
    damage: 14 + (rank - 1) * 4,
    speed: 430,
  };
}

export function getOrbStats(rank: number, evolved: boolean): OrbWeaponStats {
  if (evolved) {
    return {
      count: 5,
      spinSpeed: 6.2,
      damage: 36,
      knockback: 30,
      hitCooldown: 0.16,
    };
  }
  return {
    count: rank + 1,
    spinSpeed: 2.8 + (rank - 1) * 0.55,
    damage: 15 + (rank - 1) * 5,
    knockback: 16 + (rank - 1) * 3,
    hitCooldown: 0.3,
  };
}

export function getMortarStats(rank: number, evolved: boolean): MortarWeaponStats {
  if (evolved) {
    return {
      count: 4,
      interval: 0.62,
      splashRadius: 96,
      damage: 54,
    };
  }
  return {
    count: rank >= 4 ? 2 : 1,
    interval: Math.max(0.72, 1.15 - (rank - 1) * 0.09),
    splashRadius: 58 + (rank - 1) * 15,
    damage: 24 + (rank - 1) * 11,
  };
}

export function getEmpStats(rank: number, evolved = false): EmpWeaponStats {
  if (evolved) {
    return {
      interval: 1.75,
      radius: 196,
      damage: 40,
      stunDuration: 1.45,
      chainCount: 4,
      chainInterval: 0.26,
      chainDamage: 26,
      chainRange: 320,
    };
  }
  return {
    interval: Math.max(1.9, 3.8 - (rank - 1) * 0.45),
    radius: 108 + (rank - 1) * 22,
    damage: 18 + (rank - 1) * 7,
    stunDuration: 0.75 + (rank - 1) * 0.16,
    chainCount: 0,
    chainInterval: 0,
    chainDamage: 0,
    chainRange: 0,
  };
}

export function getGaussStats(rank: number, evolved: boolean): GaussWeaponStats {
  if (evolved) {
    return {
      count: 2,
      interval: 0.62,
      damage: 46,
      speed: 1040,
      bounces: 0,
      pierce: 5,
    };
  }
  return {
    count: rank >= 5 ? 3 : rank >= 3 ? 2 : 1,
    interval: Math.max(0.56, 1.05 - (rank - 1) * 0.115),
    damage: 18 + (rank - 1) * 6,
    speed: 680 + (rank - 1) * 40,
    bounces: 1 + Math.floor(rank / 2),
    pierce: 0,
  };
}

export function getTurretStats(rank: number, evolved: boolean): TurretWeaponStats {
  if (evolved) {
    return {
      maxActive: 3,
      deployInterval: 4.2,
      duration: 24.0,
      fireInterval: 0.34,
      burstCount: 2,
      damage: 22,
      range: 410,
      rocketInterval: 1.55,
      shieldInterval: 2.2,
    };
  }
  return {
    maxActive: rank >= 4 ? 3 : rank >= 2 ? 2 : 1,
    deployInterval: Math.max(3.3, 5.6 - (rank - 1) * 0.55),
    duration: 8.5 + (rank - 1) * 1.25,
    fireInterval: Math.max(0.5, 0.9 - (rank - 1) * 0.085),
    burstCount: rank >= 3 ? 4 : 3,
    damage: 10 + (rank - 1) * 4,
    range: 280 + (rank - 1) * 28,
    rocketInterval: 0,
    shieldInterval: 0,
  };
}

export const UPGRADE_BY_ID: Record<BaseUpgradeId, UpgradePoolEntry> = UPGRADE_POOL.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BaseUpgradeId, UpgradePoolEntry>
);

export const EVOLUTION_BY_ID: Record<EvolutionId, EvolutionConfig> = EVOLUTION_POOL.reduce(
  (acc, evo) => {
    acc[evo.id] = evo;
    return acc;
  },
  {} as Record<EvolutionId, EvolutionConfig>
);

export const EVOLUTION_BY_WEAPON: Partial<Record<WeaponUpgradeId, EvolutionConfig>> =
  EVOLUTION_POOL.reduce(
    (acc, evo) => {
      acc[evo.weaponKey] = evo;
      return acc;
    },
    {} as Partial<Record<WeaponUpgradeId, EvolutionConfig>>
  );

export const EVOLUTION_BY_PASSIVE: Partial<Record<PassiveUpgradeId, EvolutionConfig>> =
  EVOLUTION_POOL.reduce(
    (acc, evo) => {
      acc[evo.passiveKey] = evo;
      return acc;
    },
    {} as Partial<Record<PassiveUpgradeId, EvolutionConfig>>
  );

export function isEvolutionId(id: UpgradeId): id is EvolutionId {
  return id in EVOLUTION_BY_ID;
}

export function isFallbackUpgradeId(id: UpgradeId): id is FallbackChoiceId {
  return id === 'supply_drop' || id === 'bonus_medals';
}
