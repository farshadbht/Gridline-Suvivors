import {
  BOSS_DEFINITIONS,
  BOSS_LIST,
  BossDefinition,
  BossId,
  getBossDefinitionByType,
  getBossScheduleForCheckpoint,
  isBossTypeAerial,
  MAX_CONCURRENT_BOSSES,
} from '../config/bosses';

export {
  BOSS_DEFINITIONS,
  BOSS_LIST,
  getBossDefinitionByType,
  getBossScheduleForCheckpoint,
  isBossTypeAerial,
  MAX_CONCURRENT_BOSSES,
};
export type { BossDefinition, BossId };

export const BOSS_RECORDS_STORAGE_KEY = 'gridline_survivor_boss_records_v1';

export interface BossMortarZone {
  active: boolean;
  x: number;
  y: number;
  startX: number;
  startY: number;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
}

export type BossDefeatRecords = Record<BossId, number>;

const LEGACY_BOSS_ID_MAP: Record<string, BossId> = {
  wind_up_titan: 'windup_titan',
  air_marshal_paperclip: 'marshal_paperclip',
  toybox_commander: 'overclock_commander',
};

export function createEmptyBossDefeatRecords(): BossDefeatRecords {
  return {
    windup_titan: 0,
    baron_brickwall: 0,
    marshal_paperclip: 0,
    mortar_crate: 0,
    overclock_commander: 0,
  };
}

export function loadBossDefeatRecords(): BossDefeatRecords {
  const base = createEmptyBossDefeatRecords();
  if (typeof window === 'undefined' || !window.localStorage) {
    return base;
  }
  try {
    const raw = window.localStorage.getItem(BOSS_RECORDS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<string, unknown>>;
    if (!parsed || typeof parsed !== 'object') return base;

    let migrated = false;
    for (let i = 0; i < BOSS_LIST.length; i++) {
      const id = BOSS_LIST[i].id;
      const val = parsed[id];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        base[id] += Math.floor(val);
      }
    }

    for (const [legacyKey, canonicalId] of Object.entries(LEGACY_BOSS_ID_MAP)) {
      const val = parsed[legacyKey];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        base[canonicalId] += Math.floor(val);
        migrated = true;
      }
    }

    if (migrated) {
      saveBossDefeatRecords(base);
    }
    return base;
  } catch {
    return base;
  }
}

export function saveBossDefeatRecords(records: BossDefeatRecords): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(BOSS_RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage errors
  }
}

export function recordBossDefeat(bossId: BossId): BossDefeatRecords {
  const current = loadBossDefeatRecords();
  current[bossId] = (current[bossId] ?? 0) + 1;
  saveBossDefeatRecords(current);
  return current;
}

export function getTotalBossDefeats(records: BossDefeatRecords): number {
  let total = 0;
  for (let i = 0; i < BOSS_LIST.length; i++) {
    total += records[BOSS_LIST[i].id] ?? 0;
  }
  return total;
}

export function clearBossDefeatRecords(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(BOSS_RECORDS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function createBossMortarPool(capacity = 8): BossMortarZone[] {
  const arr: BossMortarZone[] = new Array(capacity);
  for (let i = 0; i < capacity; i++) {
    arr[i] = {
      active: false,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      radius: 68,
      timer: 0,
      maxTimer: 1.4,
      damage: 20,
    };
  }
  return arr;
}
