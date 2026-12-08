import { CharacterId, WeaponKind } from './types';

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  weaponName: string;
  weaponKind: WeaponKind;
  statSummary: string;
  accentColor: string;
  stats: {
    maxHp: number;
    speed: number;
    pickupRadius: number;
    armorMultiplier: number;
    cooldownMultiplier: number;
    projectileSpeedMultiplier: number;
  };
}

export const CHARACTERS: Record<CharacterId, CharacterConfig> = {
  supreme_leader: {
    id: 'supreme_leader',
    name: 'The Supreme Leader',
    weaponName: 'Homing Micro-Missiles',
    weaponKind: 'homing_missile',
    statSummary: 'High Max HP · +20% XP Magnet',
    accentColor: '#F43F5E',
    stats: {
      maxHp: 140,
      speed: 185,
      pickupRadius: 106,
      armorMultiplier: 1.0,
      cooldownMultiplier: 1.0,
      projectileSpeedMultiplier: 1.0,
    },
  },
  field_marshal: {
    id: 'field_marshal',
    name: 'The Field Marshal',
    weaponName: 'Tactical Mortar Shells',
    weaponKind: 'mortar',
    statSummary: '+15% Armor · +15% Projectile Speed',
    accentColor: '#F59E0B',
    stats: {
      maxHp: 110,
      speed: 180,
      pickupRadius: 88,
      armorMultiplier: 0.85,
      cooldownMultiplier: 1.0,
      projectileSpeedMultiplier: 1.15,
    },
  },
  nuclear_scientist: {
    id: 'nuclear_scientist',
    name: 'The Nuclear Scientist',
    weaponName: 'Orbiting Isotope Orbs',
    weaponKind: 'isotope_orb',
    statSummary: '+20% Move Speed · +15% Cooldown',
    accentColor: '#22C55E',
    stats: {
      maxHp: 100,
      speed: 222,
      pickupRadius: 88,
      armorMultiplier: 1.0,
      cooldownMultiplier: 0.85,
      projectileSpeedMultiplier: 1.0,
    },
  },
};

export const CHARACTER_LIST: CharacterConfig[] = [
  CHARACTERS.supreme_leader,
  CHARACTERS.field_marshal,
  CHARACTERS.nuclear_scientist,
];
