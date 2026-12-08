import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Smartphone, Volume2, VolumeX } from 'lucide-react';
import { CharacterIcon } from './components/CharacterIcon';
import { UpgradeIcon } from './components/UpgradeIcon';
import { soundEngine } from './game/audio';
import { CHARACTER_LIST } from './game/characters';
import { SurvivalEngine } from './game/engine';
import { THEME_LIST, ThemeId } from './game/themes';
import { CharacterId, HudSnapshot, UpgradeId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE',
  characterId: 'supreme_leader',
  timeRemainingSec: 300,
  timeSurvivedSec: 0,
  hp: 140,
  maxHp: 140,
  xp: 0,
  xpToNext: 25,
  level: 1,
  kills: 0,
  gemsCollected: 0,
  upgradeChoices: [],
};

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SurvivalEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>('desert');
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>('supreme_leader');
  const [muted, setMuted] = useState(false);
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );

  // Initialize Canvas Engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SurvivalEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Enforce Landscape orientation check
  useEffect(() => {
    const checkOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortrait(portrait);
      engineRef.current?.setPortraitLocked(portrait);
      engineRef.current?.resize();
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  // Keyboard shortcuts 1/2/3 for level-up cards
  useEffect(() => {
    if (hud.gameState !== 'LEVEL_UP' || hud.upgradeChoices.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' && hud.upgradeChoices[0]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[0].id);
      } else if (e.key === '2' && hud.upgradeChoices[1]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[1].id);
      } else if (e.key === '3' && hud.upgradeChoices[2]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[2].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.gameState, hud.upgradeChoices]);

  const handleSelectTheme = useCallback((themeId: ThemeId) => {
    setSelectedTheme(themeId);
    engineRef.current?.setTheme(themeId);
  }, []);

  const handleSelectCharacter = useCallback((charId: CharacterId) => {
    setSelectedCharacter(charId);
    engineRef.current?.setCharacter(charId);
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startNewGame();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    const next = !soundEngine.isMuted();
    soundEngine.setMuted(next);
    setMuted(next);
  }, []);

  const handleSelectUpgrade = useCallback((id: UpgradeId) => {
    engineRef.current?.selectUpgrade(id);
  }, []);

  const handleReturnToTitle = useCallback(() => {
    engineRef.current?.returnToTitle();
  }, []);

  const hpPct = hud.maxHp > 0 ? Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100)) : 0;
  const xpPct = hud.xpToNext > 0 ? Math.max(0, Math.min(100, (hud.xp / hud.xpToNext) * 100)) : 0;

  const isPlayingHudVisible =
    hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED' || hud.gameState === 'LEVEL_UP';

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#090D16] select-none">
      {/* Single full-screen procedural 2D Canvas */}
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none"
        aria-label="Gridline Survivor arena"
      />

      {/* Active Gameplay HUD */}
      {isPlayingHudVisible && (
        <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col">
          {/* Top-edge XP Progress Bar */}
          <div
            className="w-full h-2.5 bg-slate-950/90 border-b border-slate-800/80 overflow-hidden"
            role="progressbar"
            aria-label="Experience progress"
            aria-valuenow={hud.xp}
            aria-valuemin={0}
            aria-valuemax={hud.xpToNext}
          >
            <div
              className="h-full bg-sky-400 transition-[width] duration-150 ease-out"
              style={{ width: `${xpPct}%` }}
            />
          </div>

          {/* Single-row tactical HUD */}
          <div className="flex items-center justify-between gap-3 px-3 py-1.5 sm:px-5 sm:py-2">
            {/* Left: Player Health Bar & Level */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center gap-2 bg-slate-950/85 border border-slate-700/80 rounded-lg px-2.5 py-1">
                <div className="w-24 sm:w-32 h-2.5 bg-slate-800 rounded-sm overflow-hidden border border-slate-950">
                  <div
                    className={`h-full transition-[width] duration-150 ease-out ${
                      hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <span className="font-mono text-xs font-bold tabular-nums text-slate-100 whitespace-nowrap">
                  HP {hud.hp}/{hud.maxHp}
                </span>
              </div>

              <div className="hidden xs:flex sm:flex items-center gap-2 text-xs font-semibold text-slate-200 bg-slate-950/80 border border-slate-800/80 rounded-lg px-2.5 py-1 whitespace-nowrap">
                <span className="font-mono tabular-nums text-sky-400">Lv {hud.level}</span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-slate-300">
                  {hud.xp}/{hud.xpToNext} XP
                </span>
              </div>
            </div>

            {/* Center: 5:00 Countdown Timer */}
            <div className="bg-slate-950/85 border border-slate-700/80 rounded-lg px-3.5 py-1 shadow-sm">
              <span
                className="font-mono text-base sm:text-lg font-bold tracking-wider tabular-nums text-slate-50"
                aria-label="Time remaining"
              >
                {formatClock(hud.timeRemainingSec)}
              </span>
            </div>

            {/* Right: Defeated Counter + Audio & Pause Controls */}
            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1.5 bg-slate-950/80 border border-slate-800/80 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-200 whitespace-nowrap">
                <span className="font-mono font-bold tabular-nums text-amber-400">{hud.kills}</span>
                <span className="text-slate-400">Defeated</span>
              </div>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="flex items-center justify-center w-10 h-10 rounded-lg bg-slate-950/85 border border-slate-700/80 text-slate-200 hover:text-white hover:border-slate-500 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handleTogglePause}
                aria-label={hud.gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
                className="flex items-center justify-center w-10 h-10 rounded-lg bg-slate-950/85 border border-slate-700/80 text-slate-200 hover:text-white hover:border-slate-500 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                {hud.gameState === 'PAUSED' ? (
                  <Play className="w-4 h-4 fill-current" />
                ) : (
                  <Pause className="w-4 h-4 fill-current" />
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Title Screen: Modular Theme Switcher + 3 Playable Toy-Soldier Characters */}
      {hud.gameState === 'TITLE' && !isPortrait && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/45">
          <section className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto rounded-2xl bg-slate-900/95 border-2 border-slate-800 p-3.5 sm:p-5 shadow-2xl">
            {/* Top Bar: Title + Theme Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-800">
              <h1
                className="text-xl sm:text-2xl font-bold tracking-tight text-slate-50 whitespace-nowrap"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Gridline Survivor
              </h1>

              <div
                className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800"
                role="radiogroup"
                aria-label="Arena theme"
              >
                {THEME_LIST.map((theme) => {
                  const active = selectedTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSelectTheme(theme.id)}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                        active
                          ? 'bg-slate-800 text-slate-50 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-slate-950 shrink-0"
                        style={{ backgroundColor: theme.swatchPrimary }}
                        aria-hidden="true"
                      />
                      <span>{theme.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Middle: 3 Playable Cartoon Character Cards */}
            <div
              className="mt-3 grid grid-cols-3 gap-2 sm:gap-3.5"
              role="radiogroup"
              aria-label="Select character"
            >
              {CHARACTER_LIST.map((char) => {
                const isSelected = selectedCharacter === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectCharacter(char.id)}
                    className={`flex flex-col items-center text-center rounded-xl p-2.5 sm:p-3.5 border-2 transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-sky-400 ${
                      isSelected
                        ? 'bg-slate-800 border-sky-400 shadow-md'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <CharacterIcon
                      id={char.id}
                      className="w-11 h-11 sm:w-14 sm:h-14 shrink-0"
                    />
                    <div
                      className="mt-1.5 text-xs sm:text-sm font-bold text-slate-50 leading-tight"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {char.name}
                    </div>
                    <div
                      className="mt-1 text-[11px] sm:text-xs font-semibold leading-tight"
                      style={{ color: char.accentColor }}
                    >
                      {char.weaponName}
                    </div>
                    <div className="mt-1 text-[10px] sm:text-[11px] text-slate-400 leading-snug">
                      {char.statSummary}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Action Bar */}
            <div className="mt-3.5 pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
              <p className="text-[11px] sm:text-xs text-slate-400 leading-snug">
                Drag anywhere or use WASD
                <span className="mx-1.5 text-slate-600" aria-hidden="true">
                  ·
                </span>
                Survive 05:00
              </p>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex items-center justify-center w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleStart}
                  className="min-h-[44px] px-8 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-base tracking-wide border-2 border-slate-950 shadow-[0_3px_0_#090D16] active:translate-y-0.5 active:shadow-[0_1px_0_#090D16] transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  START
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Level-Up Upgrade Selection (Large, thumb-friendly landscape cards) */}
      {hud.gameState === 'LEVEL_UP' && !isPortrait && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center p-2.5 sm:p-6 bg-slate-950/75"
          role="dialog"
          aria-modal="true"
          aria-labelledby="level-up-heading"
        >
          <section className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto rounded-2xl bg-slate-900 border-2 border-slate-700 p-3.5 sm:p-6 shadow-2xl">
            <div className="flex items-baseline justify-between gap-4 mb-3 sm:mb-4">
              <h2
                id="level-up-heading"
                className="text-xl sm:text-2xl font-bold text-slate-50"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Level {hud.level} Upgrade
              </h2>
              <span className="text-xs text-slate-400 font-medium whitespace-nowrap">
                Tap a card to equip
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              {hud.upgradeChoices.map((opt, idx) => {
                const rankLabel =
                  opt.category === 'Supply'
                    ? 'Bonus'
                    : opt.currentRank === 0
                      ? 'New · Lv 1'
                      : opt.nextRank >= opt.maxRank
                        ? `Lv ${opt.currentRank} → Max`
                        : `Lv ${opt.currentRank} → Lv ${opt.nextRank}`;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectUpgrade(opt.id)}
                    className="group flex flex-col justify-between text-left rounded-xl bg-slate-800/95 hover:bg-slate-800 border-2 border-slate-700 hover:border-sky-400 p-3 sm:p-4 min-h-[152px] sm:min-h-[188px] active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <UpgradeIcon id={opt.id} className="w-10 h-10 sm:w-12 sm:h-12 shrink-0" />
                        <span className="font-mono text-[11px] sm:text-xs font-semibold tabular-nums text-slate-400">
                          {idx + 1}
                        </span>
                      </div>

                      <div className="text-[11px] sm:text-xs text-slate-400 font-medium">
                        {opt.category}
                        <span className="mx-1.5 text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums" style={{ color: opt.accentColor }}>
                          {rankLabel}
                        </span>
                      </div>

                      <div
                        className="mt-1 text-sm sm:text-base font-bold text-slate-50 leading-snug"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {opt.title}
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs sm:text-[13px] text-slate-300 leading-snug">
                      {opt.effect}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Pause Modal */}
      {hud.gameState === 'PAUSED' && !isPortrait && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/70">
          <section className="w-full max-w-sm rounded-2xl bg-slate-900 border-2 border-slate-700 p-6 text-center shadow-2xl">
            <h2
              className="text-2xl font-bold text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Paused
            </h2>
            <p className="mt-1.5 text-xs text-slate-400 font-mono tabular-nums">
              {formatClock(hud.timeRemainingSec)} remaining · Level {hud.level}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="min-h-[44px] w-full px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm border-2 border-slate-950 active:scale-[0.98] transition-transform duration-150 whitespace-nowrap"
              >
                Resume
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleStart}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm border border-slate-600 active:scale-[0.98] transition-transform duration-150 whitespace-nowrap"
                >
                  Restart
                </button>
                <button
                  type="button"
                  onClick={handleReturnToTitle}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm border border-slate-600 active:scale-[0.98] transition-transform duration-150 whitespace-nowrap"
                >
                  Title Screen
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {(hud.gameState === 'VICTORY' || hud.gameState === 'GAME_OVER') && !isPortrait && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75">
          <section className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-slate-700 p-6 text-center shadow-2xl">
            <h2
              className={`text-2xl sm:text-3xl font-bold ${
                hud.gameState === 'VICTORY' ? 'text-emerald-400' : 'text-rose-400'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {hud.gameState === 'VICTORY' ? 'Sector Cleared' : 'Operative Down'}
            </h2>

            <div className="mt-4 grid grid-cols-4 gap-2 py-3 border-y border-slate-800 text-center">
              <div>
                <div className="text-xs text-slate-400">Survived</div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-100">
                  {formatClock(hud.timeSurvivedSec)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Level</div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-sky-400">
                  {hud.level}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Defeated</div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-amber-400">
                  {hud.kills}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">XP Gems</div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-emerald-400">
                  {hud.gemsCollected}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleStart}
                className="min-h-[46px] px-7 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#090D16] active:translate-y-0.5 transition-all duration-150 whitespace-nowrap"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={handleReturnToTitle}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-slate-600 active:scale-[0.98] transition-transform duration-150 whitespace-nowrap"
              >
                Title Screen
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Portrait Orientation Lock Overlay */}
      {isPortrait && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-slate-950 text-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rotate-heading"
        >
          <div className="relative flex items-center justify-center w-20 h-20 rounded-2xl bg-slate-900 border-2 border-slate-700 mb-5">
            <Smartphone className="w-9 h-9 text-sky-400 -rotate-90" />
            <RotateCcw className="w-5 h-5 text-slate-300 absolute -top-2 -right-2 bg-slate-950 rounded-full p-0.5" />
          </div>
          <h2
            id="rotate-heading"
            className="text-xl font-bold text-slate-50 text-balance"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Rotate device to Landscape
          </h2>
          <p className="mt-2 max-w-xs text-sm text-slate-400">
            Turn your phone sideways for full-width arena visibility and thumbstick control.
          </p>
        </div>
      )}
    </main>
  );
}
