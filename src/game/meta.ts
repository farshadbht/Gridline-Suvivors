import { CHARACTER_LIST, CHARACTERS, CharacterId } from '../config/characters';
import type { MilestoneId } from '../config/milestones';
import { DEFAULT_GAME_MODE, GAME_MODES, GameModeId } from '../config/modes';
import { THEMES, ThemeId } from '../config/themes';
import {
  createDefaultThreatModifiers,
  ThreatModifiersState,
} from '../config/threats';
import {
  DEFAULT_LANGUAGE,
  getTranslations,
  LanguageCode,
} from '../i18n/translations';
import {
  CameraZoomLevel,
  RunMedalReward,
  TACTICAL_DOCTRINE_MAP,
  TacticalDoctrineId,
} from './types';

export type ArmoryUpgradeId =
  | 'maxHp'
  | 'damage'
  | 'moveSpeed'
  | 'medalGain'
  | 'rerollTokens'
  | 'banishTokens'
  | 'emergencySupply';

export interface ArmoryRanks {
  maxHp: number;
  damage: number;
  moveSpeed: number;
  medalGain: number;
  rerollTokens: number;
  banishTokens: number;
  emergencySupply: number;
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
    costs: [25, 65, 140, 260, 440],
    bonusPerRankPct: 5,
  },
  {
    id: 'damage',
    title: 'Ordnance Calibrator',
    perRankLabel: '+5% Damage',
    accentColor: '#F43F5E',
    maxRank: ARMORY_MAX_RANK,
    costs: [25, 65, 140, 260, 440],
    bonusPerRankPct: 5,
  },
  {
    id: 'moveSpeed',
    title: 'Servo Thrusters',
    perRankLabel: '+5% Move Speed',
    accentColor: '#38BDF8',
    maxRank: ARMORY_MAX_RANK,
    costs: [25, 65, 140, 260, 440],
    bonusPerRankPct: 5,
  },
  {
    id: 'medalGain',
    title: 'Bounty Scrambler',
    perRankLabel: '+10% Medal Gain',
    accentColor: '#FACC15',
    maxRank: ARMORY_MAX_RANK,
    costs: [35, 90, 185, 340, 560],
    bonusPerRankPct: 10,
  },
  {
    id: 'rerollTokens',
    title: 'Tactical Reroll',
    perRankLabel: '+1 Start Reroll',
    accentColor: '#22D3EE',
    maxRank: ARMORY_MAX_RANK,
    costs: [45, 110, 220, 390, 635],
    bonusPerRankPct: 0,
  },
  {
    id: 'banishTokens',
    title: 'Arsenal Banish',
    perRankLabel: '+1 Start Banish',
    accentColor: '#FB7185',
    maxRank: ARMORY_MAX_RANK,
    costs: [45, 110, 220, 390, 635],
    bonusPerRankPct: 0,
  },
  {
    id: 'emergencySupply',
    title: 'Emergency Supply Drop',
    perRankLabel: '+1 Reroll & Banish / Boss',
    accentColor: '#F59E0B',
    maxRank: 3,
    costs: [120, 280, 540],
    bonusPerRankPct: 0,
  },
];

export function getArmoryActiveLabel(
  cfg: ArmoryUpgradeConfig,
  rank: number,
  lang: LanguageCode = DEFAULT_LANGUAGE
): string {
  const tr = getTranslations(lang);
  if (cfg.id === 'rerollTokens') {
    if (rank <= 0) return tr.common.inactive;
    return lang === 'fa' ? `+${rank} تعویض شروع` : `+${rank} Start Reroll`;
  }
  if (cfg.id === 'banishTokens') {
    if (rank <= 0) return tr.common.inactive;
    return lang === 'fa' ? `+${rank} حذف شروع` : `+${rank} Start Banish`;
  }
  if (cfg.id === 'emergencySupply') {
    if (rank <= 0) return tr.common.inactive;
    return lang === 'fa' ? `+${rank} سهمیه هر غول` : `+${rank} Each / Boss`;
  }
  if (rank <= 0) return tr.common.inactive;
  return lang === 'fa'
    ? `فعال +${rank * cfg.bonusPerRankPct}٪`
    : `Active +${rank * cfg.bonusPerRankPct}%`;
}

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
      rerollTokens: 0,
      banishTokens: 0,
      emergencySupply: 0,
    },
  };
}

function clampRank(val: unknown, maxRank = ARMORY_MAX_RANK): number {
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(maxRank, Math.floor(val)));
}

function resolveRankFromSources(
  sources: unknown[],
  maxRank = ARMORY_MAX_RANK,
  fallbackRank = 0
): number {
  for (let i = 0; i < sources.length; i++) {
    const val = sources[i];
    if (typeof val === 'boolean' || (typeof val === 'number' && Number.isFinite(val))) {
      return clampRank(val, maxRank);
    }
  }
  return fallbackRank;
}

type LegacyArmoryRanks = Partial<Record<keyof ArmoryRanks, unknown>> & {
  tacticalTokens?: unknown;
  reroll?: unknown;
  banish?: unknown;
  tacticalReroll?: unknown;
  arsenalBanish?: unknown;
  rerollUnlocked?: unknown;
  banishUnlocked?: unknown;
};

type LegacyMetaRoot = Partial<MetaProgression> & {
  tacticalTokens?: unknown;
  rerollUnlocked?: unknown;
  banishUnlocked?: unknown;
  tacticalReroll?: unknown;
  arsenalBanish?: unknown;
};

export function loadMetaProgression(): MetaProgression {
  const fallback = createDefaultMeta();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as LegacyMetaRoot;
    const medals =
      typeof parsed.medals === 'number' && Number.isFinite(parsed.medals)
        ? Math.max(0, Math.floor(parsed.medals))
        : 0;
    const totalMedalsEarned =
      typeof parsed.totalMedalsEarned === 'number' && Number.isFinite(parsed.totalMedalsEarned)
        ? Math.max(medals, Math.floor(parsed.totalMedalsEarned))
        : medals;
    const ranks = (parsed.armoryRanks ?? {}) as LegacyArmoryRanks;
    const legacyTactical = resolveRankFromSources(
      [ranks.tacticalTokens, parsed.tacticalTokens],
      1,
      0
    );

    return {
      medals,
      totalMedalsEarned,
      armoryRanks: {
        maxHp: clampRank(ranks.maxHp),
        damage: clampRank(ranks.damage),
        moveSpeed: clampRank(ranks.moveSpeed),
        medalGain: clampRank(ranks.medalGain),
        rerollTokens: resolveRankFromSources(
          [
            ranks.rerollTokens,
            ranks.tacticalReroll,
            ranks.reroll,
            ranks.rerollUnlocked,
            parsed.tacticalReroll,
            parsed.rerollUnlocked,
          ],
          ARMORY_MAX_RANK,
          legacyTactical
        ),
        banishTokens: resolveRankFromSources(
          [
            ranks.banishTokens,
            ranks.arsenalBanish,
            ranks.banish,
            ranks.banishUnlocked,
            parsed.arsenalBanish,
            parsed.banishUnlocked,
          ],
          ARMORY_MAX_RANK,
          legacyTactical
        ),
        emergencySupply: clampRank(ranks.emergencySupply, 3),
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

export function resetMetaProgression(): MetaProgression {
  const fresh = createDefaultMeta();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return fresh;
}

export function getArmoryUpgradeCost(id: ArmoryUpgradeId, currentRank: number): number | null {
  const cfg = ARMORY_UPGRADES.find((u) => u.id === id);
  if (!cfg || currentRank >= cfg.maxRank) return null;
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

export function isCharacterUnlocked(
  charId: CharacterId,
  totalMedalsEarned: number,
  claimedMilestones?: Partial<Record<MilestoneId, boolean>>
): boolean {
  const cfg = CHARACTERS[charId];
  if (cfg.unlockMilestoneId) {
    return Boolean(claimedMilestones?.[cfg.unlockMilestoneId]);
  }
  return totalMedalsEarned >= cfg.unlockMedals;
}

export function isThemeUnlocked(
  themeId: ThemeId,
  claimedMilestones?: Partial<Record<MilestoneId, boolean>>
): boolean {
  const cfg = THEMES[themeId];
  if (cfg.unlockMilestoneId) {
    return Boolean(claimedMilestones?.[cfg.unlockMilestoneId]);
  }
  return true;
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
  modeVictoryMultiplier = 1.0,
  threatBonusPct = 0,
  doctrineBonusPct = 0,
  bonusMedals = 0,
  modeCompletionBonus = 0,
  modeId: GameModeId = 'operation'
): RunMedalReward {
  const safeKills = Math.max(0, kills);
  const cappedPrimaryKills = Math.min(safeKills, 1000);
  const overflowKills = Math.max(0, safeKills - 1000);
  const combatMedals =
    Math.floor(cappedPrimaryKills * 0.04 + overflowKills * 0.015) + Math.max(0, bossKills) * 8;
  const survivalMedals = Math.floor(Math.max(0, timeSurvivedSec) / 30) * 2;
  const pickupMedals = Math.max(0, Math.round(bonusMedals));
  const baseAcquiredMedals = combatMedals + survivalMedals + pickupMedals;

  const isTimedVictory = victory && modeId !== 'endless';
  const resolvedCompletionBonus = isTimedVictory
    ? Math.max(0, Math.round(modeCompletionBonus))
    : 0;
  const victoryBonus = resolvedCompletionBonus;

  const medalGainMultiplier = 1 + medalGainRank * 0.1;
  const modeMultiplier = isTimedVictory ? modeVictoryMultiplier : 1.0;
  const threatMultiplier = 1 + Math.max(0, threatBonusPct) / 100;
  const doctrineMultiplier = 1 + Math.max(0, doctrineBonusPct) / 100;

  // Apply multipliers to combat/survival/clear bonus, then add pickup/fallback medals once (no double-count).
  const scalableBase = combatMedals + survivalMedals + resolvedCompletionBonus;
  let totalEarned =
    Math.round(
      scalableBase * medalGainMultiplier * modeMultiplier * threatMultiplier * doctrineMultiplier
    ) + pickupMedals;
  if (totalEarned === 0 && (safeKills > 0 || timeSurvivedSec >= 10)) {
    totalEarned = 5;
  }

  return {
    combatMedals,
    survivalMedals,
    victoryBonus,
    baseAcquiredMedals,
    modeCompletionBonus: resolvedCompletionBonus,
    medalGainMultiplier,
    modeMultiplier,
    threatBonusPct: Math.max(0, threatBonusPct),
    threatMultiplier,
    doctrineBonusPct: Math.max(0, doctrineBonusPct),
    bonusMedals: pickupMedals,
    totalEarned,
  };
}

export type CharacterThreatClears = Record<CharacterId, ThreatModifiersState>;

const THREAT_CLEARS_KEY = 'gridline_survivor_character_threats_v1';

export function createDefaultCharacterThreatClears(): CharacterThreatClears {
  return CHARACTER_LIST.reduce((acc, char) => {
    acc[char.id] = createDefaultThreatModifiers();
    return acc;
  }, {} as CharacterThreatClears);
}

export function loadCharacterThreatClears(): CharacterThreatClears {
  const fallback = createDefaultCharacterThreatClears();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(THREAT_CLEARS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Record<CharacterId, Partial<ThreatModifiersState>>>;
    for (let i = 0; i < CHARACTER_LIST.length; i++) {
      const id = CHARACTER_LIST[i].id;
      const entry = parsed?.[id];
      if (entry && typeof entry === 'object') {
        fallback[id] = {
          double_swarm: Boolean(entry.double_swarm),
          hyper_speed: Boolean(entry.hyper_speed),
          twin_air_wing: Boolean(entry.twin_air_wing),
        };
      }
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveCharacterThreatClears(clears: CharacterThreatClears): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(THREAT_CLEARS_KEY, JSON.stringify(clears));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function resetCharacterThreatClears(): CharacterThreatClears {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(THREAT_CLEARS_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return createDefaultCharacterThreatClears();
}

export function recordCharacterThreatClear(
  prev: CharacterThreatClears,
  charId: CharacterId,
  threats: ThreatModifiersState
): CharacterThreatClears {
  const current = prev[charId] ?? createDefaultThreatModifiers();
  const nextForChar: ThreatModifiersState = {
    double_swarm: current.double_swarm || threats.double_swarm,
    hyper_speed: current.hyper_speed || threats.hyper_speed,
    twin_air_wing: current.twin_air_wing || threats.twin_air_wing,
  };
  if (
    nextForChar.double_swarm === current.double_swarm &&
    nextForChar.hyper_speed === current.hyper_speed &&
    nextForChar.twin_air_wing === current.twin_air_wing
  ) {
    return prev;
  }
  const next: CharacterThreatClears = {
    ...prev,
    [charId]: nextForChar,
  };
  saveCharacterThreatClears(next);
  return next;
}

export const CAMERA_ZOOM_LEVELS: readonly CameraZoomLevel[] = [0.55, 0.65, 0.85];
export const DEFAULT_CAMERA_ZOOM: CameraZoomLevel = 0.65;
const CAMERA_ZOOM_STORAGE_KEY = 'gridline_survivor_zoom_v1';

function normalizeCameraZoom(val: unknown): CameraZoomLevel {
  if (typeof val === 'number') {
    if (Math.abs(val - 0.55) < 0.01) return 0.55;
    if (Math.abs(val - 0.65) < 0.01) return 0.65;
    if (Math.abs(val - 0.85) < 0.01) return 0.85;
  }
  return DEFAULT_CAMERA_ZOOM;
}

export function loadCameraZoom(): CameraZoomLevel {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_CAMERA_ZOOM;
  }
  try {
    const raw = window.localStorage.getItem(CAMERA_ZOOM_STORAGE_KEY);
    if (!raw) return DEFAULT_CAMERA_ZOOM;
    const parsed = Number.parseFloat(raw);
    return normalizeCameraZoom(parsed);
  } catch {
    return DEFAULT_CAMERA_ZOOM;
  }
}

export function saveCameraZoom(zoom: CameraZoomLevel): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(CAMERA_ZOOM_STORAGE_KEY, String(zoom));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getNextCameraZoom(current: CameraZoomLevel): CameraZoomLevel {
  const idx = CAMERA_ZOOM_LEVELS.indexOf(current);
  if (idx === -1) return DEFAULT_CAMERA_ZOOM;
  return CAMERA_ZOOM_LEVELS[(idx + 1) % CAMERA_ZOOM_LEVELS.length];
}

export function getCameraZoomLabel(
  zoom: CameraZoomLevel,
  lang: LanguageCode = DEFAULT_LANGUAGE
): string {
  return getTranslations(lang).zoomLabels[zoom] ?? getTranslations(lang).zoomLabels[0.65];
}

export type PerformanceMode = 'auto' | 'quality' | 'saver';

export interface GameSettings {
  language: LanguageCode;
  compactDescriptions: boolean;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  muted: boolean;
  hapticsEnabled: boolean;
  cameraZoom: CameraZoomLevel;
  performanceMode: PerformanceMode;
}

export const SETTINGS_STORAGE_KEY = 'gridline_survivor_settings_v1';
export const LANGUAGE_STORAGE_KEY = 'gridline_survivor_lang_v1';
export const COMPACT_DESCRIPTIONS_STORAGE_KEY = 'gridline_survivor_compact_desc_v1';
const HAPTICS_LEGACY_KEY = 'gridline_survivor_haptics_v1';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  language: DEFAULT_LANGUAGE,
  compactDescriptions: false,
  masterVolume: 0.85,
  sfxVolume: 1.0,
  musicVolume: 0.55,
  muted: false,
  hapticsEnabled: true,
  cameraZoom: DEFAULT_CAMERA_ZOOM,
  performanceMode: 'auto',
};

function clampUnit(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

function normalizePerformanceMode(val: unknown): PerformanceMode {
  if (val === 'quality' || val === 'saver' || val === 'auto') {
    return val;
  }
  return 'auto';
}

function normalizeLanguage(val: unknown, fallback: LanguageCode = DEFAULT_LANGUAGE): LanguageCode {
  if (val === 'en' || val === 'fa') {
    return val;
  }
  return fallback;
}

export function loadGameSettings(): GameSettings {
  const legacyZoom = loadCameraZoom();
  let legacyHaptics = true;
  let storedLang: LanguageCode = DEFAULT_LANGUAGE;
  let storedCompact = false;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const rawHap = window.localStorage.getItem(HAPTICS_LEGACY_KEY);
      if (rawHap === '0') legacyHaptics = false;
      const rawLang = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      storedLang = normalizeLanguage(rawLang, DEFAULT_LANGUAGE);
      const rawCompact = window.localStorage.getItem(COMPACT_DESCRIPTIONS_STORAGE_KEY);
      if (rawCompact === '1' || rawCompact === 'true') storedCompact = true;
    } catch {
      // Ignore storage errors
    }
  }

  const fallback: GameSettings = {
    ...DEFAULT_GAME_SETTINGS,
    language: storedLang,
    compactDescriptions: storedCompact,
    cameraZoom: legacyZoom,
    hapticsEnabled: legacyHaptics,
  };

  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      language: normalizeLanguage(parsed.language, fallback.language),
      compactDescriptions:
        typeof parsed.compactDescriptions === 'boolean'
          ? parsed.compactDescriptions
          : fallback.compactDescriptions,
      masterVolume: clampUnit(parsed.masterVolume, fallback.masterVolume),
      sfxVolume: clampUnit(parsed.sfxVolume, fallback.sfxVolume),
      musicVolume: clampUnit(parsed.musicVolume, fallback.musicVolume),
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : fallback.muted,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean'
          ? parsed.hapticsEnabled
          : fallback.hapticsEnabled,
      cameraZoom: normalizeCameraZoom(parsed.cameraZoom ?? fallback.cameraZoom),
      performanceMode: normalizePerformanceMode(parsed.performanceMode),
    };
  } catch {
    return fallback;
  }
}

export function saveGameSettings(settings: GameSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, settings.language);
    window.localStorage.setItem(
      COMPACT_DESCRIPTIONS_STORAGE_KEY,
      settings.compactDescriptions ? '1' : '0'
    );
    window.localStorage.setItem(CAMERA_ZOOM_STORAGE_KEY, String(settings.cameraZoom));
    window.localStorage.setItem(HAPTICS_LEGACY_KEY, settings.hapticsEnabled ? '1' : '0');
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export interface LastLoadout {
  characterId: CharacterId;
  themeId: ThemeId;
  modeId: GameModeId;
  doctrineId: TacticalDoctrineId;
  threatModifiers: ThreatModifiersState;
  hasPlayed: boolean;
}

export const LAST_LOADOUT_STORAGE_KEY = 'gridline_survivor_last_loadout_v1';

export function createDefaultLoadout(): LastLoadout {
  return {
    characterId: 'supreme_leader',
    themeId: 'desert',
    modeId: DEFAULT_GAME_MODE,
    doctrineId: 'standard',
    threatModifiers: createDefaultThreatModifiers(),
    hasPlayed: false,
  };
}

export function loadLastLoadout(): LastLoadout | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(LAST_LOADOUT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastLoadout>;
    const defaults = createDefaultLoadout();

    const characterId =
      typeof parsed.characterId === 'string' && parsed.characterId in CHARACTERS
        ? (parsed.characterId as CharacterId)
        : defaults.characterId;
    const themeId =
      typeof parsed.themeId === 'string' && parsed.themeId in THEMES
        ? (parsed.themeId as ThemeId)
        : defaults.themeId;
    const modeId =
      typeof parsed.modeId === 'string' && parsed.modeId in GAME_MODES
        ? (parsed.modeId as GameModeId)
        : defaults.modeId;
    const doctrineId =
      typeof parsed.doctrineId === 'string' && parsed.doctrineId in TACTICAL_DOCTRINE_MAP
        ? (parsed.doctrineId as TacticalDoctrineId)
        : defaults.doctrineId;
    const rawThreats = parsed.threatModifiers;
    const threatModifiers: ThreatModifiersState =
      rawThreats && typeof rawThreats === 'object'
        ? {
            double_swarm: Boolean(rawThreats.double_swarm),
            hyper_speed: Boolean(rawThreats.hyper_speed),
            twin_air_wing: Boolean(rawThreats.twin_air_wing),
          }
        : defaults.threatModifiers;

    return {
      characterId,
      themeId,
      modeId,
      doctrineId,
      threatModifiers,
      hasPlayed: Boolean(parsed.hasPlayed),
    };
  } catch {
    return null;
  }
}

export function saveLastLoadout(loadout: LastLoadout): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LAST_LOADOUT_STORAGE_KEY, JSON.stringify(loadout));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function resetLastLoadout(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(LAST_LOADOUT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
