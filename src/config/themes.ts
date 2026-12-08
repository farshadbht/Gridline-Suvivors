/**
 * Modular Map Theme Configuration
 * ---------------------------------------------------------------------------
 * How to add a new map theme in ~10 lines:
 * 1. Add your theme key to the `ThemeId` union type below.
 * 2. Add an entry to `THEMES` with `ground`, `enemies`, `explosions`, and `gems`:
 *      jungle: {
 *        id: 'jungle', name: 'Jungle Proving Ground', subtitle: 'Moss & mud grid',
 *        swatchPrimary: '#3F6212', swatchSecondary: '#FACC15',
 *        ground: { base: '#365314', tileAlt: '#3F6212', minorGrid: '#4D7C0F',
 *                  majorGrid: '#65A30D', crosshair: '#BEF264', rangeRing: 'rgba(190,242,100,0.22)' },
 *        enemies: { ...THEMES.desert.enemies },
 *        explosions: { ...THEMES.desert.explosions },
 *        gems: { ...THEMES.desert.gems },
 *      },
 *    (`THEME_LIST` updates automatically from `Object.values(THEMES)`.)
 */

import type { MilestoneId } from './milestones';

export type ThemeId = 'desert' | 'arctic' | 'naval' | 'jungle' | 'volcanic';

export interface ThemeGroundConfig {
  base: string;
  tileAlt: string;
  minorGrid: string;
  majorGrid: string;
  crosshair: string;
  rangeRing: string;
  /** Optional runway centerline dashes for carrier / airfield decks */
  runwayDash?: string;
  /** Optional runway deck edge stripe color */
  runwayEdge?: string;
}

export interface ThemeEnemiesConfig {
  trooperUniform: string;
  trooperHelmet: string;
  droneBody: string;
  droneCore: string;
  juggernautBody: string;
  juggernautPlate: string;
  juggernautVisor: string;
  bossJetBody: string;
  bossJetWing: string;
}

export interface ThemeExplosionsConfig {
  trooperSpark: string;
  droneSpark: string;
  juggernautSpark: string;
  bossSpark: string;
  mortarRing: string;
  mortarCore: string;
  hitSpark: string;
}

export interface ThemeGemsConfig {
  tier0Fill: string;
  tier0Facet: string;
  tier1Fill: string;
  tier1Facet: string;
  tier2Fill: string;
  tier2Facet: string;
}

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  subtitle: string;
  swatchPrimary: string;
  swatchSecondary: string;
  /** Optional milestone required in Unlocks before selecting this theme */
  unlockMilestoneId?: MilestoneId;
  ground: ThemeGroundConfig;
  enemies: ThemeEnemiesConfig;
  explosions: ThemeExplosionsConfig;
  gems: ThemeGemsConfig;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  desert: {
    id: 'desert',
    name: 'Desert Proving Ground',
    subtitle: 'Sunbaked sand & dusty range sectors',
    swatchPrimary: '#D8B886',
    swatchSecondary: '#EA580C',
    ground: {
      base: '#CFAF7D',
      tileAlt: '#D9BC8C',
      minorGrid: '#BD9B66',
      majorGrid: '#A37F49',
      crosshair: '#876432',
      rangeRing: 'rgba(135, 100, 50, 0.22)',
    },
    enemies: {
      trooperUniform: '#DC2626',
      trooperHelmet: '#991B1B',
      droneBody: '#EA580C',
      droneCore: '#FEF08A',
      juggernautBody: '#7C2D12',
      juggernautPlate: '#B45309',
      juggernautVisor: '#FACC15',
      bossJetBody: '#94A3B8',
      bossJetWing: '#CBD5E1',
    },
    explosions: {
      trooperSpark: '#F97316',
      droneSpark: '#FACC15',
      juggernautSpark: '#EF4444',
      bossSpark: '#FB923C',
      mortarRing: '#EA580C',
      mortarCore: '#FEF08A',
      hitSpark: '#FDE68A',
    },
    gems: {
      tier0Fill: '#0284C7',
      tier0Facet: '#7DD3FC',
      tier1Fill: '#059669',
      tier1Facet: '#6EE7B7',
      tier2Fill: '#EAB308',
      tier2Facet: '#FEF9C3',
    },
  },
  arctic: {
    id: 'arctic',
    name: 'Arctic Test Range',
    subtitle: 'Crisp slate-blue ice & snow grid',
    swatchPrimary: '#DCE8F5',
    swatchSecondary: '#0284C7',
    ground: {
      base: '#CEDEEB',
      tileAlt: '#DBE7F3',
      minorGrid: '#B6CBE0',
      majorGrid: '#8FAAC7',
      crosshair: '#6482A3',
      rangeRing: 'rgba(56, 132, 199, 0.2)',
    },
    enemies: {
      trooperUniform: '#E11D48',
      trooperHelmet: '#9F1239',
      droneBody: '#D97706',
      droneCore: '#FEF3C7',
      juggernautBody: '#3730A3',
      juggernautPlate: '#4F46E5',
      juggernautVisor: '#38BDF8',
      bossJetBody: '#94A3B8',
      bossJetWing: '#E2E8F0',
    },
    explosions: {
      trooperSpark: '#38BDF8',
      droneSpark: '#F59E0B',
      juggernautSpark: '#818CF8',
      bossSpark: '#F43F5E',
      mortarRing: '#0284C7',
      mortarCore: '#E0F2FE',
      hitSpark: '#BAE6FD',
    },
    gems: {
      tier0Fill: '#0EA5E9',
      tier0Facet: '#E0F2FE',
      tier1Fill: '#10B981',
      tier1Facet: '#A7F3D0',
      tier2Fill: '#F59E0B',
      tier2Facet: '#FEF3C7',
    },
  },
  naval: {
    id: 'naval',
    name: 'Naval Carrier Deck',
    subtitle: 'Deep ocean slate & crisp white runway markings',
    swatchPrimary: '#1E293B',
    swatchSecondary: '#F8FAFC',
    ground: {
      base: '#1B2838',
      tileAlt: '#223246',
      minorGrid: '#2E4259',
      majorGrid: '#475F7B',
      crosshair: '#E2E8F0',
      rangeRing: 'rgba(248, 250, 252, 0.24)',
      runwayDash: 'rgba(248, 250, 252, 0.72)',
      runwayEdge: 'rgba(250, 204, 21, 0.55)',
    },
    enemies: {
      trooperUniform: '#EF4444',
      trooperHelmet: '#991B1B',
      droneBody: '#F59E0B',
      droneCore: '#FEF08A',
      juggernautBody: '#4338CA',
      juggernautPlate: '#6366F1',
      juggernautVisor: '#38BDF8',
      bossJetBody: '#CBD5E1',
      bossJetWing: '#F1F5F9',
    },
    explosions: {
      trooperSpark: '#FB923C',
      droneSpark: '#FACC15',
      juggernautSpark: '#38BDF8',
      bossSpark: '#F43F5E',
      mortarRing: '#F97316',
      mortarCore: '#FEF08A',
      hitSpark: '#E0F2FE',
    },
    gems: {
      tier0Fill: '#38BDF8',
      tier0Facet: '#E0F2FE',
      tier1Fill: '#34D399',
      tier1Facet: '#ECFDF5',
      tier2Fill: '#FACC15',
      tier2Facet: '#FEF9C3',
    },
  },
  jungle: {
    id: 'jungle',
    name: 'Jungle Proving Ground',
    subtitle: 'Mossy canopy clearings & tactical mud grid',
    swatchPrimary: '#3F6212',
    swatchSecondary: '#BEF264',
    unlockMilestoneId: 'master_tactician',
    ground: {
      base: '#365314',
      tileAlt: '#3F6212',
      minorGrid: '#4D7C0F',
      majorGrid: '#65A30D',
      crosshair: '#BEF264',
      rangeRing: 'rgba(190, 242, 100, 0.22)',
    },
    enemies: {
      trooperUniform: '#EF4444',
      trooperHelmet: '#991B1B',
      droneBody: '#F59E0B',
      droneCore: '#FEF08A',
      juggernautBody: '#334155',
      juggernautPlate: '#64748B',
      juggernautVisor: '#FACC15',
      bossJetBody: '#94A3B8',
      bossJetWing: '#E2E8F0',
    },
    explosions: {
      trooperSpark: '#FACC15',
      droneSpark: '#FB923C',
      juggernautSpark: '#EF4444',
      bossSpark: '#F97316',
      mortarRing: '#F59E0B',
      mortarCore: '#FEF9C3',
      hitSpark: '#ECFCCB',
    },
    gems: {
      tier0Fill: '#38BDF8',
      tier0Facet: '#E0F2FE',
      tier1Fill: '#A3E635',
      tier1Facet: '#F7FEE7',
      tier2Fill: '#FACC15',
      tier2Facet: '#FEF9C3',
    },
  },
  volcanic: {
    id: 'volcanic',
    name: 'Volcanic Test Crater',
    subtitle: 'Charred basalt grid & glowing magma fissures',
    swatchPrimary: '#291D1C',
    swatchSecondary: '#FB923C',
    unlockMilestoneId: 'ace_interceptor',
    ground: {
      base: '#211818',
      tileAlt: '#2B1E1D',
      minorGrid: '#3E2723',
      majorGrid: '#6D3B2B',
      crosshair: '#FB923C',
      rangeRing: 'rgba(251, 146, 60, 0.24)',
    },
    enemies: {
      trooperUniform: '#F43F5E',
      trooperHelmet: '#9F1239',
      droneBody: '#FACC15',
      droneCore: '#FEF9C3',
      juggernautBody: '#475569',
      juggernautPlate: '#94A3B8',
      juggernautVisor: '#38BDF8',
      bossJetBody: '#CBD5E1',
      bossJetWing: '#F8FAFC',
    },
    explosions: {
      trooperSpark: '#FB923C',
      droneSpark: '#FACC15',
      juggernautSpark: '#F43F5E',
      bossSpark: '#FDE047',
      mortarRing: '#FB923C',
      mortarCore: '#FEF08A',
      hitSpark: '#FED7AA',
    },
    gems: {
      tier0Fill: '#38BDF8',
      tier0Facet: '#E0F2FE',
      tier1Fill: '#34D399',
      tier1Facet: '#D1FAE5',
      tier2Fill: '#FACC15',
      tier2Facet: '#FEF9C3',
    },
  },
};

export const THEME_LIST: ThemeConfig[] = Object.values(THEMES);
