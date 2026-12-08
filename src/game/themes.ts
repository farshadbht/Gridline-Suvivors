export type ThemeId = 'desert' | 'arctic';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  subtitle: string;
  swatchPrimary: string;
  swatchSecondary: string;
  ground: {
    base: string;
    tileAlt: string;
    minorGrid: string;
    majorGrid: string;
    crosshair: string;
    rangeRing: string;
  };
  enemies: {
    trooperUniform: string;
    trooperHelmet: string;
    droneBody: string;
    droneCore: string;
    juggernautBody: string;
    juggernautPlate: string;
    juggernautVisor: string;
    bossJetBody: string;
    bossJetWing: string;
  };
  explosions: {
    trooperSpark: string;
    droneSpark: string;
    juggernautSpark: string;
    bossSpark: string;
    mortarRing: string;
    mortarCore: string;
    hitSpark: string;
  };
  gems: {
    tier0Fill: string;
    tier0Facet: string;
    tier1Fill: string;
    tier1Facet: string;
    tier2Fill: string;
    tier2Facet: string;
  };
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
};

export const THEME_LIST: ThemeConfig[] = [THEMES.desert, THEMES.arctic];
