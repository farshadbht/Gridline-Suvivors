/**
 * Modular Weapon, Passive & Evolution Configuration
 * ---------------------------------------------------------------------------
 * Defines all 12 auto-firing weapons, 12 paired passives, 12 Level-5 evolutions,
 * 6/6 active loadout slot caps, and rank scaling formulas in one module.
 */

export const MAX_UPGRADE_RANK = 5;
export const MAX_ACTIVE_WEAPONS = 6;
export const MAX_ACTIVE_PASSIVES = 6;

export type WeaponUpgradeId =
  | 'homing_missiles'
  | 'isotope_orbs'
  | 'mortar_shells'
  | 'emp_pulse'
  | 'gauss_slug'
  | 'sentry_turret'
  | 'spring_mortar'
  | 'toy_minefield'
  | 'static_coil'
  | 'ricochet_disc'
  | 'recon_drone'
  | 'confetti_flak';

export type PassiveUpgradeId =
  | 'combat_boots'
  | 'radar_magnet'
  | 'reactive_plating'
  | 'capacitor_coil'
  | 'gyro_stabilizer'
  | 'targeting_optics'
  | 'ammo_crate'
  | 'blast_fuse'
  | 'overclock_chip'
  | 'rubber_bumper'
  | 'wing_battery'
  | 'brass_powder';

export type BaseUpgradeId = WeaponUpgradeId | PassiveUpgradeId;

export type EvolutionId =
  | 'swarm_barrage'
  | 'plasma_sawblades'
  | 'carpet_bombing'
  | 'ion_storm'
  | 'railgun_lance'
  | 'autonomous_bastion'
  | 'cluster_jackbox'
  | 'seismic_carpet'
  | 'tesla_overdrive'
  | 'hyper_spinner'
  | 'sky_squadron'
  | 'party_broadside';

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

export interface SpringMortarWeaponStats {
  count: number;
  interval: number;
  splashRadius: number;
  damage: number;
  clusterCount: number;
}

export interface ToyMineWeaponStats {
  count: number;
  interval: number;
  splashRadius: number;
  damage: number;
  life: number;
  triggerRadius: number;
}

export interface StaticCoilWeaponStats {
  interval: number;
  damage: number;
  chainCount: number;
  chainRange: number;
}

export interface RicochetDiscWeaponStats {
  count: number;
  interval: number;
  damage: number;
  speed: number;
  bounces: number;
}

export interface ReconDroneWeaponStats {
  droneCount: number;
  interval: number;
  damage: number;
  speed: number;
  range: number;
}

export interface ConfettiFlakWeaponStats {
  pellets: number;
  interval: number;
  damage: number;
  speed: number;
  spreadRad: number;
  range: number;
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
  {
    id: 'cluster_jackbox',
    title: 'Jack-in-the-Box Barrage',
    weaponKey: 'spring_mortar',
    passiveKey: 'ammo_crate',
    effect: 'Evolved! Bouncing spring-shells burst into mini cluster bombs and burn zones.',
  },
  {
    id: 'seismic_carpet',
    title: 'Seismic Mine Ring',
    weaponKey: 'toy_minefield',
    passiveKey: 'blast_fuse',
    effect: 'Evolved! Deploys a perimeter ring of high-yield mines leaving scorched ground.',
  },
  {
    id: 'tesla_overdrive',
    title: 'Tesla Overdrive',
    weaponKey: 'static_coil',
    passiveKey: 'overclock_chip',
    effect: 'Evolved! Rapid hyper-voltage arcs leap through whole squads ignoring walls.',
  },
  {
    id: 'hyper_spinner',
    title: 'Hyper-Bounce Chakram',
    weaponKey: 'ricochet_disc',
    passiveKey: 'rubber_bumper',
    effect: 'Evolved! Fires blazing twin chakrams that ricochet rapidly between visible foes.',
  },
  {
    id: 'sky_squadron',
    title: 'Ace Paperclip Wing',
    weaponKey: 'recon_drone',
    passiveKey: 'wing_battery',
    effect: 'Evolved! Three orbiting air drones unleash rapid darts bypassing all cliffs.',
  },
  {
    id: 'party_broadside',
    title: 'Grand Broadside',
    weaponKey: 'confetti_flak',
    passiveKey: 'brass_powder',
    effect: 'Evolved! Wide roaring broadside volley of explosive brass flak pellets.',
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
    id: 'spring_mortar',
    title: 'Spring-Loaded Mortar',
    category: 'Weapon',
    accentColor: '#FACC15',
    newEffect: 'Lobs high-arc spring shells over cliffs into enemy clusters.',
    rankEffect: 'More shells, wider blast radius, and stronger spring blast.',
  },
  {
    id: 'toy_minefield',
    title: 'Pop-Up Minefield',
    category: 'Weapon',
    accentColor: '#FB923C',
    newEffect: 'Deploys proximity mines on walkable ground that blast pursuing foes.',
    rankEffect: 'Drops more mines with larger blast zones and higher damage.',
  },
  {
    id: 'static_coil',
    title: 'Static Arc Coil',
    category: 'Weapon',
    accentColor: '#C084FC',
    newEffect: 'Zaps nearby enemies with chain lightning that arcs over cliffs.',
    rankEffect: 'More lightning jumps, longer range, and faster zaps.',
  },
  {
    id: 'ricochet_disc',
    title: 'Ricochet Toy Disc',
    category: 'Weapon',
    accentColor: '#38BDF8',
    newEffect: 'Hurls spinning toy discs that bounce between visible enemies.',
    rankEffect: 'Extra discs, more bounces, and faster return speed.',
  },
  {
    id: 'recon_drone',
    title: 'Paperclip Recon Drone',
    category: 'Weapon',
    accentColor: '#60A5FA',
    newEffect: 'Airborne paperclip drone fires darts over cliffs and ignores cover.',
    rankEffect: 'Adds wingman drones with faster fire rate and heavier darts.',
  },
  {
    id: 'confetti_flak',
    title: 'Toy-Box Flak Cannon',
    category: 'Weapon',
    accentColor: '#FB7185',
    newEffect: 'Blasts a tight cone of whistling brass flak pellets at visible foes.',
    rankEffect: 'More pellets per blast, higher damage, and faster reload.',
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
  {
    id: 'ammo_crate',
    title: 'Supply Satchel',
    category: 'Passive',
    accentColor: '#EAB308',
    newEffect: '+10% Weapon Damage & +6% Weapon Area per rank.',
    rankEffect: '+10% Weapon Damage & +6% Weapon Area.',
  },
  {
    id: 'blast_fuse',
    title: 'Quick-Fuse Primer',
    category: 'Passive',
    accentColor: '#F97316',
    newEffect: '+10% Weapon Area & +8% Cooldown Speed per rank.',
    rankEffect: '+10% Weapon Area & +8% Cooldown Speed.',
  },
  {
    id: 'overclock_chip',
    title: 'Overclock Chip',
    category: 'Passive',
    accentColor: '#A855F7',
    newEffect: '+6% Crit Chance & +7% Cooldown Speed per rank.',
    rankEffect: '+6% Crit Chance & +7% Cooldown Speed.',
  },
  {
    id: 'rubber_bumper',
    title: 'Rubber Bumper',
    category: 'Passive',
    accentColor: '#2DD4BF',
    newEffect: '+12% Projectile Speed & +8% Weapon Damage per rank.',
    rankEffect: '+12% Projectile Speed & +8% Weapon Damage.',
  },
  {
    id: 'wing_battery',
    title: 'Air-Cell Battery',
    category: 'Passive',
    accentColor: '#60A5FA',
    newEffect: '+10% Move Speed & +10% Weapon Range per rank.',
    rankEffect: '+10% Move Speed & +10% Weapon Range.',
  },
  {
    id: 'brass_powder',
    title: 'Brass Powder Keg',
    category: 'Passive',
    accentColor: '#F43F5E',
    newEffect: '+10% Weapon Damage & +5% Crit Chance per rank.',
    rankEffect: '+10% Weapon Damage & +5% Crit Chance.',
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

export function getSpringMortarStats(rank: number, evolved: boolean): SpringMortarWeaponStats {
  if (evolved) {
    return {
      count: 3,
      interval: 0.95,
      splashRadius: 82,
      damage: 42,
      clusterCount: 3,
    };
  }
  return {
    count: rank >= 4 ? 2 : 1,
    interval: Math.max(0.88, 1.38 - (rank - 1) * 0.11),
    splashRadius: 52 + (rank - 1) * 9,
    damage: 20 + (rank - 1) * 8,
    clusterCount: 0,
  };
}

export function getToyMineStats(rank: number, evolved: boolean): ToyMineWeaponStats {
  if (evolved) {
    return {
      count: 4,
      interval: 1.65,
      splashRadius: 104,
      damage: 62,
      life: 16.0,
      triggerRadius: 50,
    };
  }
  return {
    count: rank >= 5 ? 3 : rank >= 3 ? 2 : 1,
    interval: Math.max(1.25, 2.15 - (rank - 1) * 0.2),
    splashRadius: 62 + (rank - 1) * 10,
    damage: 28 + (rank - 1) * 10,
    life: 12.0 + (rank - 1) * 1.2,
    triggerRadius: 38 + (rank - 1) * 2,
  };
}

export function getStaticCoilStats(rank: number, evolved: boolean): StaticCoilWeaponStats {
  if (evolved) {
    return {
      interval: 0.42,
      damage: 34,
      chainCount: 6,
      chainRange: 340,
    };
  }
  return {
    interval: Math.max(0.58, 1.08 - (rank - 1) * 0.11),
    damage: 14 + (rank - 1) * 5,
    chainCount: 1 + rank,
    chainRange: 210 + (rank - 1) * 24,
  };
}

export function getRicochetDiscStats(rank: number, evolved: boolean): RicochetDiscWeaponStats {
  if (evolved) {
    return {
      count: 2,
      interval: 0.46,
      damage: 38,
      speed: 690,
      bounces: 6,
    };
  }
  return {
    count: rank >= 4 ? 2 : 1,
    interval: Math.max(0.54, 0.94 - (rank - 1) * 0.09),
    damage: 16 + (rank - 1) * 5,
    speed: 480 + (rank - 1) * 28,
    bounces: 2 + rank,
  };
}

export function getReconDroneStats(rank: number, evolved: boolean): ReconDroneWeaponStats {
  if (evolved) {
    return {
      droneCount: 3,
      interval: 0.3,
      damage: 28,
      speed: 650,
      range: 460,
    };
  }
  return {
    droneCount: rank >= 5 ? 3 : rank >= 3 ? 2 : 1,
    interval: Math.max(0.36, 0.68 - (rank - 1) * 0.075),
    damage: 12 + (rank - 1) * 4,
    speed: 520 + (rank - 1) * 20,
    range: 340 + (rank - 1) * 24,
  };
}

export function getConfettiFlakStats(rank: number, evolved: boolean): ConfettiFlakWeaponStats {
  if (evolved) {
    return {
      pellets: 9,
      interval: 0.66,
      damage: 24,
      speed: 680,
      spreadRad: 0.64,
      range: 330,
    };
  }
  return {
    pellets: 3 + rank,
    interval: Math.max(0.72, 1.18 - (rank - 1) * 0.1),
    damage: 10 + (rank - 1) * 3,
    speed: 560 + (rank - 1) * 20,
    spreadRad: 0.42 + (rank - 1) * 0.035,
    range: 255 + (rank - 1) * 16,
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
