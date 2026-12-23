import { CHARACTERS, CharacterId } from '../config/characters';
import {
  MILESTONE_BY_ID,
  MilestoneConfig,
  MilestoneId,
  MILESTONES,
  MilestoneStats,
} from '../config/milestones';
import { GameModeId } from '../config/modes';
import { THEMES, ThemeId } from '../config/themes';

const UNLOCKS_STORAGE_KEY = 'gridline_survivor_unlocks_v1';

export interface UnlocksState {
  version: number;
  stats: MilestoneStats;
  unlocked: Record<MilestoneId, boolean>;
  claimed: Record<MilestoneId, boolean>;
  clearedCharacterIds: CharacterId[];
  clearedThemeIds: ThemeId[];
}

export interface LiveMilestoneProgressDelta {
  killsDelta?: number;
  bossKillsDelta?: number;
  survivalSec?: number;
  playtimeSecDelta?: number;
  evolvedWeaponDelta?: number;
  fullEvolvedRunDelta?: number;
  medalsBankedDelta?: number;
  runComplete?: {
    victory: boolean;
    modeId: GameModeId;
    characterId?: CharacterId;
    themeId?: ThemeId;
    activeThreatCount: number;
  };
}

function createDefaultStats(): MilestoneStats {
  return {
    bestSurvivalSec: 0,
    totalPlaytimeSec: 0,
    totalKills: 0,
    totalBossKills: 0,
    weaponsEvolvedCount: 0,
    fullEvolvedRuns: 0,
    blitzClears: 0,
    operationClears: 0,
    maxThreatCountCleared: 0,
    fullThreatClears: 0,
    lifetimeMedalsBanked: 0,
    uniqueHeroesCleared: 0,
    uniqueThemesCleared: 0,
  };
}

function createEmptyMilestoneFlags(): Record<MilestoneId, boolean> {
  return MILESTONES.reduce((acc, m) => {
    acc[m.id] = false;
    return acc;
  }, {} as Record<MilestoneId, boolean>);
}

export function createDefaultUnlocksState(): UnlocksState {
  return {
    version: 2,
    stats: createDefaultStats(),
    unlocked: createEmptyMilestoneFlags(),
    claimed: createEmptyMilestoneFlags(),
    clearedCharacterIds: [],
    clearedThemeIds: [],
  };
}

function sanitizeCount(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.floor(val));
}

function sanitizeIdArray<T extends string>(val: unknown, validMap: Record<string, unknown>): T[] {
  if (!Array.isArray(val)) return [];
  const seen = new Set<T>();
  for (let i = 0; i < val.length; i++) {
    const entry = val[i];
    if (typeof entry === 'string' && entry in validMap) {
      seen.add(entry as T);
    }
  }
  return Array.from(seen);
}

export function loadUnlocksState(fallbackLifetimeMedals = 0): UnlocksState {
  const safeFallbackMedals = sanitizeCount(fallbackLifetimeMedals);
  const fallback = createDefaultUnlocksState();
  fallback.stats.lifetimeMedalsBanked = safeFallbackMedals;

  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(UNLOCKS_STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<UnlocksState>;
    const statsRaw = (parsed.stats ?? {}) as Partial<MilestoneStats>;
    const unlockedRaw = (parsed.unlocked ?? {}) as Partial<Record<MilestoneId, unknown>>;
    const claimedRaw = (parsed.claimed ?? {}) as Partial<Record<MilestoneId, unknown>>;

    const clearedCharacterIds = sanitizeIdArray<CharacterId>(
      parsed.clearedCharacterIds,
      CHARACTERS
    );
    const clearedThemeIds = sanitizeIdArray<ThemeId>(parsed.clearedThemeIds, THEMES);

    const bestSurvivalSec = sanitizeCount(statsRaw.bestSurvivalSec);
    const savedPlaytime = sanitizeCount(statsRaw.totalPlaytimeSec);
    const maxThreatCountCleared = sanitizeCount(statsRaw.maxThreatCountCleared);
    const savedFullThreat = sanitizeCount(statsRaw.fullThreatClears);

    const stats: MilestoneStats = {
      bestSurvivalSec,
      // Backward-safe migration: seed cumulative playtime from best survival if absent
      totalPlaytimeSec: savedPlaytime > 0 ? Math.max(savedPlaytime, bestSurvivalSec) : bestSurvivalSec,
      totalKills: sanitizeCount(statsRaw.totalKills),
      totalBossKills: sanitizeCount(statsRaw.totalBossKills),
      weaponsEvolvedCount: sanitizeCount(statsRaw.weaponsEvolvedCount),
      fullEvolvedRuns: sanitizeCount(statsRaw.fullEvolvedRuns),
      blitzClears: sanitizeCount(statsRaw.blitzClears),
      operationClears: sanitizeCount(statsRaw.operationClears),
      maxThreatCountCleared,
      fullThreatClears:
        savedFullThreat > 0 ? savedFullThreat : maxThreatCountCleared >= 3 ? 1 : 0,
      lifetimeMedalsBanked: Math.max(
        sanitizeCount(statsRaw.lifetimeMedalsBanked),
        safeFallbackMedals
      ),
      uniqueHeroesCleared: Math.max(
        sanitizeCount(statsRaw.uniqueHeroesCleared),
        clearedCharacterIds.length
      ),
      uniqueThemesCleared: Math.max(
        sanitizeCount(statsRaw.uniqueThemesCleared),
        clearedThemeIds.length
      ),
    };

    const unlocked = createEmptyMilestoneFlags();
    const claimed = createEmptyMilestoneFlags();

    for (let i = 0; i < MILESTONES.length; i++) {
      const m = MILESTONES[i];
      const wasClaimed = Boolean(claimedRaw[m.id]);
      const metByStats = stats[m.metricKey] >= m.target;
      // Preserve previously unlocked or claimed milestones even when thresholds rise
      const wasUnlocked = Boolean(unlockedRaw[m.id]) || wasClaimed || metByStats;
      unlocked[m.id] = wasUnlocked;
      claimed[m.id] = wasClaimed;
    }

    const migrated: UnlocksState = {
      version: 2,
      stats,
      unlocked,
      claimed,
      clearedCharacterIds,
      clearedThemeIds,
    };

    if (parsed.version !== 2) {
      saveUnlocksState(migrated);
    }

    return migrated;
  } catch {
    return fallback;
  }
}

export function saveUnlocksState(state: UnlocksState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(UNLOCKS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function resetUnlocksState(): UnlocksState {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(UNLOCKS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return createDefaultUnlocksState();
}

export function getMilestoneProgress(
  milestone: MilestoneConfig,
  state: UnlocksState
): {
  current: number;
  target: number;
  pct: number;
  unlocked: boolean;
  claimed: boolean;
} {
  const unlocked = Boolean(state.unlocked[milestone.id]);
  const claimed = Boolean(state.claimed[milestone.id]);
  const rawCurrent = state.stats[milestone.metricKey];
  const current = unlocked ? milestone.target : Math.min(milestone.target, rawCurrent);
  const pct =
    milestone.target > 0 ? Math.min(100, Math.round((current / milestone.target) * 100)) : 100;

  return {
    current,
    target: milestone.target,
    pct,
    unlocked,
    claimed,
  };
}

export function getUnclaimedMilestoneCount(state: UnlocksState): number {
  let count = 0;
  for (let i = 0; i < MILESTONES.length; i++) {
    const id = MILESTONES[i].id;
    if (state.unlocked[id] && !state.claimed[id]) {
      count++;
    }
  }
  return count;
}

export function getClaimedMilestoneCount(state: UnlocksState): number {
  let count = 0;
  for (let i = 0; i < MILESTONES.length; i++) {
    if (state.claimed[MILESTONES[i].id]) {
      count++;
    }
  }
  return count;
}

export function applyMilestoneProgressDelta(
  prev: UnlocksState,
  delta: LiveMilestoneProgressDelta,
  persistNow = true
): {
  nextState: UnlocksState;
  newlyUnlocked: MilestoneConfig[];
  changed: boolean;
} {
  const nextStats: MilestoneStats = { ...prev.stats };
  let nextClearedHeroes = prev.clearedCharacterIds;
  let nextClearedThemes = prev.clearedThemeIds;
  let statsChanged = false;

  if (delta.killsDelta && delta.killsDelta > 0) {
    nextStats.totalKills += Math.floor(delta.killsDelta);
    statsChanged = true;
  }

  if (delta.bossKillsDelta && delta.bossKillsDelta > 0) {
    nextStats.totalBossKills += Math.floor(delta.bossKillsDelta);
    statsChanged = true;
  }

  if (delta.playtimeSecDelta && delta.playtimeSecDelta > 0) {
    nextStats.totalPlaytimeSec += Math.floor(delta.playtimeSecDelta);
    statsChanged = true;
  }

  if (delta.survivalSec !== undefined) {
    const sec = Math.max(0, Math.floor(delta.survivalSec));
    if (sec > nextStats.bestSurvivalSec) {
      nextStats.bestSurvivalSec = sec;
      statsChanged = true;
    }
  }

  if (delta.evolvedWeaponDelta && delta.evolvedWeaponDelta > 0) {
    nextStats.weaponsEvolvedCount += Math.floor(delta.evolvedWeaponDelta);
    statsChanged = true;
  }

  if (delta.fullEvolvedRunDelta && delta.fullEvolvedRunDelta > 0) {
    nextStats.fullEvolvedRuns += Math.floor(delta.fullEvolvedRunDelta);
    statsChanged = true;
  }

  if (delta.medalsBankedDelta && delta.medalsBankedDelta > 0) {
    nextStats.lifetimeMedalsBanked += Math.floor(delta.medalsBankedDelta);
    statsChanged = true;
  }

  if (delta.runComplete?.victory) {
    if (delta.runComplete.modeId === 'blitz') {
      nextStats.blitzClears += 1;
      statsChanged = true;
    } else if (delta.runComplete.modeId === 'operation') {
      nextStats.operationClears += 1;
      statsChanged = true;
    }
    if (delta.runComplete.activeThreatCount > nextStats.maxThreatCountCleared) {
      nextStats.maxThreatCountCleared = delta.runComplete.activeThreatCount;
      statsChanged = true;
    }
    if (delta.runComplete.activeThreatCount >= 3) {
      nextStats.fullThreatClears += 1;
      statsChanged = true;
    }
    if (
      delta.runComplete.characterId &&
      !nextClearedHeroes.includes(delta.runComplete.characterId)
    ) {
      nextClearedHeroes = [...nextClearedHeroes, delta.runComplete.characterId];
      nextStats.uniqueHeroesCleared = Math.max(
        nextStats.uniqueHeroesCleared,
        nextClearedHeroes.length
      );
      statsChanged = true;
    }
    if (
      delta.runComplete.themeId &&
      !nextClearedThemes.includes(delta.runComplete.themeId)
    ) {
      nextClearedThemes = [...nextClearedThemes, delta.runComplete.themeId];
      nextStats.uniqueThemesCleared = Math.max(
        nextStats.uniqueThemesCleared,
        nextClearedThemes.length
      );
      statsChanged = true;
    }
  }

  if (!statsChanged) {
    return { nextState: prev, newlyUnlocked: [], changed: false };
  }

  const nextUnlocked: Record<MilestoneId, boolean> = { ...prev.unlocked };
  const newlyUnlocked: MilestoneConfig[] = [];

  for (let i = 0; i < MILESTONES.length; i++) {
    const m = MILESTONES[i];
    if (!nextUnlocked[m.id] && nextStats[m.metricKey] >= m.target) {
      nextUnlocked[m.id] = true;
      newlyUnlocked.push(m);
    }
  }

  const nextState: UnlocksState = {
    version: 2,
    stats: nextStats,
    unlocked: nextUnlocked,
    claimed: prev.claimed,
    clearedCharacterIds: nextClearedHeroes,
    clearedThemeIds: nextClearedThemes,
  };

  if (persistNow || newlyUnlocked.length > 0 || delta.runComplete) {
    saveUnlocksState(nextState);
  }

  return { nextState, newlyUnlocked, changed: true };
}

export function claimMilestoneReward(
  prev: UnlocksState,
  milestoneId: MilestoneId
): { nextState: UnlocksState; milestone: MilestoneConfig } | null {
  if (!prev.unlocked[milestoneId] || prev.claimed[milestoneId]) {
    return null;
  }
  const milestone = MILESTONE_BY_ID[milestoneId];
  const nextState: UnlocksState = {
    version: 2,
    stats: prev.stats,
    unlocked: prev.unlocked,
    claimed: {
      ...prev.claimed,
      [milestoneId]: true,
    },
    clearedCharacterIds: prev.clearedCharacterIds,
    clearedThemeIds: prev.clearedThemeIds,
  };
  saveUnlocksState(nextState);
  return { nextState, milestone };
}
