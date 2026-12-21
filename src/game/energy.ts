import { toPersianDigits } from '../i18n/format';
import type { LanguageCode } from '../i18n/translations';

export const ENERGY_STORAGE_KEY = 'gridline_survivor_energy_v1';
export const MAX_DAILY_ENERGY = 3;
export const DEFAULT_DAILY_ENERGY = 3;

export interface EnergyState {
  energy: number;
  lastEnergyResetDate: string;
  mockPurchasesCount: number;
}

export function getLocalDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMsUntilNextDailyReset(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

export function formatCountdownHMS(ms: number, lang: LanguageCode): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const formatted = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return lang === 'fa' ? toPersianDigits(formatted) : formatted;
}

function clampEnergy(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_DAILY_ENERGY;
  }
  return Math.max(0, Math.min(MAX_DAILY_ENERGY, Math.floor(value)));
}

function normalizeCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.floor(value));
}

export function createDefaultEnergyState(now: Date = new Date()): EnergyState {
  return {
    energy: DEFAULT_DAILY_ENERGY,
    lastEnergyResetDate: getLocalDateKey(now),
    mockPurchasesCount: 0,
  };
}

export function saveEnergyState(state: EnergyState): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(ENERGY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota/access errors gracefully in restricted WebViews
  }
}

export function loadEnergyState(now: Date = new Date()): EnergyState {
  const todayKey = getLocalDateKey(now);
  const fallback = createDefaultEnergyState(now);
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(ENERGY_STORAGE_KEY);
    if (!raw) {
      saveEnergyState(fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<EnergyState> | null;
    if (!parsed || typeof parsed !== 'object') {
      saveEnergyState(fallback);
      return fallback;
    }
    const mockPurchasesCount = normalizeCount(parsed.mockPurchasesCount);
    if (typeof parsed.lastEnergyResetDate !== 'string' || parsed.lastEnergyResetDate !== todayKey) {
      const resetState: EnergyState = {
        energy: MAX_DAILY_ENERGY,
        lastEnergyResetDate: todayKey,
        mockPurchasesCount,
      };
      saveEnergyState(resetState);
      return resetState;
    }
    return {
      energy: clampEnergy(parsed.energy),
      lastEnergyResetDate: todayKey,
      mockPurchasesCount,
    };
  } catch {
    return fallback;
  }
}

export function refreshEnergyIfNewDay(current: EnergyState, now: Date = new Date()): EnergyState {
  const todayKey = getLocalDateKey(now);
  if (current.lastEnergyResetDate !== todayKey) {
    const resetState: EnergyState = {
      energy: MAX_DAILY_ENERGY,
      lastEnergyResetDate: todayKey,
      mockPurchasesCount: normalizeCount(current.mockPurchasesCount),
    };
    saveEnergyState(resetState);
    return resetState;
  }
  return current;
}

export function consumeEnergy(
  current: EnergyState,
  amount = 1,
  now: Date = new Date(),
  bypassLimit = false
): { allowed: boolean; next: EnergyState } {
  const refreshed = refreshEnergyIfNewDay(current, now);
  if (bypassLimit) {
    return { allowed: true, next: refreshed };
  }
  const cost = Math.max(0, Math.floor(amount));
  if (refreshed.energy < cost) {
    return { allowed: false, next: refreshed };
  }
  const next: EnergyState = {
    energy: Math.max(0, refreshed.energy - cost),
    lastEnergyResetDate: refreshed.lastEnergyResetDate,
    mockPurchasesCount: refreshed.mockPurchasesCount,
  };
  saveEnergyState(next);
  return { allowed: true, next };
}

export function refillEnergyFull(
  current: EnergyState,
  options: { trackMockPurchase?: boolean } = {},
  now: Date = new Date()
): EnergyState {
  const next: EnergyState = {
    energy: MAX_DAILY_ENERGY,
    lastEnergyResetDate: getLocalDateKey(now),
    mockPurchasesCount:
      normalizeCount(current.mockPurchasesCount) + (options.trackMockPurchase ? 1 : 0),
  };
  saveEnergyState(next);
  return next;
}
