export type ThreatModifierId = 'double_swarm' | 'hyper_speed' | 'twin_air_wing';

export interface ThreatModifiersState {
  double_swarm: boolean;
  hyper_speed: boolean;
  twin_air_wing: boolean;
}

export interface ThreatModifierConfig {
  id: ThreatModifierId;
  name: string;
  shortLabel: string;
  medalBonusPct: number;
  effectSummary: string;
  accentColor: string;
}

export const THREAT_MODIFIERS: ThreatModifierConfig[] = [
  {
    id: 'double_swarm',
    name: 'Double Swarm',
    shortLabel: 'Swarm',
    medalBonusPct: 25,
    effectSummary: '+40% enemy spawns · -15% enemy HP',
    accentColor: '#F97316',
  },
  {
    id: 'hyper_speed',
    name: 'Hyper Speed',
    shortLabel: 'Speed',
    medalBonusPct: 25,
    effectSummary: 'Enemies +25% faster · +15% XP gain',
    accentColor: '#38BDF8',
  },
  {
    id: 'twin_air_wing',
    name: 'Twin Air Wing',
    shortLabel: 'Twin Jets',
    medalBonusPct: 30,
    effectSummary: '2 Fighter Jets per boss wave',
    accentColor: '#F43F5E',
  },
];

export const THREAT_MODIFIER_MAP: Record<ThreatModifierId, ThreatModifierConfig> =
  THREAT_MODIFIERS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<ThreatModifierId, ThreatModifierConfig>
  );

export function createDefaultThreatModifiers(): ThreatModifiersState {
  return {
    double_swarm: false,
    hyper_speed: false,
    twin_air_wing: false,
  };
}

export function getThreatMedalBonusPct(threats: ThreatModifiersState): number {
  let bonus = 0;
  for (let i = 0; i < THREAT_MODIFIERS.length; i++) {
    const mod = THREAT_MODIFIERS[i];
    if (threats[mod.id]) {
      bonus += mod.medalBonusPct;
    }
  }
  return bonus;
}

export function getThreatMedalMultiplier(threats: ThreatModifiersState): number {
  return 1 + getThreatMedalBonusPct(threats) / 100;
}

export function getActiveThreatModifiers(threats: ThreatModifiersState): ThreatModifierConfig[] {
  return THREAT_MODIFIERS.filter((mod) => threats[mod.id]);
}
