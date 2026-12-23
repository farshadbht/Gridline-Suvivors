import type { GameModeId } from './modes';
export {
  BOSS_DEFINITIONS,
  BOSS_LIST,
  getBossDefinitionByType,
  getBossScheduleForCheckpoint,
  isBossTypeAerial,
  MAX_CONCURRENT_BOSSES,
} from './bosses';
export type { BossDefinition, BossId } from './bosses';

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

export type EliteArchetypeId = 'shield_bearer' | 'flanker_raider';

export interface EliteArchetypeConfig {
  id: EliteArchetypeId;
  name: string;
  shortLabel: string;
  accentColor: string;
  roleSummary: string;
}

export const ELITE_ARCHETYPES: EliteArchetypeConfig[] = [
  {
    id: 'shield_bearer',
    name: 'Vanguard Shield-Bearer',
    shortLabel: 'Shield',
    accentColor: '#38BDF8',
    roleSummary: 'Frontal armor arc · High XP drop',
  },
  {
    id: 'flanker_raider',
    name: 'Flanker Raider',
    shortLabel: 'Flanker',
    accentColor: '#F43F5E',
    roleSummary: 'Telegraphed lateral dash · Anti-camp',
  },
];

export interface PhaseElitePacing {
  shieldUnlocked: boolean;
  flankerUnlocked: boolean;
  shieldIntervalSec: number;
  flankerIntervalSec: number;
  shieldBatchCount: number;
  flankerBatchCount: number;
}

export function getPhaseElitePacing(
  modeId: GameModeId,
  elapsedSec: number,
  lowFpsMode: boolean
): PhaseElitePacing {
  const fpsCooldownScale = lowFpsMode ? 1.25 : 1;

  if (modeId === 'blitz') {
    const progress = Math.min(1, elapsedSec / 300);
    return {
      flankerUnlocked: elapsedSec >= 40,
      shieldUnlocked: elapsedSec >= 75,
      flankerIntervalSec: Math.max(4.6, 8.8 - progress * 3.8) * fpsCooldownScale,
      shieldIntervalSec: Math.max(5.8, 10.2 - progress * 4.0) * fpsCooldownScale,
      flankerBatchCount: lowFpsMode ? 1 : elapsedSec >= 195 ? 3 : elapsedSec >= 105 ? 2 : 1,
      shieldBatchCount: lowFpsMode ? 1 : elapsedSec >= 210 ? 2 : 1,
    };
  }

  if (modeId === 'operation') {
    const phaseProgress = Math.min(1, elapsedSec / 900);
    return {
      flankerUnlocked: elapsedSec >= 45,
      shieldUnlocked: elapsedSec >= 90,
      flankerIntervalSec: Math.max(3.9, 9.2 - phaseProgress * 5.1) * fpsCooldownScale,
      shieldIntervalSec: Math.max(4.8, 10.6 - phaseProgress * 5.6) * fpsCooldownScale,
      flankerBatchCount: lowFpsMode ? 1 : elapsedSec >= 600 ? 3 : elapsedSec >= 270 ? 2 : 1,
      shieldBatchCount: lowFpsMode ? 1 : elapsedSec >= 660 ? 3 : elapsedSec >= 330 ? 2 : 1,
    };
  }

  // Endless Mode
  const minsFloat = elapsedSec / 60;
  const wholeMins = Math.floor(minsFloat);
  return {
    flankerUnlocked: elapsedSec >= 45,
    shieldUnlocked: elapsedSec >= 85,
    flankerIntervalSec: Math.max(3.4, 9.0 - minsFloat * 0.42) * fpsCooldownScale,
    shieldIntervalSec: Math.max(4.4, 10.4 - minsFloat * 0.44) * fpsCooldownScale,
    flankerBatchCount: lowFpsMode ? 1 : Math.min(4, 1 + Math.floor(wholeMins / 3)),
    shieldBatchCount: lowFpsMode ? 1 : Math.min(3, 1 + Math.floor(Math.max(0, wholeMins - 1) / 4)),
  };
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
