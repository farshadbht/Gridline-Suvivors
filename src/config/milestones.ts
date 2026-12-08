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
  | 'apex_commander';

export interface MilestoneStats {
  bestSurvivalSec: number;
  totalKills: number;
  totalBossKills: number;
  weaponsEvolvedCount: number;
  blitzClears: number;
  operationClears: number;
  maxThreatCountCleared: number;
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
  unitLabel?: string;
  reward: MilestoneReward;
}

export const MILESTONES: MilestoneConfig[] = [
  {
    id: 'first_deployment',
    title: 'First Deployment',
    description: 'Survive 2 minutes in a single deployment.',
    metricKey: 'bestSurvivalSec',
    target: 120,
    unitLabel: 's',
    reward: {
      type: 'medals',
      amount: 30,
      label: '+30 Tactical Medals',
    },
  },
  {
    id: 'field_scavenger',
    title: 'Field Scavenger',
    description: 'Defeat 200 enemy units across all deployments.',
    metricKey: 'totalKills',
    target: 200,
    reward: {
      type: 'medals',
      amount: 40,
      label: '+40 Tactical Medals',
    },
  },
  {
    id: 'air_defense',
    title: 'Air Defense',
    description: 'Defeat your first Fighter Jet Boss.',
    metricKey: 'totalBossKills',
    target: 1,
    reward: {
      type: 'medals',
      amount: 50,
      label: '+50 Tactical Medals',
    },
  },
  {
    id: 'master_tactician',
    title: 'Master Tactician',
    description: 'Evolve any weapon in combat.',
    metricKey: 'weaponsEvolvedCount',
    target: 1,
    reward: {
      type: 'theme',
      themeId: 'jungle',
      label: 'Map: Jungle Proving Ground',
    },
  },
  {
    id: 'blitz_victor',
    title: 'Blitz Victor',
    description: 'Clear a 5-minute Blitz operation.',
    metricKey: 'blitzClears',
    target: 1,
    reward: {
      type: 'medals',
      amount: 65,
      label: '+65 Tactical Medals',
    },
  },
  {
    id: 'veteran_slayer',
    title: 'Veteran Slayer',
    description: 'Defeat 1,200 enemy units across all deployments.',
    metricKey: 'totalKills',
    target: 1200,
    reward: {
      type: 'character',
      characterId: 'artillery_ace',
      label: 'Operative: The Ordnance Ace',
    },
  },
  {
    id: 'threat_escalation',
    title: 'Threat Escalation',
    description: 'Clear any operation with 1+ Threat Modifier active.',
    metricKey: 'maxThreatCountCleared',
    target: 1,
    reward: {
      type: 'medals',
      amount: 85,
      label: '+85 Tactical Medals',
    },
  },
  {
    id: 'ace_interceptor',
    title: 'Ace Interceptor',
    description: 'Defeat 5 Fighter Jet Bosses across all deployments.',
    metricKey: 'totalBossKills',
    target: 5,
    reward: {
      type: 'theme',
      themeId: 'volcanic',
      label: 'Map: Volcanic Test Crater',
    },
  },
  {
    id: 'iron_will',
    title: 'Iron Will',
    description: 'Clear a 15-minute Full Operation.',
    metricKey: 'operationClears',
    target: 1,
    reward: {
      type: 'character',
      characterId: 'cyber_commando',
      label: 'Operative: The Cyber Vanguard',
    },
  },
  {
    id: 'apex_commander',
    title: 'Apex Commander',
    description: 'Clear an operation with all 3 Threat Modifiers active.',
    metricKey: 'maxThreatCountCleared',
    target: 3,
    reward: {
      type: 'medals',
      amount: 150,
      label: '+150 Tactical Medals',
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
