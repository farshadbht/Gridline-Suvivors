import { CHARACTERS, CharacterId } from '../config/characters';
import { GAME_MODES, GameModeId } from '../config/modes';
import { THEMES, ThemeId } from '../config/themes';
import { EVOLUTION_POOL, UPGRADE_POOL } from '../config/weapons';
import {
  DEFAULT_LANGUAGE,
  getLocalizedUpgradeNameByEnglishTitle,
  getTranslations,
  LanguageCode,
} from '../i18n/translations';
import {
  EvolutionsState,
  TACTICAL_DOCTRINE_MAP,
  TacticalDoctrineId,
  UpgradeRanks,
} from './types';

export const MAX_BATTLE_RECORDS = 5;
const RECORDS_STORAGE_KEY = 'gridline_survivor_records_v1';
const ENDLESS_BEST_KEY = 'gridline_survivor_endless_best_v1';

export interface BattleRecord {
  id: string;
  modeId: GameModeId;
  characterId: CharacterId;
  themeId: ThemeId;
  doctrineId?: TacticalDoctrineId;
  timeSurvivedSec: number;
  kills: number;
  highestWeaponName: string;
  highestWeaponLevel: number;
  highestWeaponEvolved: boolean;
  victory: boolean;
  recordedAt: number;
}

export interface HighestWeaponSummary {
  name: string;
  level: number;
  evolved: boolean;
}

export function getHighestWeaponSummary(
  ranks: UpgradeRanks,
  evolutions: EvolutionsState
): HighestWeaponSummary {
  for (let i = 0; i < EVOLUTION_POOL.length; i++) {
    const evo = EVOLUTION_POOL[i];
    if (evolutions[evo.id]) {
      return {
        name: evo.title,
        level: 6,
        evolved: true,
      };
    }
  }

  let bestName = 'Homing Micro-Missiles';
  let bestLevel = 0;

  for (let i = 0; i < UPGRADE_POOL.length; i++) {
    const entry = UPGRADE_POOL[i];
    if (entry.category !== 'Weapon') continue;
    const rank = ranks[entry.id];
    if (rank > bestLevel) {
      bestLevel = rank;
      bestName = entry.title;
    }
  }

  return {
    name: bestName,
    level: Math.max(1, bestLevel),
    evolved: false,
  };
}

function isValidCharacterId(val: unknown): val is CharacterId {
  return typeof val === 'string' && val in CHARACTERS;
}

function isValidThemeId(val: unknown): val is ThemeId {
  return typeof val === 'string' && val in THEMES;
}

function isValidModeId(val: unknown): val is GameModeId {
  return typeof val === 'string' && val in GAME_MODES;
}

function isValidDoctrineId(val: unknown): val is TacticalDoctrineId {
  return typeof val === 'string' && val in TACTICAL_DOCTRINE_MAP;
}

function sortRecords(list: BattleRecord[]): BattleRecord[] {
  return [...list].sort((a, b) => {
    if (b.timeSurvivedSec !== a.timeSurvivedSec) {
      return b.timeSurvivedSec - a.timeSurvivedSec;
    }
    if (a.victory !== b.victory) {
      return a.victory ? -1 : 1;
    }
    if (b.kills !== a.kills) {
      return b.kills - a.kills;
    }
    if (b.highestWeaponLevel !== a.highestWeaponLevel) {
      return b.highestWeaponLevel - a.highestWeaponLevel;
    }
    return b.recordedAt - a.recordedAt;
  });
}

export function loadEndlessBestSec(): number {
  if (typeof window === 'undefined' || !window.localStorage) {
    return 0;
  }
  try {
    const raw = window.localStorage.getItem(ENDLESS_BEST_KEY);
    if (!raw) return 0;
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function updateEndlessBestSec(timeSurvivedSec: number): number {
  const prev = loadEndlessBestSec();
  const next = Math.max(prev, Math.max(0, Math.floor(timeSurvivedSec)));
  if (next > prev && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(ENDLESS_BEST_KEY, String(next));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
  return next;
}

export function loadBattleRecords(): BattleRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const valid: BattleRecord[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const item = parsed[i] as Partial<BattleRecord>;
      if (!isValidCharacterId(item.characterId) || !isValidThemeId(item.themeId)) {
        continue;
      }
      valid.push({
        id: typeof item.id === 'string' ? item.id : `rec_${i}`,
        modeId: isValidModeId(item.modeId) ? item.modeId : 'blitz',
        characterId: item.characterId,
        themeId: item.themeId,
        doctrineId: isValidDoctrineId(item.doctrineId) ? item.doctrineId : 'standard',
        timeSurvivedSec:
          typeof item.timeSurvivedSec === 'number' && Number.isFinite(item.timeSurvivedSec)
            ? Math.max(0, Math.floor(item.timeSurvivedSec))
            : 0,
        kills:
          typeof item.kills === 'number' && Number.isFinite(item.kills)
            ? Math.max(0, Math.floor(item.kills))
            : 0,
        highestWeaponName:
          typeof item.highestWeaponName === 'string' && item.highestWeaponName.length > 0
            ? item.highestWeaponName
            : 'Homing Micro-Missiles',
        highestWeaponLevel:
          typeof item.highestWeaponLevel === 'number' && Number.isFinite(item.highestWeaponLevel)
            ? Math.max(1, Math.floor(item.highestWeaponLevel))
            : 1,
        highestWeaponEvolved: Boolean(item.highestWeaponEvolved),
        victory: Boolean(item.victory),
        recordedAt:
          typeof item.recordedAt === 'number' && Number.isFinite(item.recordedAt)
            ? item.recordedAt
            : 0,
      });
    }

    return sortRecords(valid).slice(0, MAX_BATTLE_RECORDS);
  } catch {
    return [];
  }
}

export function saveBattleRecords(records: BattleRecord[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearBattleRecords(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(RECORDS_STORAGE_KEY);
    window.localStorage.removeItem(ENDLESS_BEST_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function recordBattleRun(
  entry: Omit<BattleRecord, 'id' | 'recordedAt'>
): BattleRecord[] {
  const existing = loadBattleRecords();
  const created: BattleRecord = {
    ...entry,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    recordedAt: Date.now(),
  };
  const next = sortRecords([...existing, created]).slice(0, MAX_BATTLE_RECORDS);
  saveBattleRecords(next);
  return next;
}

export function formatRunDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShareResultText(params: {
  victory: boolean;
  modeId: GameModeId;
  characterId: CharacterId;
  themeId: ThemeId;
  doctrineId?: TacticalDoctrineId;
  timeSurvivedSec: number;
  kills: number;
  highestWeaponName: string;
  highestWeaponLevel: number;
  highestWeaponEvolved: boolean;
  language?: LanguageCode;
}): string {
  const lang = params.language ?? DEFAULT_LANGUAGE;
  const tr = getTranslations(lang);
  const charName = tr.characters[params.characterId]?.name ?? CHARACTERS[params.characterId].name;
  const themeName = tr.themes[params.themeId]?.name ?? THEMES[params.themeId].name;
  const modeLabel = tr.modes[params.modeId]?.label ?? GAME_MODES[params.modeId].label;
  const localizedWeapon = getLocalizedUpgradeNameByEnglishTitle(params.highestWeaponName, lang);
  const doctrineShort =
    params.doctrineId && params.doctrineId !== 'standard'
      ? tr.doctrines[params.doctrineId]?.shortLabel ??
        TACTICAL_DOCTRINE_MAP[params.doctrineId].shortLabel
      : '';

  if (lang === 'fa') {
    const doctrinePart = doctrineShort ? ` · دکترین: ${doctrineShort}` : '';
    const outcome = params.victory ? tr.endScreen.victoryTitle : tr.endScreen.defeatTitle;
    const weaponTag = params.highestWeaponEvolved
      ? `${localizedWeapon} (${tr.records.evolvedTag})`
      : `${localizedWeapon} (${tr.common.lv} ${params.highestWeaponLevel})`;
    return [
      `${tr.common.gameTitleFull} — ${outcome}`,
      `حالت: ${modeLabel} · سرباز: ${charName}${doctrinePart}`,
      `مدت بقا: ${formatRunDuration(params.timeSurvivedSec)} | حذف‌شده: ${params.kills}`,
      `برترین سلاح: ${weaponTag}`,
      `منطقه نبرد: ${themeName}`,
      `می‌تونی رکوردم رو بزنی؟`,
    ].join('\n');
  }

  const doctrineName = doctrineShort ? ` · Doctrine: ${doctrineShort}` : '';
  const outcome = params.victory ? 'SECTOR CLEARED!' : 'OPERATIVE DOWN';
  const weaponTag = params.highestWeaponEvolved
    ? `${localizedWeapon} (Evolved)`
    : `${localizedWeapon} (Lv ${params.highestWeaponLevel})`;

  return [
    `GRIDLINE SURVIVOR — ${outcome}`,
    `Mode: ${modeLabel} · Operative: ${charName}${doctrineName}`,
    `Survived: ${formatRunDuration(params.timeSurvivedSec)} | Defeated: ${params.kills}`,
    `Top Weapon: ${weaponTag}`,
    `Arena: ${themeName}`,
    `Can you beat my score?`,
  ].join('\n');
}
