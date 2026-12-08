/**
 * Modular Weapon, Passive & Evolution Configuration
 * ---------------------------------------------------------------------------
 * Defines all auto-firing weapons, passives, weapon evolutions, and rank
 * scaling formulas in one standalone module.
 */

export const MAX_UPGRADE_RANK = 5;

export type WeaponUpgradeId =
  | 'homing_missiles'
  | 'isotope_orbs'
  | 'mortar_shells'
  | 'emp_pulse';

export type PassiveUpgradeId =
  | 'combat_boots'
  | 'radar_magnet'
  | 'reactive_plating';

export type BaseUpgradeId = WeaponUpgradeId | PassiveUpgradeId;

export type EvolutionId = 'swarm_barrage' | 'plasma_sawblades' | 'carpet_bombing';

export type UpgradeId = BaseUpgradeId | EvolutionId | 'supply_drop';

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
    id: 'combat_boots',
    title: 'Combat Boots',
    category: 'Passive',
    accentColor: '#10B981',
    newEffect: '+12% movement speed per rank.',
    rankEffect: '+12% movement speed.',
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
    id: 'reactive_plating',
    title: 'Reactive Plating',
    category: 'Passive',
    accentColor: '#FB7185',
    newEffect: '+15 Max HP and restores 20% HP on pickup.',
    rankEffect: '+15 Max HP and restores 20% HP.',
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

export function getEmpStats(rank: number): EmpWeaponStats {
  return {
    interval: Math.max(1.9, 3.8 - (rank - 1) * 0.45),
    radius: 108 + (rank - 1) * 22,
    damage: 18 + (rank - 1) * 7,
    stunDuration: 0.75 + (rank - 1) * 0.16,
  };
}

export const UPGRADE_BY_ID: Record<BaseUpgradeId, UpgradePoolEntry> = UPGRADE_POOL.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BaseUpgradeId, UpgradePoolEntry>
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

