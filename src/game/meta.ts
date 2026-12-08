import { CHARACTER_LIST, CHARACTERS, CharacterId } from '../config/characters';
import { RunMedalReward } from './types';

export type ArmoryUpgradeId = 'maxHp' | 'damage' | 'moveSpeed' | 'medalGain';

export interface ArmoryRanks {
  maxHp: number;
  damage: number;
  moveSpeed: number;
  medalGain: number;
}

export interface MetaProgression {
  medals: number;
  totalMedalsEarned: number;
  armoryRanks: ArmoryRanks;
}

export interface ArmoryUpgradeConfig {
  id: ArmoryUpgradeId;
  title: string;
  perRankLabel: string;
  accentColor: string;
  maxRank: number;
  costs: readonly number[];
  bonusPerRankPct: number;
}

export const ARMORY_MAX_RANK = 5;

export const ARMORY_UPGRADES: ArmoryUpgradeConfig[] = [
  {
    id: 'maxHp',
    title: 'Reinforced Hull',
    perRankLabel: '+5% Max HP',
    accentColor: '#10B981',
    maxRank: ARMORY_MAX_RANK,
    costs: [20, 40, 70, 110, 160],
    bonusPerRankPct: 5,
  },
  {
    id: 'damage',
    title: 'Ordnance Calibrator',
    perRankLabel: '+5% Damage',
    accentColor: '#F43F5E',
    maxRank: ARMORY_MAX_RANK,
    costs: [20, 40, 70, 110, 160],
    bonusPerRankPct: 5,
  },
  {
    id: 'moveSpeed',
    title: 'Servo Thrusters',
    perRankLabel: '+5% Move Speed',
    accentColor: '#38BDF8',
    maxRank: ARMORY_MAX_RANK,
    costs: [20, 40, 70, 110, 160],
    bonusPerRankPct: 5,
  },
  {
    id: 'medalGain',
    title: 'Bounty Scrambler',
    perRankLabel: '+10% Medal Gain',
    accentColor: '#FACC15',
    maxRank: ARMORY_MAX_RANK,
    costs: [25, 50, 85, 130, 185],
    bonusPerRankPct: 10,
  },
];

export const CHARACTER_MEDAL_MILESTONES: Record<CharacterId, number> = CHARACTER_LIST.reduce(
  (acc, cfg) => {
    acc[cfg.id] = cfg.unlockMedals;
    return acc;
  },
  {} as Record<CharacterId, number>
);

const STORAGE_KEY = 'gridline_survivor_meta_v1';

export function createDefaultMeta(): MetaProgression {
  return {
    medals: 0,
    totalMedalsEarned: 0,
    armoryRanks: {
      maxHp: 0,
      damage: 0,
      moveSpeed: 0,
      medalGain: 0,
    },
  };
}

function clampRank(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(ARMORY_MAX_RANK, Math.floor(val)));
}

export function loadMetaProgression(): MetaProgression {
  const fallback = createDefaultMeta();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<MetaProgression>;
    const medals =
      typeof parsed.medals === 'number' && Number.isFinite(parsed.medals)
        ? Math.max(0, Math.floor(parsed.medals))
        : 0;
    const totalMedalsEarned =
      typeof parsed.totalMedalsEarned === 'number' && Number.isFinite(parsed.totalMedalsEarned)
        ? Math.max(medals, Math.floor(parsed.totalMedalsEarned))
        : medals;
    const ranks = parsed.armoryRanks ?? {};
    return {
      medals,
      totalMedalsEarned,
      armoryRanks: {
        maxHp: clampRank((ranks as Partial<ArmoryRanks>).maxHp),
        damage: clampRank((ranks as Partial<ArmoryRanks>).damage),
        moveSpeed: clampRank((ranks as Partial<ArmoryRanks>).moveSpeed),
        medalGain: clampRank((ranks as Partial<ArmoryRanks>).medalGain),
      },
    };
  } catch {
    return fallback;
  }
}

export function saveMetaProgression(meta: MetaProgression): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getArmoryUpgradeCost(id: ArmoryUpgradeId, currentRank: number): number | null {
  if (currentRank >= ARMORY_MAX_RANK) return null;
  const cfg = ARMORY_UPGRADES.find((u) => u.id === id);
  if (!cfg) return null;
  return cfg.costs[currentRank] ?? null;
}

export function purchaseArmoryUpgrade(
  meta: MetaProgression,
  id: ArmoryUpgradeId
): MetaProgression | null {
  const currentRank = meta.armoryRanks[id];
  const cost = getArmoryUpgradeCost(id, currentRank);
  if (cost === null || meta.medals < cost) {
    return null;
  }
  const next: MetaProgression = {
    medals: meta.medals - cost,
    totalMedalsEarned: meta.totalMedalsEarned,
    armoryRanks: {
      ...meta.armoryRanks,
      [id]: currentRank + 1,
    },
  };
  saveMetaProgression(next);
  return next;
}

export function isCharacterUnlocked(charId: CharacterId, totalMedalsEarned: number): boolean {
  return totalMedalsEarned >= CHARACTERS[charId].unlockMedals;
}

export function hasAffordableArmoryUpgrade(meta: MetaProgression): boolean {
  for (let i = 0; i < ARMORY_UPGRADES.length; i++) {
    const u = ARMORY_UPGRADES[i];
    const cost = getArmoryUpgradeCost(u.id, meta.armoryRanks[u.id]);
    if (cost !== null && meta.medals >= cost) {
      return true;
    }
  }
  return false;
}

export function calculateRunMedals(
  kills: number,
  bossKills: number,
  timeSurvivedSec: number,
  victory: boolean,
  medalGainRank: number,
  modeVictoryMultiplier = 1.0
): RunMedalReward {
  const combatMedals = Math.floor(kills * 0.35) + bossKills * 15;
  const survivalMedals = Math.floor(Math.max(0, timeSurvivedSec) / 10) * 2;
  const victoryBonus = victory ? 40 : 0;
  const baseTotal = combatMedals + survivalMedals + victoryBonus;
  const medalGainMultiplier = 1 + medalGainRank * 0.1;
  const modeMultiplier = victory ? modeVictoryMultiplier : 1.0;

  let totalEarned = Math.round(baseTotal * medalGainMultiplier * modeMultiplier);
  if (totalEarned === 0 && (kills > 0 || timeSurvivedSec >= 10)) {
    totalEarned = 5;
  }

  return {
    combatMedals,
    survivalMedals,
    victoryBonus,
    medalGainMultiplier,
    modeMultiplier,
    totalEarned,
  };
}
