/**
 * Modular Character Configuration
 * ---------------------------------------------------------------------------
 * How to add a new playable character in ~10 lines:
 * 1. Add your character key to the `CharacterId` union type below.
 * 2. Add a new entry to `CHARACTER_CONFIGS` matching `CharacterConfig`:
 *      my_hero: {
 *        id: 'my_hero',
 *        name: 'Sgt. Toybox',
 *        weaponName: 'Tactical Mortar Shells',
 *        startingWeapon: 'mortar_shells',
 *        statSummary: '+20% Max HP · +15% Area',
 *        accentColor: '#38BDF8',
 *        unlockMedals: 0,
 *        stats: { maxHp: 125, speed: 190, pickupRadius: 88, armorMultiplier: 1.0,
 *                 cooldownMultiplier: 1.0, projectileSpeedMultiplier: 1.0,
 *                 areaMultiplier: 1.15, xpMultiplier: 1.0, extraUpgradeChoices: 0 },
 *      },
 * 3. Add its vector portrait to `src/components/CharacterIcon.tsx` and
 *    top-down sprite branch in `src/game/renderer.ts`.
 */

import type { MilestoneId } from './milestones';

export type CharacterId =
  | 'supreme_leader'
  | 'field_marshal'
  | 'nuclear_scientist'
  | 'admiral'
  | 'logistics_chief'
  | 'artillery_ace'
  | 'cyber_commando'
  | 'ballistics_engineer'
  | 'fortification_officer';

export type StartingWeaponId =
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

export interface CharacterStatsConfig {
  maxHp: number;
  speed: number;
  pickupRadius: number;
  /** Lower is stronger: 0.85 = 15% damage reduction */
  armorMultiplier: number;
  /** Lower is faster: 0.85 = 15% cooldown reduction */
  cooldownMultiplier: number;
  projectileSpeedMultiplier: number;
  /** Scales AoE blast radii, EMP wave radius, and orb orbit radius */
  areaMultiplier: number;
  /** Scales XP gained from gems */
  xpMultiplier: number;
  /** Extra Level-Up upgrade cards shown (0 = 3 cards, 1 = 4 cards) */
  extraUpgradeChoices: number;
  /** Optional innate projectile pierce & bounce bonus */
  bonusPierce?: number;
  /** Optional ricochet target-acquisition range multiplier */
  ricochetRangeMultiplier?: number;
  /** Optional deploy cadence multiplier for Sentry Turrets (lower = faster) */
  turretDeploySpeedMultiplier?: number;
  /** Optional active uptime multiplier for Sentry Turrets */
  turretDurationMultiplier?: number;
  /** Optional fire-rate multiplier for Sentry Turrets (lower = faster) */
  turretFireRateMultiplier?: number;
  /** Optional bonus active regular turret capacity */
  turretMaxActiveBonus?: number;
}

export interface CharacterUltimateConfig {
  name: string;
  description: string;
  cooldownSec: number;
}

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  weaponName: string;
  startingWeapon: StartingWeaponId;
  statSummary: string;
  accentColor: string;
  /** Lifetime Tactical Medals required to unlock (0 = unlocked from start) */
  unlockMedals: number;
  /** Optional milestone required in Unlocks before selecting this operative */
  unlockMilestoneId?: MilestoneId;
  /** Optional active Signature Ultimate ability */
  ultimate?: CharacterUltimateConfig;
  stats: CharacterStatsConfig;
}

export const CHARACTERS: Record<CharacterId, CharacterConfig> = {
  supreme_leader: {
    id: 'supreme_leader',
    name: 'Generalissimo Plastic',
    weaponName: 'Homing Micro-Missiles',
    startingWeapon: 'homing_missiles',
    statSummary: 'High Max HP · +20% XP Magnet',
    accentColor: '#F43F5E',
    unlockMedals: 0,
    stats: {
      maxHp: 140,
      speed: 185,
      pickupRadius: 106,
      armorMultiplier: 1.0,
      cooldownMultiplier: 1.0,
      projectileSpeedMultiplier: 1.0,
      areaMultiplier: 1.0,
      xpMultiplier: 1.0,
      extraUpgradeChoices: 0,
    },
  },
  field_marshal: {
    id: 'field_marshal',
    name: 'Sgt. Tinplate',
    weaponName: 'Tactical Mortar Shells',
    startingWeapon: 'mortar_shells',
    statSummary: '+15% Armor · +15% Proj. Speed',
    accentColor: '#F59E0B',
    unlockMedals: 100,
    stats: {
      maxHp: 110,
      speed: 180,
      pickupRadius: 88,
      armorMultiplier: 0.85,
      cooldownMultiplier: 1.0,
      projectileSpeedMultiplier: 1.15,
      areaMultiplier: 1.0,
      xpMultiplier: 1.0,
      extraUpgradeChoices: 0,
    },
  },
  nuclear_scientist: {
    id: 'nuclear_scientist',
    name: 'Prof. Sparkplug',
    weaponName: 'Orbiting Isotope Orbs',
    startingWeapon: 'isotope_orbs',
    statSummary: '+20% Move Speed · +15% Cooldown',
    accentColor: '#22C55E',
    unlockMedals: 250,
    stats: {
      maxHp: 100,
      speed: 222,
      pickupRadius: 88,
      armorMultiplier: 1.0,
      cooldownMultiplier: 0.85,
      projectileSpeedMultiplier: 1.0,
      areaMultiplier: 1.0,
      xpMultiplier: 1.0,
      extraUpgradeChoices: 0,
    },
  },
  admiral: {
    id: 'admiral',
    name: 'Commodore Tubboat',
    weaponName: 'EMP Shockwave Pulse',
    startingWeapon: 'emp_pulse',
    statSummary: '+25% Area of Effect Radius',
    accentColor: '#38BDF8',
    unlockMedals: 0,
    stats: {
      maxHp: 120,
      speed: 185,
      pickupRadius: 90,
      armorMultiplier: 1.0,
      cooldownMultiplier: 1.0,
      projectileSpeedMultiplier: 1.0,
      areaMultiplier: 1.25,
      xpMultiplier: 1.0,
      extraUpgradeChoices: 0,
    },
  },
  logistics_chief: {
    id: 'logistics_chief',
    name: 'Quartermaster Crate',
    weaponName: 'Spring-Loaded Mortar',
    startingWeapon: 'spring_mortar',
    statSummary: '+30% XP Gain · +1 Level Choice',
    accentColor: '#FACC15',
    unlockMedals: 0,
    stats: {
      maxHp: 115,
      speed: 192,
      pickupRadius: 92,
      armorMultiplier: 1.0,
      cooldownMultiplier: 1.0,
      projectileSpeedMultiplier: 1.0,
      areaMultiplier: 1.0,
      xpMultiplier: 1.3,
      extraUpgradeChoices: 1,
    },
  },
  artillery_ace: {
    id: 'artillery_ace',
    name: 'Capt. Triggerfinger',
    weaponName: 'Pop-Up Minefield',
    startingWeapon: 'toy_minefield',
    statSummary: '+20% Area · +15% Cooldown',
    accentColor: '#FB923C',
    unlockMedals: 0,
    unlockMilestoneId: 'veteran_slayer',
    stats: {
      maxHp: 120,
      speed: 186,
      pickupRadius: 90,
      armorMultiplier: 0.95,
      cooldownMultiplier: 0.85,
      projectileSpeedMultiplier: 1.05,
      areaMultiplier: 1.2,
      xpMultiplier: 1.0,
      extraUpgradeChoices: 0,
    },
  },
  cyber_commando: {
    id: 'cyber_commando',
    name: 'Lt. Glitchbyte',
    weaponName: 'Static Arc Coil',
    startingWeapon: 'static_coil',
    statSummary: '+15% Speed · +15% Armor · +15% CD',
    accentColor: '#C084FC',
    unlockMedals: 0,
    unlockMilestoneId: 'iron_will',
    stats: {
      maxHp: 130,
      speed: 212,
      pickupRadius: 96,
      armorMultiplier: 0.85,
      cooldownMultiplier: 0.85,
      projectileSpeedMultiplier: 1.1,
      areaMultiplier: 1.1,
      xpMultiplier: 1.05,
      extraUpgradeChoices: 0,
    },
  },
  ballistics_engineer: {
    id: 'ballistics_engineer',
    name: 'Eng. Ricochet',
    weaponName: 'Ricochet Gauss Slug',
    startingWeapon: 'gauss_slug',
    statSummary: '+1 Pierce/Bounce · +20% Proj. Speed',
    accentColor: '#22D3EE',
    unlockMedals: 0,
    ultimate: {
      name: 'Overcharged Rail-Salvo',
      description: 'Fires a piercing fan of hyper-velocity rail slugs',
      cooldownSec: 16,
    },
    stats: {
      maxHp: 115,
      speed: 196,
      pickupRadius: 92,
      armorMultiplier: 1.0,
      cooldownMultiplier: 0.95,
      projectileSpeedMultiplier: 1.2,
      areaMultiplier: 1.0,
      xpMultiplier: 1.0,
      extraUpgradeChoices: 0,
      bonusPierce: 1,
      ricochetRangeMultiplier: 1.35,
    },
  },
  fortification_officer: {
    id: 'fortification_officer',
    name: 'Corp. Sandbag',
    weaponName: 'Deployable Sentry Turret',
    startingWeapon: 'sentry_turret',
    statSummary: '+25% Turret Uptime · +20% Turret Rate',
    accentColor: '#34D399',
    unlockMedals: 0,
    ultimate: {
      name: 'Perimeter Bastion Drop',
      description: 'Deploys a ring of 4 auto-turrets + protective shockwave',
      cooldownSec: 18,
    },
    stats: {
      maxHp: 130,
      speed: 184,
      pickupRadius: 94,
      armorMultiplier: 0.9,
      cooldownMultiplier: 1.0,
      projectileSpeedMultiplier: 1.0,
      areaMultiplier: 1.1,
      xpMultiplier: 1.0,
      extraUpgradeChoices: 0,
      turretDeploySpeedMultiplier: 0.8,
      turretDurationMultiplier: 1.25,
      turretFireRateMultiplier: 0.8,
      turretMaxActiveBonus: 1,
    },
  },
};

export const CHARACTER_LIST: CharacterConfig[] = Object.values(CHARACTERS);
