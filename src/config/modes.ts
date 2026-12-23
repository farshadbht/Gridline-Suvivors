/**
 * Modular Session Duration & Pacing Configuration
 * ---------------------------------------------------------------------------
 * Defines the three playable session modes:
 * - blitz: 5-minute fast-paced run (1.0x XP curve, bosses at 2:30 & 4:30, 1.0x Medals)
 * - operation: 15-minute full operation (1.6x XP curve, 3 phases, bosses at 5:00, 10:00 & double-jet at 14:30, 2.0x Victory Medals)
 * - endless: Count-up survival mode (boss every 4:00, continuous per-minute scaling, records longest survival time)
 */

export type GameModeId = 'blitz' | 'operation' | 'endless';

export const DEFAULT_GAME_MODE: GameModeId = 'operation';

export interface GameModeConfig {
  id: GameModeId;
  label: string;
  shortLabel: string;
  description: string;
  /** Target duration in seconds, or null for Endless */
  durationSec: number | null;
  /** Multiplier applied to XP-to-next-level curve */
  xpCurveMultiplier: number;
  /** Multiplier applied to Medal reward on Victory */
  victoryMedalMultiplier: number;
  /** Fixed bonus medals granted ONLY when clearing a timed mode (0 for Endless) */
  completionBonusMedals: number;
}

export const GAME_MODES: Record<GameModeId, GameModeConfig> = {
  blitz: {
    id: 'blitz',
    label: '5 Min (Blitz)',
    shortLabel: '5m Blitz',
    description: 'Fast XP curve · Bosses at 2:30 & 4:30 · +25 Clear Bonus',
    durationSec: 300,
    xpCurveMultiplier: 1.0,
    victoryMedalMultiplier: 1.0,
    completionBonusMedals: 25,
  },
  operation: {
    id: 'operation',
    label: '15 Min (Full Operation)',
    shortLabel: '15m Operation',
    description: '1.6x XP pacing · 3 Phases + Double Boss · +75 Clear Bonus & 2.0x Victory Medals',
    durationSec: 900,
    xpCurveMultiplier: 1.6,
    victoryMedalMultiplier: 2.0,
    completionBonusMedals: 75,
  },
  endless: {
    id: 'endless',
    label: 'Endless',
    shortLabel: 'Endless',
    description: 'Timer counts up · Boss every 4:00 · 100% acquired medals banked',
    durationSec: null,
    xpCurveMultiplier: 1.25,
    victoryMedalMultiplier: 1.0,
    completionBonusMedals: 0,
  },
};

export const GAME_MODE_LIST: GameModeConfig[] = [
  GAME_MODES.blitz,
  GAME_MODES.operation,
  GAME_MODES.endless,
];
