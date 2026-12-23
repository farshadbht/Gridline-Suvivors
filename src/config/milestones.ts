import type { CharacterId } from './characters';
import type { ThemeId } from './themes';

export type MilestoneId =
  | 'first_deployment'
  | 'field_scavenger'
  | 'air_defense'
  | 'master_tactician'
  | 'blitz_victor'
  | 'veteran_slayer'
  | 'threat_escalation'
  | 'ace_interceptor'
  | 'iron_will'
  | 'apex_commander'
  | 'marathon_veteran'
  | 'ten_hour_legend'
  | 'medal_hoarder'
  | 'war_chest_magnate'
  | 'swarm_annihilator'
  | 'boss_hunter_supreme'
  | 'full_evolution_master'
  | 'theater_conqueror'
  | 'roster_marshal';

export interface MilestoneStats {
  bestSurvivalSec: number;
  totalPlaytimeSec: number;
  totalKills: number;
  totalBossKills: number;
  weaponsEvolvedCount: number;
  fullEvolvedRuns: number;
  blitzClears: number;
  operationClears: number;
  maxThreatCountCleared: number;
  fullThreatClears: number;
  lifetimeMedalsBanked: number;
  uniqueHeroesCleared: number;
  uniqueThemesCleared: number;
}

export type MilestoneReward =
  | { type: 'medals'; amount: number; label: string }
  | { type: 'character'; characterId: CharacterId; label: string }
  | { type: 'theme'; themeId: ThemeId; label: string };

export interface MilestoneConfig {
  id: MilestoneId;
  title: string;
  description: string;
  metricKey: keyof MilestoneStats;
  target: number;
  unitLabel?: 's' | 'h';
  category?: 'combat' | 'career';
  reward: MilestoneReward;
}

export const MILESTONES: MilestoneConfig[] = [
  {
    id: 'first_deployment',
    title: 'First Deployment',
    description: 'Survive 5 minutes in a single deployment.',
    metricKey: 'bestSurvivalSec',
    target: 300,
    unitLabel: 's',
    category: 'combat',
    reward: {
      type: 'medals',
      amount: 40,
      label: '+40 Tactical Medals',
    },
  },
  {
    id: 'field_scavenger',
    title: 'Field Scavenger',
    description: 'Defeat 500 enemy units across all deployments.',
    metricKey: 'totalKills',
    target: 500,
    category: 'combat',
    reward: {
      type: 'medals',
      amount: 50,
      label: '+50 Tactical Medals',
    },
  },
  {
    id: 'air_defense',
    title: 'Air Defense',
    description: 'Defeat 3 bosses across all deployments.',
    metricKey: 'totalBossKills',
    target: 3,
    category: 'combat',
    reward: {
      type: 'medals',
      amount: 65,
      label: '+65 Tactical Medals',
    },
  },
  {
    id: 'master_tactician',
    title: 'Master Tactician',
    description: 'Evolve 3 weapons in combat across all deployments.',
    metricKey: 'weaponsEvolvedCount',
    target: 3,
    category: 'combat',
    reward: {
      type: 'theme',
      themeId: 'jungle',
      label: 'Map: Jungle Proving Ground',
    },
  },
  {
    id: 'blitz_victor',
    title: 'Blitz Victor',
    description: 'Clear 3 five-minute Blitz operations.',
    metricKey: 'blitzClears',
    target: 3,
    category: 'combat',
    reward: {
      type: 'medals',
      amount: 80,
      label: '+80 Tactical Medals',
    },
  },
  {
    id: 'veteran_slayer',
    title: 'Veteran Slayer',
    description: 'Defeat 3,500 enemy units across all deployments.',
    metricKey: 'totalKills',
    target: 3500,
    category: 'combat',
    reward: {
      type: 'character',
      characterId: 'artillery_ace',
      label: 'Operative: Capt. Triggerfinger',
    },
  },
  {
    id: 'threat_escalation',
    title: 'Threat Escalation',
    description: 'Clear any operation with 2+ Threat Modifiers active.',
    metricKey: 'maxThreatCountCleared',
    target: 2,
    category: 'combat',
    reward: {
      type: 'medals',
      amount: 110,
      label: '+110 Tactical Medals',
    },
  },
  {
    id: 'ace_interceptor',
    title: 'Ace Interceptor',
    description: 'Defeat 15 bosses across all deployments.',
    metricKey: 'totalBossKills',
    target: 15,
    category: 'combat',
    reward: {
      type: 'theme',
      themeId: 'volcanic',
      label: 'Map: Volcanic Test Crater',
    },
  },
  {
    id: 'iron_will',
    title: 'Iron Will',
    description: 'Clear 2 fifteen-minute Full Operations.',
    metricKey: 'operationClears',
    target: 2,
    category: 'combat',
    reward: {
      type: 'character',
      characterId: 'cyber_commando',
      label: 'Operative: Lt. Glitchbyte',
    },
  },
  {
    id: 'apex_commander',
    title: 'Apex Commander',
    description: 'Clear 2 operations with all 3 Threat Modifiers active.',
    metricKey: 'fullThreatClears',
    target: 2,
    category: 'combat',
    reward: {
      type: 'medals',
      amount: 200,
      label: '+200 Tactical Medals',
    },
  },
  {
    id: 'marathon_veteran',
    title: 'Marathon Combatant',
    description: 'Log 1 hour of cumulative combat time across all runs.',
    metricKey: 'totalPlaytimeSec',
    target: 3600,
    unitLabel: 'h',
    category: 'career',
    reward: {
      type: 'medals',
      amount: 100,
      label: '+100 Tactical Medals',
    },
  },
  {
    id: 'ten_hour_legend',
    title: 'Ten-Hour Legend',
    description: 'Log 10 hours of cumulative combat time across all runs.',
    metricKey: 'totalPlaytimeSec',
    target: 36000,
    unitLabel: 'h',
    category: 'career',
    reward: {
      type: 'medals',
      amount: 350,
      label: '+350 Tactical Medals',
    },
  },
  {
    id: 'medal_hoarder',
    title: 'Quartermaster Vault',
    description: 'Bank 2,500 lifetime Tactical Medals including bonuses & Endless.',
    metricKey: 'lifetimeMedalsBanked',
    target: 2500,
    category: 'career',
    reward: {
      type: 'medals',
      amount: 120,
      label: '+120 Tactical Medals',
    },
  },
  {
    id: 'war_chest_magnate',
    title: 'Golden War Chest',
    description: 'Bank 10,000 lifetime Tactical Medals across all deployments.',
    metricKey: 'lifetimeMedalsBanked',
    target: 10000,
    category: 'career',
    reward: {
      type: 'medals',
      amount: 300,
      label: '+300 Tactical Medals',
    },
  },
  {
    id: 'swarm_annihilator',
    title: 'Swarm Annihilator',
    description: 'Defeat 15,000 enemy units across all deployments.',
    metricKey: 'totalKills',
    target: 15000,
    category: 'career',
    reward: {
      type: 'medals',
      amount: 220,
      label: '+220 Tactical Medals',
    },
  },
  {
    id: 'boss_hunter_supreme',
    title: 'Boss Hunter Supreme',
    description: 'Defeat 50 bosses across all deployments.',
    metricKey: 'totalBossKills',
    target: 50,
    category: 'career',
    reward: {
      type: 'medals',
      amount: 260,
      label: '+260 Tactical Medals',
    },
  },
  {
    id: 'full_evolution_master',
    title: 'Arsenal Ascendant',
    description: 'Reach a full 6/6 evolved weapon loadout in a single run.',
    metricKey: 'fullEvolvedRuns',
    target: 1,
    category: 'career',
    reward: {
      type: 'medals',
      amount: 250,
      label: '+250 Tactical Medals',
    },
  },
  {
    id: 'theater_conqueror',
    title: 'Theater Conqueror',
    description: 'Clear operations on 4 different map themes.',
    metricKey: 'uniqueThemesCleared',
    target: 4,
    category: 'career',
    reward: {
      type: 'medals',
      amount: 240,
      label: '+240 Tactical Medals',
    },
  },
  {
    id: 'roster_marshal',
    title: 'Squadron Marshal',
    description: 'Clear operations with 5 different heroes.',
    metricKey: 'uniqueHeroesCleared',
    target: 5,
    category: 'career',
    reward: {
      type: 'medals',
      amount: 240,
      label: '+240 Tactical Medals',
    },
  },
];

export const MILESTONE_BY_ID: Record<MilestoneId, MilestoneConfig> = MILESTONES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MilestoneId, MilestoneConfig>
);
