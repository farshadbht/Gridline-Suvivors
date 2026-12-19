import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Ban,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  ListChecks,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  Share2,
  Shield,
  Smartphone,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
  ZoomOut,
} from 'lucide-react';
import { AchievementBanner } from './components/AchievementBanner';
import { ArsenalCodexModal } from './components/ArsenalCodexModal';
import { BattleRecordsModal } from './components/BattleRecordsModal';
import { CharacterIcon } from './components/CharacterIcon';
import { DevTestPanel } from './components/DevTestPanel';
import { SettingsModal } from './components/SettingsModal';
import { isPackagedNativeApp } from './hooks/usePWAInstall';
import { CharacterThreatBadges, EliteThreatBadges, ThreatIcon } from './components/ThreatBadgeIcon';
import { UnlocksModal } from './components/UnlocksModal';
import { UpgradeIcon } from './components/UpgradeIcon';
import { CHARACTER_LIST, CHARACTERS } from './config/characters';
import { MILESTONE_BY_ID, MilestoneConfig, MilestoneId } from './config/milestones';
import { DEFAULT_GAME_MODE, GAME_MODES, GAME_MODE_LIST, GameModeId } from './config/modes';
import { THEME_LIST, THEMES, ThemeId } from './config/themes';
import {
  EVOLUTION_BY_WEAPON,
  MAX_UPGRADE_RANK,
  UPGRADE_POOL,
  WeaponUpgradeId,
} from './config/weapons';
import {
  createDefaultThreatModifiers,
  getActiveThreatModifiers,
  getThreatMedalBonusPct,
  THREAT_MODIFIERS,
  ThreatModifierId,
  ThreatModifiersState,
} from './config/threats';
import { soundEngine } from './game/audio';
import { SurvivalEngine } from './game/engine';
import {
  ARMORY_UPGRADES,
  ArmoryUpgradeId,
  CAMERA_ZOOM_LEVELS,
  CHARACTER_MEDAL_MILESTONES,
  CharacterThreatClears,
  GameSettings,
  getArmoryActiveLabel,
  getArmoryUpgradeCost,
  getCameraZoomLabel,
  hasAffordableArmoryUpgrade,
  isCharacterUnlocked,
  isThemeUnlocked,
  loadCameraZoom,
  loadCharacterThreatClears,
  loadGameSettings,
  loadMetaProgression,
  MetaProgression,
  purchaseArmoryUpgrade,
  recordCharacterThreatClear,
  resetCharacterThreatClears,
  resetMetaProgression,
  saveGameSettings,
  saveMetaProgression,
} from './game/meta';
import {
  BattleRecord,
  clearBattleRecords,
  formatShareResultText,
  loadBattleRecords,
  loadEndlessBestSec,
  recordBattleRun,
  updateEndlessBestSec,
} from './game/records';
import {
  applyMilestoneProgressDelta,
  claimMilestoneReward,
  getUnclaimedMilestoneCount,
  loadUnlocksState,
  resetUnlocksState,
  UnlocksState,
} from './game/unlocks';
import {
  CameraZoomLevel,
  CharacterId,
  HudSnapshot,
  RunCompletePayload,
  TACTICAL_DOCTRINES,
  TACTICAL_DOCTRINE_MAP,
  TacticalDoctrineId,
  UpgradeOption,
} from './game/types';
import {
  formatLoc,
  getLocalizedEventText,
  getLocalizedUpgradeOption,
  getTranslations,
} from './i18n/translations';

type TitleStage = 'attract' | 'hub' | 'setup';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE',
  modeId: DEFAULT_GAME_MODE,
  gameSpeed: 1,
  cameraZoom: loadCameraZoom(),
  characterId: 'supreme_leader',
  themeId: 'desert',
  doctrineId: 'standard',
  timeRemainingSec: GAME_MODES[DEFAULT_GAME_MODE].durationSec ?? 0,
  timeSurvivedSec: 0,
  hp: 140,
  maxHp: 140,
  xp: 0,
  xpToNext: Math.round(25 * GAME_MODES[DEFAULT_GAME_MODE].xpCurveMultiplier),
  level: 1,
  kills: 0,
  gemsCollected: 0,
  highestWeaponName: 'Homing Micro-Missiles',
  highestWeaponLevel: 1,
  highestWeaponEvolved: false,
  ranks: {
    homing_missiles: 1,
    isotope_orbs: 0,
    mortar_shells: 0,
    emp_pulse: 0,
    gauss_slug: 0,
    sentry_turret: 0,
    combat_boots: 0,
    radar_magnet: 0,
    reactive_plating: 0,
    capacitor_coil: 0,
    gyro_stabilizer: 0,
    targeting_optics: 0,
  },
  evolutions: {
    swarm_barrage: false,
    plasma_sawblades: false,
    carpet_bombing: false,
    ion_storm: false,
    railgun_lance: false,
    autonomous_bastion: false,
  },
  upgradeChoices: [],
  rerollsRemaining: 2,
  banishesRemaining: 2,
  threatModifiers: createDefaultThreatModifiers(),
  lastRunMedals: null,
  activeEvent: null,
  ultimateName: null,
  ultimateChargePct: 0,
  overclockSec: 0,
  bonusMedals: 0,
};

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function isDocumentFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
}

function canUseBrowserFullscreen(): boolean {
  if (typeof document === 'undefined' || isPackagedNativeApp()) return false;
  const rootEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  return (
    typeof rootEl.requestFullscreen === 'function' ||
    typeof rootEl.webkitRequestFullscreen === 'function'
  );
}

function isStandaloneOrFullscreenDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    isPackagedNativeApp() ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function syncNativeImmersiveBars(): void {
  if (typeof window === 'undefined') return;
  try {
    const cap = (
      window as unknown as {
        Capacitor?: {
          isNativePlatform?: () => boolean;
          Plugins?: {
            StatusBar?: {
              setOverlaysWebView?: (opts: { overlay: boolean }) => Promise<void> | void;
              hide?: () => Promise<void> | void;
            };
            SystemBars?: {
              hide?: (opts?: { bar?: string }) => Promise<void> | void;
            };
          };
        };
      }
    ).Capacitor;
    if (!cap || (typeof cap.isNativePlatform === 'function' && !cap.isNativePlatform())) {
      return;
    }
    const statusBar = cap.Plugins?.StatusBar;
    if (statusBar) {
      if (typeof statusBar.setOverlaysWebView === 'function') {
        const res = statusBar.setOverlaysWebView({ overlay: true });
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
      if (typeof statusBar.hide === 'function') {
        const res = statusBar.hide();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    }
    const systemBars = cap.Plugins?.SystemBars;
    if (systemBars && typeof systemBars.hide === 'function') {
      const res = systemBars.hide();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    }
  } catch {
    // Ignore missing or unsupported native bar plugins in WebView
  }
}

function enterFullscreenAndLockLandscape(): void {
  if (typeof document === 'undefined') return;
  syncNativeImmersiveBars();
  if (!isStandaloneOrFullscreenDisplay()) {
    try {
      const rootEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (!isDocumentFullscreen()) {
        if (typeof rootEl.requestFullscreen === 'function') {
          const res = rootEl.requestFullscreen();
          if (res && typeof res.catch === 'function') {
            res.catch(() => {});
          }
        } else if (typeof rootEl.webkitRequestFullscreen === 'function') {
          const res = rootEl.webkitRequestFullscreen();
          if (res && typeof res.catch === 'function') {
            res.catch(() => {});
          }
        }
      }
    } catch {
      // Ignore fullscreen rejections in unsupported browsers or restricted iframes
    }
  }

  try {
    const orientation =
      typeof screen !== 'undefined'
        ? (screen.orientation as ScreenOrientation & {
            lock?: (orientation: string) => Promise<void>;
          })
        : undefined;
    if (orientation && typeof orientation.lock === 'function') {
      const lockRes = orientation.lock('landscape');
      if (lockRes && typeof lockRes.catch === 'function') {
        lockRes.catch(() => {});
      }
    }
  } catch {
    // Ignore unsupported orientation lock errors
  }
}

function exitFullscreenSafe(): void {
  if (typeof document === 'undefined') return;
  try {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    if (typeof document.exitFullscreen === 'function' && document.fullscreenElement) {
      const res = document.exitFullscreen();
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    } else if (typeof doc.webkitExitFullscreen === 'function' && doc.webkitFullscreenElement) {
      const res = doc.webkitExitFullscreen();
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    }
  } catch {
    // Ignore fullscreen exit errors
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SurvivalEngine | null>(null);

  const [meta, setMeta] = useState<MetaProgression>(() => loadMetaProgression());
  const [characterThreats, setCharacterThreats] = useState<CharacterThreatClears>(() =>
    loadCharacterThreatClears()
  );
  const [records, setRecords] = useState<BattleRecord[]>(() => loadBattleRecords());
  const [endlessBestSec, setEndlessBestSec] = useState<number>(() => loadEndlessBestSec());
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [arsenalOpen, setArsenalOpen] = useState(false);
  const [unlocksOpen, setUnlocksOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [titleStage, setTitleStage] = useState<TitleStage>('attract');
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [unlocks, setUnlocks] = useState<UnlocksState>(() => loadUnlocksState());
  const unlocksRef = useRef<UnlocksState>(unlocks);
  const [bannerQueue, setBannerQueue] = useState<MilestoneConfig[]>([]);
  const [activeBanner, setActiveBanner] = useState<MilestoneConfig | null>(null);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [banishMode, setBanishMode] = useState(false);
  const [banishNotice, setBanishNotice] = useState<{ title: string; slotIndex: number } | null>(
    null
  );
  const banishNoticeTimerRef = useRef<number | null>(null);
  const [shareFeedback, setShareFeedback] = useState<'idle' | 'copied' | 'shared'>('idle');
  const [devPanelOpen, setDevPanelOpen] = useState(false);
  const devTapCountRef = useRef(0);
  const devLastTapRef = useRef(0);
  const firstTapFullscreenRef = useRef(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>('desert');
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>('supreme_leader');
  const [selectedMode, setSelectedMode] = useState<GameModeId>(DEFAULT_GAME_MODE);
  const [selectedDoctrine, setSelectedDoctrine] = useState<TacticalDoctrineId>('standard');
  const [buildDrawerOpen, setBuildDrawerOpen] = useState(false);
  const [selectedThreats, setSelectedThreats] = useState<ThreatModifiersState>(() =>
    createDefaultThreatModifiers()
  );
  const muted = settings.muted;
  const hapticsEnabled = settings.hapticsEnabled;
  const [fullscreenSupported] = useState<boolean>(() => canUseBrowserFullscreen());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isDocumentFullscreen());
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );

  // Initialize Canvas Engine & auto-unlock Web Audio on first user gesture
  useEffect(() => {
    const unbindAudio = soundEngine.bindAutoUnlock();
    const canvas = canvasRef.current;
    if (!canvas) {
      return () => {
        unbindAudio();
      };
    }

    const initialMeta = loadMetaProgression();
    const engine = new SurvivalEngine(
      canvas,
      (snapshot) => {
        setHud(snapshot);
      },
      (payload: RunCompletePayload) => {
        setShareFeedback('idle');
        setMeta((prev) => {
          const next: MetaProgression = {
            medals: prev.medals + payload.reward.totalEarned,
            totalMedalsEarned: prev.totalMedalsEarned + payload.reward.totalEarned,
            armoryRanks: prev.armoryRanks,
          };
          saveMetaProgression(next);
          return next;
        });
        const updatedRecords = recordBattleRun({
          modeId: payload.modeId,
          characterId: payload.characterId,
          themeId: payload.themeId,
          doctrineId: payload.doctrineId,
          timeSurvivedSec: payload.timeSurvivedSec,
          kills: payload.kills,
          highestWeaponName: payload.highestWeaponName,
          highestWeaponLevel: payload.highestWeaponLevel,
          highestWeaponEvolved: payload.highestWeaponEvolved,
          victory: payload.victory,
        });
        setRecords(updatedRecords);
        if (payload.modeId === 'endless') {
          setEndlessBestSec(updateEndlessBestSec(payload.timeSurvivedSec));
        }
        if (payload.victory) {
          setCharacterThreats((prev) =>
            recordCharacterThreatClear(prev, payload.characterId, payload.threatModifiers)
          );
        }
      },
      initialMeta.armoryRanks,
      (delta) => {
        const prev = unlocksRef.current;
        const { nextState, newlyUnlocked, changed } = applyMilestoneProgressDelta(
          prev,
          delta,
          true
        );
        if (changed) {
          unlocksRef.current = nextState;
          setUnlocks(nextState);
        }
        if (newlyUnlocked.length > 0) {
          soundEngine.playAchievementUnlock();
          setBannerQueue((q) => [...q, ...newlyUnlocked]);
        }
      }
    );
    const initialSettings = loadGameSettings();
    soundEngine.setMasterVolume(initialSettings.masterVolume);
    soundEngine.setSfxVolume(initialSettings.sfxVolume);
    soundEngine.setMuted(initialSettings.muted);
    soundEngine.setHapticsEnabled(initialSettings.hapticsEnabled);
    engine.setCameraZoom(initialSettings.cameraZoom);
    engine.setPerformanceMode(initialSettings.performanceMode);
    engine.setLanguage(initialSettings.language);

    engineRef.current = engine;
    engine.startLoop();

    return () => {
      unbindAudio();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Sync document language, RTL/LTR direction, and title with saved preference
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = settings.language;
    document.documentElement.dir = settings.language === 'fa' ? 'rtl' : 'ltr';
    document.title = 'Gridline: بازی اکشن بقا';
  }, [settings.language]);

  // Sequentially display queued live achievement banners
  useEffect(() => {
    if (activeBanner || bannerQueue.length === 0) return;
    const [next, ...rest] = bannerQueue;
    setBannerQueue(rest);
    setActiveBanner(next);
    setBannerVisible(false);

    const showTimer = window.setTimeout(() => {
      setBannerVisible(true);
    }, 20);
    const hideTimer = window.setTimeout(() => {
      setBannerVisible(false);
    }, 3400);
    const clearTimer = window.setTimeout(() => {
      setActiveBanner(null);
    }, 3750);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(clearTimer);
    };
  }, [activeBanner, bannerQueue]);

  // Prevent accidental pinch-to-zoom, pull-to-refresh, and long-press selection on mobile browsers
  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
        return;
      }
      const target = e.target as HTMLElement | null;
      if (!target || !target.closest('.overflow-y-auto')) {
        e.preventDefault();
      }
    };

    const onPrevent = (e: Event) => {
      e.preventDefault();
    };

    document.addEventListener('touchstart', onTouchStart, { passive: false });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('gesturestart', onPrevent, { passive: false });
    document.addEventListener('gesturechange', onPrevent, { passive: false });
    document.addEventListener('contextmenu', onPrevent);

    return () => {
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('gesturestart', onPrevent);
      document.removeEventListener('gesturechange', onPrevent);
      document.removeEventListener('contextmenu', onPrevent);
    };
  }, []);

  // Enforce Landscape orientation check & sync fullscreen state
  useEffect(() => {
    const checkOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortrait(portrait);
      engineRef.current?.setPortraitLocked(portrait);
      engineRef.current?.resize();
    };

    const syncFullscreen = () => {
      setIsFullscreen(isDocumentFullscreen());
      engineRef.current?.resize();
    };

    const onFirstTap = () => {
      if (firstTapFullscreenRef.current) return;
      firstTapFullscreenRef.current = true;
      enterFullscreenAndLockLandscape();
    };

    const handleResume = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      syncNativeImmersiveBars();
      checkOrientation();
    };

    syncNativeImmersiveBars();
    checkOrientation();
    syncFullscreen();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    window.addEventListener('focus', handleResume);
    window.addEventListener('pageshow', handleResume);
    document.addEventListener('visibilitychange', handleResume);
    const screenOrientation =
      typeof screen !== 'undefined' ? screen.orientation : undefined;
    if (screenOrientation && typeof screenOrientation.addEventListener === 'function') {
      screenOrientation.addEventListener('change', checkOrientation);
    }
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    document.addEventListener('click', onFirstTap, { once: true, capture: true });
    document.addEventListener('touchend', onFirstTap, { once: true, capture: true });
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('pageshow', handleResume);
      document.removeEventListener('visibilitychange', handleResume);
      if (screenOrientation && typeof screenOrientation.removeEventListener === 'function') {
        screenOrientation.removeEventListener('change', checkOrientation);
      }
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
      document.removeEventListener('click', onFirstTap, { capture: true });
      document.removeEventListener('touchend', onFirstTap, { capture: true });
    };
  }, []);

  // Reset banish mode, confirmation notice, and build drawer when changing states
  useEffect(() => {
    if (hud.gameState !== 'LEVEL_UP') {
      setBanishMode(false);
      setBanishNotice(null);
      if (banishNoticeTimerRef.current !== null) {
        window.clearTimeout(banishNoticeTimerRef.current);
        banishNoticeTimerRef.current = null;
      }
    }
    if (hud.gameState !== 'PLAYING' && hud.gameState !== 'PAUSED') {
      setBuildDrawerOpen(false);
    }
  }, [hud.gameState]);

  // Press anything to start on initial Attract / Title Screen
  const handleDismissAttract = useCallback(() => {
    soundEngine.unlock();
    enterFullscreenAndLockLandscape();
    soundEngine.playPurchase();
    setTitleStage('hub');
  }, []);

  useEffect(() => {
    if (
      hud.gameState !== 'TITLE' ||
      titleStage !== 'attract' ||
      isPortrait ||
      devPanelOpen ||
      settingsOpen ||
      armoryOpen ||
      recordsOpen ||
      arsenalOpen ||
      unlocksOpen
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
      handleDismissAttract();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hud.gameState,
    titleStage,
    isPortrait,
    devPanelOpen,
    settingsOpen,
    armoryOpen,
    recordsOpen,
    arsenalOpen,
    unlocksOpen,
    handleDismissAttract,
  ]);

  // Keyboard shortcuts 1/2/3/4 for level-up cards (disabled during banish targeting; Escape cancels banish)
  useEffect(() => {
    if (hud.gameState !== 'LEVEL_UP' || hud.upgradeChoices.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && banishMode) {
        setBanishMode(false);
        return;
      }
      if (banishMode) return;
      if (e.key === '1' && hud.upgradeChoices[0]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[0].id);
      } else if (e.key === '2' && hud.upgradeChoices[1]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[1].id);
      } else if (e.key === '3' && hud.upgradeChoices[2]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[2].id);
      } else if (e.key === '4' && hud.upgradeChoices[3]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[3].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.gameState, hud.upgradeChoices, banishMode]);

  const handleSelectTheme = useCallback(
    (themeId: ThemeId) => {
      if (!isThemeUnlocked(themeId, unlocks.claimed)) return;
      setSelectedTheme(themeId);
      engineRef.current?.setTheme(themeId);
    },
    [unlocks.claimed]
  );

  const handleSelectMode = useCallback((modeId: GameModeId) => {
    setSelectedMode(modeId);
    engineRef.current?.setMode(modeId);
  }, []);

  const handleSelectDoctrine = useCallback((doctrineId: TacticalDoctrineId) => {
    soundEngine.unlock();
    setSelectedDoctrine(doctrineId);
    engineRef.current?.setDoctrine(doctrineId);
  }, []);

  const handleToggleThreat = useCallback((threatId: ThreatModifierId) => {
    soundEngine.unlock();
    setSelectedThreats((prev) => {
      const next: ThreatModifiersState = {
        ...prev,
        [threatId]: !prev[threatId],
      };
      engineRef.current?.setThreatModifiers(next);
      return next;
    });
  }, []);

  const handleSelectCharacter = useCallback(
    (charId: CharacterId) => {
      if (!isCharacterUnlocked(charId, meta.totalMedalsEarned, unlocks.claimed)) return;
      setSelectedCharacter(charId);
      engineRef.current?.setCharacter(charId);
    },
    [meta.totalMedalsEarned, unlocks.claimed]
  );

  const handleClaimMilestone = useCallback((milestoneId: MilestoneId) => {
    soundEngine.unlock();
    const res = claimMilestoneReward(unlocksRef.current, milestoneId);
    if (!res) return;
    unlocksRef.current = res.nextState;
    setUnlocks(res.nextState);

    const { reward } = res.milestone;
    if (reward.type === 'medals') {
      soundEngine.playPurchase();
      setMeta((prev) => {
        const next: MetaProgression = {
          medals: prev.medals + reward.amount,
          totalMedalsEarned: prev.totalMedalsEarned + reward.amount,
          armoryRanks: prev.armoryRanks,
        };
        saveMetaProgression(next);
        return next;
      });
    } else {
      soundEngine.playEvolution();
    }
  }, []);

  const handleBuyArmoryUpgrade = useCallback((upgradeId: ArmoryUpgradeId) => {
    soundEngine.unlock();
    setMeta((prev) => {
      const next = purchaseArmoryUpgrade(prev, upgradeId);
      if (!next) return prev;
      soundEngine.playPurchase();
      engineRef.current?.setArmoryRanks(next.armoryRanks);
      return next;
    });
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    soundEngine.unlock();
    setSettings((prev) => {
      const next: GameSettings = { ...prev, ...patch };
      saveGameSettings(next);
      if (patch.masterVolume !== undefined) {
        soundEngine.setMasterVolume(next.masterVolume);
      }
      if (patch.sfxVolume !== undefined) {
        soundEngine.setSfxVolume(next.sfxVolume);
      }
      if (patch.muted !== undefined) {
        soundEngine.setMuted(next.muted);
      }
      if (patch.hapticsEnabled !== undefined) {
        soundEngine.setHapticsEnabled(next.hapticsEnabled);
      }
      if (patch.cameraZoom !== undefined) {
        engineRef.current?.setCameraZoom(next.cameraZoom);
      }
      if (patch.performanceMode !== undefined) {
        engineRef.current?.setPerformanceMode(next.performanceMode);
      }
      if (patch.language !== undefined) {
        engineRef.current?.setLanguage(next.language);
      }
      return next;
    });
  }, []);

  const handleResetSaveData = useCallback(() => {
    soundEngine.unlock();
    const freshMeta = resetMetaProgression();
    const freshThreats = resetCharacterThreatClears();
    clearBattleRecords();
    const freshUnlocks = resetUnlocksState();
    const defaultThreats = createDefaultThreatModifiers();

    setMeta(freshMeta);
    setCharacterThreats(freshThreats);
    setRecords([]);
    setEndlessBestSec(0);
    unlocksRef.current = freshUnlocks;
    setUnlocks(freshUnlocks);
    setBannerQueue([]);
    setActiveBanner(null);
    setBannerVisible(false);
    setSelectedCharacter('supreme_leader');
    setSelectedTheme('desert');
    setSelectedDoctrine('standard');
    setSelectedThreats(defaultThreats);

    engineRef.current?.setArmoryRanks(freshMeta.armoryRanks);
    engineRef.current?.setCharacter('supreme_leader');
    engineRef.current?.setTheme('desert');
    engineRef.current?.setDoctrine('standard');
    engineRef.current?.setThreatModifiers(defaultThreats);
  }, []);

  const handleOpenArmoryFromSummary = useCallback(() => {
    engineRef.current?.returnToTitle();
    setTitleStage('hub');
    setRecordsOpen(false);
    setArsenalOpen(false);
    setUnlocksOpen(false);
    setSettingsOpen(false);
    setArmoryOpen(true);
  }, []);

  const handleStart = useCallback(() => {
    enterFullscreenAndLockLandscape();
    setArmoryOpen(false);
    setRecordsOpen(false);
    setArsenalOpen(false);
    setUnlocksOpen(false);
    setSettingsOpen(false);
    setBanishMode(false);
    setShareFeedback('idle');
    engineRef.current?.startNewGame();
  }, []);

  const handleTogglePause = useCallback(() => {
    setSettingsOpen(false);
    engineRef.current?.togglePause();
  }, []);

  const handleToggleSpeed = useCallback(() => {
    engineRef.current?.toggleGameSpeed();
  }, []);

  const handleCycleZoom = useCallback(() => {
    soundEngine.unlock();
    engineRef.current?.cycleCameraZoom();
    setSettings((prev) => {
      const nextZoom =
        CAMERA_ZOOM_LEVELS[
          (CAMERA_ZOOM_LEVELS.indexOf(prev.cameraZoom) + 1) % CAMERA_ZOOM_LEVELS.length
        ] ?? 0.65;
      const next = { ...prev, cameraZoom: nextZoom };
      saveGameSettings(next);
      return next;
    });
  }, []);

  const handleSetZoom = useCallback(
    (zoom: CameraZoomLevel) => {
      handleUpdateSettings({ cameraZoom: zoom });
    },
    [handleUpdateSettings]
  );

  const handleToggleFullscreen = useCallback(() => {
    soundEngine.unlock();
    if (isDocumentFullscreen()) {
      exitFullscreenSafe();
    } else {
      enterFullscreenAndLockLandscape();
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    handleUpdateSettings({ muted: !settings.muted });
  }, [handleUpdateSettings, settings.muted]);

  const handleToggleHaptics = useCallback(() => {
    handleUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled });
  }, [handleUpdateSettings, settings.hapticsEnabled]);

  const handleRerollUpgrades = useCallback(() => {
    soundEngine.unlock();
    setBanishMode(false);
    setBanishNotice(null);
    if (banishNoticeTimerRef.current !== null) {
      window.clearTimeout(banishNoticeTimerRef.current);
      banishNoticeTimerRef.current = null;
    }
    engineRef.current?.rerollUpgrades();
  }, []);

  const handleToggleBanishMode = useCallback(() => {
    soundEngine.unlock();
    setBanishMode((prev) => !prev);
  }, []);

  const handleUpgradeCardClick = useCallback(
    (opt: UpgradeOption, slotIndex: number) => {
      if (banishMode) {
        if (opt.category === 'Weapon' || opt.category === 'Passive') {
          const ok = engineRef.current?.banishUpgrade(opt.id);
          setBanishMode(false);
          if (ok) {
            const locTitle = getLocalizedUpgradeOption(opt, settings.language).title;
            setBanishNotice({ title: locTitle, slotIndex });
            if (banishNoticeTimerRef.current !== null) {
              window.clearTimeout(banishNoticeTimerRef.current);
            }
            banishNoticeTimerRef.current = window.setTimeout(() => {
              setBanishNotice(null);
              banishNoticeTimerRef.current = null;
            }, 1800);
          }
        }
        return;
      }
      engineRef.current?.selectUpgrade(opt.id);
    },
    [banishMode, settings.language]
  );

  const handleReturnToTitle = useCallback(() => {
    setArmoryOpen(false);
    setRecordsOpen(false);
    setArsenalOpen(false);
    setUnlocksOpen(false);
    setSettingsOpen(false);
    setBanishMode(false);
    setShareFeedback('idle');
    setTitleStage('hub');
    engineRef.current?.returnToTitle();
  }, []);

  const handleShareResult = useCallback(async () => {
    const text = formatShareResultText({
      victory: hud.gameState === 'VICTORY',
      modeId: hud.modeId,
      characterId: hud.characterId,
      themeId: hud.themeId,
      doctrineId: hud.doctrineId,
      timeSurvivedSec: hud.timeSurvivedSec,
      kills: hud.kills,
      highestWeaponName: hud.highestWeaponName,
      highestWeaponLevel: hud.highestWeaponLevel,
      highestWeaponEvolved: hud.highestWeaponEvolved,
      language: settings.language,
    });

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: getTranslations(settings.language).common.gameTitleFull,
          text,
        });
        setShareFeedback('shared');
        window.setTimeout(() => setShareFeedback('idle'), 2200);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fall through to clipboard copy if share sheet fails in restricted contexts
      }
    }

    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setShareFeedback('copied');
      window.setTimeout(() => setShareFeedback('idle'), 2200);
    }
  }, [hud, settings.language]);

  const handleVersionTap = useCallback(() => {
    const now = Date.now();
    if (now - devLastTapRef.current > 2000) {
      devTapCountRef.current = 0;
    }
    devLastTapRef.current = now;
    devTapCountRef.current += 1;
    if (devTapCountRef.current >= 5) {
      devTapCountRef.current = 0;
      setDevPanelOpen((prev) => !prev);
    }
  }, []);

  const handleDevLevelUp = useCallback(() => {
    engineRef.current?.devLevelUp();
  }, []);

  const handleDevSpawnBoss = useCallback(() => {
    engineRef.current?.devSpawnBossNow();
  }, []);

  const handleDevHealFull = useCallback(() => {
    engineRef.current?.devHealFull();
  }, []);

  const handleDevAddMedals = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playPurchase();
    setMeta((prev) => {
      const next: MetaProgression = {
        medals: prev.medals + 500,
        totalMedalsEarned: prev.totalMedalsEarned + 500,
        armoryRanks: prev.armoryRanks,
      };
      saveMetaProgression(next);
      return next;
    });
  }, []);

  const canAffordAnyArmory = hasAffordableArmoryUpgrade(meta);
  const unclaimedUnlocksCount = getUnclaimedMilestoneCount(unlocks);
  const lang = settings.language;
  const isRtl = lang === 'fa';
  const tr = getTranslations(lang);
  const pctSign = isRtl ? '٪' : '%';
  const zoomMult = isRtl ? '×' : 'x';

  const hpPct = hud.maxHp > 0 ? Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100)) : 0;
  const xpPct = hud.xpToNext > 0 ? Math.max(0, Math.min(100, (hud.xp / hud.xpToNext) * 100)) : 0;

  const isPlayingHudVisible =
    hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED' || hud.gameState === 'LEVEL_UP';

  const activeDoctrine = TACTICAL_DOCTRINE_MAP[hud.doctrineId];
  const activeDoctrineLoc = tr.doctrines[hud.doctrineId];
  const activeWeapons = isPlayingHudVisible
    ? UPGRADE_POOL.filter((entry) => entry.category === 'Weapon' && hud.ranks[entry.id] > 0)
    : [];
  const activePassives = isPlayingHudVisible
    ? UPGRADE_POOL.filter((entry) => entry.category === 'Passive' && hud.ranks[entry.id] > 0)
    : [];
  const localizedActiveEvent =
    hud.activeEvent && hud.gameState === 'PLAYING'
      ? getLocalizedEventText(hud.activeEvent, lang)
      : null;

  return (
    <main
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#090D16] select-none"
    >
      {/* Single full-screen procedural 2D Canvas */}
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none"
        aria-label={tr.common.gameTitleFull}
      />

      {/* Active Gameplay HUD */}
      {isPlayingHudVisible && (
        <header className="hud-safe-top pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col">
          {/* Top-edge XP Progress Bar */}
          <div
            className="w-full h-2 bg-slate-950/90 border-b border-slate-800/80 overflow-hidden"
            role="progressbar"
            aria-label={isRtl ? 'نوار تجربه' : 'Experience progress'}
            aria-valuenow={hud.xp}
            aria-valuemin={0}
            aria-valuemax={hud.xpToNext}
          >
            <div
              className="h-full bg-sky-400 transition-[width] duration-150 ease-out"
              style={{ width: `${xpPct}%` }}
            />
          </div>

          {/* Single-row tactical HUD with Safe Area Insets */}
          <div className="hud-safe-x flex items-center justify-between gap-2 py-1 sm:py-1.5">
            {/* Start: Player Health Bar & Level */}
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex items-center gap-1.5 bg-slate-950/85 border border-slate-700/80 rounded-lg px-2 py-1">
                <div className="w-20 sm:w-28 h-2 bg-slate-800 rounded-sm overflow-hidden border border-slate-950">
                  <div
                    className={`h-full transition-[width] duration-150 ease-out ${
                      hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] sm:text-xs font-bold tabular-nums text-slate-100 whitespace-nowrap">
                  {tr.hud.hp} <span dir="ltr">{hud.hp}/{hud.maxHp}</span>
                </span>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-slate-200 bg-slate-950/80 border border-slate-800/80 rounded-lg px-2 py-1 whitespace-nowrap">
                <span className="font-mono tabular-nums text-sky-400">
                  {tr.common.lv} {hud.level}
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span dir="ltr" className="font-mono tabular-nums text-slate-300">
                  {hud.xp}/{hud.xpToNext} XP
                </span>
              </div>

              {hud.overclockSec > 0 && (
                <div className="flex items-center gap-1 bg-cyan-950/90 border border-cyan-400/80 rounded-lg px-2 py-1 text-[10px] sm:text-[11px] font-mono font-bold tabular-nums text-cyan-300 whitespace-nowrap shadow-sm">
                  <Zap className="w-3 h-3 text-amber-300 fill-current shrink-0" aria-hidden="true" />
                  <span>
                    {tr.hud.overclockActive} {hud.overclockSec}
                    {tr.common.secondsShort}
                  </span>
                </div>
              )}

              {hud.bonusMedals > 0 && (
                <div
                  dir="ltr"
                  className="hidden sm:flex items-center gap-1 bg-amber-950/85 border border-amber-500/70 rounded-lg px-1.5 py-1 text-[10px] sm:text-[11px] font-mono font-bold tabular-nums text-amber-300 whitespace-nowrap"
                >
                  <Award className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>+{hud.bonusMedals}</span>
                </div>
              )}
            </div>

            {/* Center: Countdown Timer (or Endless Count-Up Timer) */}
            <div
              dir="ltr"
              className="flex items-center gap-1 bg-slate-950/85 border border-slate-700/80 rounded-lg px-2.5 sm:px-3 py-0.5 sm:py-1 shadow-sm"
            >
              {hud.modeId === 'endless' && (
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400">
                  ∞
                </span>
              )}
              <span
                className="font-mono text-sm sm:text-base font-bold tracking-wider tabular-nums text-slate-50"
                aria-label={hud.modeId === 'endless' ? tr.endScreen.timeSurvived : tr.hud.endlessTag}
              >
                {formatClock(
                  hud.modeId === 'endless' ? hud.timeSurvivedSec : hud.timeRemainingSec
                )}
              </span>
            </div>

            {/* End: Defeated Counter + Zoom, 1x/2x Speed, Mute, Fullscreen & Pause Controls */}
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
              <div className="hidden md:flex items-center gap-1.5 bg-slate-950/80 border border-slate-800/80 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-200 whitespace-nowrap">
                <span className="font-mono font-bold tabular-nums text-amber-400">{hud.kills}</span>
                <span className="text-slate-400">{tr.hud.waveDefeated}</span>
              </div>

              <button
                type="button"
                onClick={handleCycleZoom}
                aria-label={tr.hud.zoomToggleTitle}
                title={`${tr.settings.cameraZoom}: ${hud.cameraZoom}${zoomMult} (${getCameraZoomLabel(hud.cameraZoom, lang)})`}
                className="flex items-center justify-center gap-1 h-9 px-2 rounded-lg bg-slate-950/85 border border-slate-700/80 text-slate-200 hover:text-white hover:border-slate-500 font-mono text-[11px] font-bold tabular-nums active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <ZoomOut className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span dir="ltr">{hud.cameraZoom}x</span>
              </button>

              <button
                type="button"
                onClick={handleToggleSpeed}
                aria-label={tr.hud.speedToggleTitle}
                title={tr.hud.speedToggleTitle}
                aria-pressed={hud.gameSpeed === 2}
                className={`flex items-center justify-center min-w-[36px] h-9 px-2 rounded-lg font-mono text-[11px] font-bold tabular-nums border active:scale-95 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  hud.gameSpeed === 2
                    ? 'bg-amber-400 text-slate-950 border-slate-950 shadow-sm'
                    : 'bg-slate-950/85 border-slate-700/80 text-slate-200 hover:text-white hover:border-slate-500'
                }`}
              >
                <span dir="ltr">{hud.gameSpeed}x</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={tr.hud.muteTitle}
                title={tr.hud.muteTitle}
                className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-950/85 border border-slate-700/80 text-slate-200 hover:text-white hover:border-slate-500 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {fullscreenSupported && (
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  aria-label={tr.hud.fullscreenTitle}
                  title={tr.hud.fullscreenTitle}
                  className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-950/85 border border-slate-700/80 text-slate-200 hover:text-white hover:border-slate-500 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleTogglePause}
                aria-label={hud.gameState === 'PAUSED' ? tr.pause.resume : tr.hud.pauseTitle}
                title={hud.gameState === 'PAUSED' ? tr.pause.resume : tr.hud.pauseTitle}
                className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-950/85 border border-slate-700/80 text-slate-200 hover:text-white hover:border-slate-500 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                {hud.gameState === 'PAUSED' ? (
                  <Play className="w-4 h-4 fill-current" />
                ) : (
                  <Pause className="w-4 h-4 fill-current" />
                )}
              </button>
            </div>
          </div>

          {/* Compact Start-Edge Build Tracker & Centered Active Map Event */}
          <div className="hud-safe-x pt-1 flex items-start justify-between gap-2">
            <div className="relative flex flex-col items-start max-w-[235px] sm:max-w-[320px]">
              <div
                className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-950/75 border border-slate-800/85 px-1.5 py-1 shadow-sm"
                aria-label={tr.hud.buildDrawerTitle}
              >
                {hud.doctrineId !== 'standard' && (
                  <span
                    className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700/80 font-mono text-[9px] font-bold leading-none whitespace-nowrap"
                    style={{ color: activeDoctrine.accentColor }}
                    title={`${activeDoctrineLoc.name}: ${activeDoctrineLoc.effectSummary}`}
                  >
                    {activeDoctrineLoc.shortLabel}
                  </span>
                )}

                {activeWeapons.map((w) => {
                  const evo = EVOLUTION_BY_WEAPON[w.id as WeaponUpgradeId];
                  const isEvolved = Boolean(evo && hud.evolutions[evo.id]);
                  const rank = hud.ranks[w.id];
                  const iconId = isEvolved && evo ? evo.id : w.id;
                  const locName = tr.upgrades[iconId]?.title ?? w.title;
                  return (
                    <div
                      key={w.id}
                      title={`${locName} (${isEvolved ? tr.hud.evolvedBadge : `${tr.common.lv} ${rank}`})`}
                      className={`relative flex items-center justify-center w-6 h-6 rounded-md border ${
                        isEvolved
                          ? 'bg-amber-950/85 border-amber-400/90 shadow-[0_0_8px_rgba(250,204,21,0.3)]'
                          : 'bg-slate-900/90 border-slate-700/90'
                      }`}
                    >
                      <UpgradeIcon id={iconId} className="w-4 h-4" />
                      <span
                        className={`absolute -bottom-1 -right-1 min-w-[12px] h-[12px] px-0.5 rounded-sm border border-slate-950 flex items-center justify-center font-mono text-[8px] font-bold leading-none tabular-nums ${
                          isEvolved
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-100'
                        }`}
                      >
                        {isEvolved ? '★' : rank}
                      </span>
                    </div>
                  );
                })}

                {activePassives.length > 0 && (
                  <span className="w-px h-4 bg-slate-700/80 mx-0.5" aria-hidden="true" />
                )}

                {activePassives.map((p) => {
                  const rank = hud.ranks[p.id];
                  const locName = tr.upgrades[p.id]?.title ?? p.title;
                  return (
                    <div
                      key={p.id}
                      title={`${locName} (${tr.common.lv} ${rank}/${MAX_UPGRADE_RANK})`}
                      className="relative flex items-center justify-center w-6 h-6 rounded-md bg-slate-900/85 border border-slate-700/80"
                    >
                      <UpgradeIcon id={p.id} className="w-4 h-4" />
                      <span className="absolute -bottom-1 -right-1 min-w-[12px] h-[12px] px-0.5 rounded-sm bg-sky-950 text-sky-300 border border-slate-950 flex items-center justify-center font-mono text-[8px] font-bold leading-none tabular-nums">
                        {rank}
                      </span>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setBuildDrawerOpen((prev) => !prev)}
                  aria-expanded={buildDrawerOpen}
                  aria-label={tr.hud.loadoutBtn}
                  className="pointer-events-auto flex items-center justify-center w-6 h-6 rounded-md bg-slate-900/95 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white active:scale-95 transition-all duration-150"
                >
                  {buildDrawerOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {buildDrawerOpen && (hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED') && (
                <div className="pointer-events-auto mt-1 w-[240px] sm:w-[290px] max-h-[45dvh] overflow-y-auto rounded-lg bg-slate-950/92 border border-slate-700/90 p-2 shadow-xl">
                  <div className="flex items-center justify-between gap-2 pb-1 mb-1 border-b border-slate-800">
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider text-slate-300"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {tr.hud.buildDrawerTitle} ({activeWeapons.length}/{activePassives.length})
                    </span>
                    <span
                      className="font-mono text-[9px] font-bold truncate"
                      style={{ color: activeDoctrine.accentColor }}
                    >
                      {activeDoctrineLoc.name}
                    </span>
                  </div>

                  {hud.doctrineId !== 'standard' && (
                    <p className="mb-1.5 text-[9px] text-slate-400 leading-tight">
                      <span className="text-slate-200">{activeDoctrineLoc.effectSummary}</span>
                    </p>
                  )}

                  <div className="flex flex-col gap-1">
                    {activeWeapons.map((w) => {
                      const evo = EVOLUTION_BY_WEAPON[w.id as WeaponUpgradeId];
                      const isEvolved = Boolean(evo && hud.evolutions[evo.id]);
                      const rank = hud.ranks[w.id];
                      const iconId = isEvolved && evo ? evo.id : w.id;
                      const locName = tr.upgrades[iconId]?.title ?? w.title;
                      return (
                        <div
                          key={w.id}
                          className="flex items-center justify-between gap-1.5 text-[10px]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <UpgradeIcon id={iconId} className="w-4 h-4 shrink-0" />
                            <span
                              className={`truncate font-semibold ${
                                isEvolved ? 'text-amber-300' : 'text-slate-100'
                              }`}
                            >
                              {locName}
                            </span>
                          </div>
                          <span
                            className={`font-mono text-[9px] font-bold tabular-nums shrink-0 ${
                              isEvolved ? 'text-amber-300' : 'text-sky-300'
                            }`}
                          >
                            {isEvolved
                              ? tr.hud.evolvedBadge
                              : `${tr.common.lv} ${rank}/${MAX_UPGRADE_RANK}`}
                          </span>
                        </div>
                      );
                    })}

                    {activePassives.map((p) => {
                      const rank = hud.ranks[p.id];
                      const locName = tr.upgrades[p.id]?.title ?? p.title;
                      return (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-1.5 text-[10px]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <UpgradeIcon id={p.id} className="w-4 h-4 shrink-0" />
                            <span className="truncate text-slate-300">{locName}</span>
                          </div>
                          <span className="font-mono text-[9px] font-bold tabular-nums text-emerald-300 shrink-0">
                            {tr.common.lv} {rank}/{MAX_UPGRADE_RANK}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {hud.activeEvent && localizedActiveEvent && hud.gameState === 'PLAYING' && (
              <div className="flex justify-center">
                <div
                  className="flex items-center gap-2 rounded-lg bg-slate-950/85 border px-2.5 py-0.5 text-[11px] font-semibold text-slate-100 shadow-sm whitespace-nowrap"
                  style={{ borderColor: hud.activeEvent.accentColor }}
                  role="status"
                  aria-live="polite"
                >
                  <span
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: hud.activeEvent.accentColor }}
                    aria-hidden="true"
                  />
                  <span>{localizedActiveEvent.label}</span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className="font-mono font-bold tabular-nums"
                    style={{ color: hud.activeEvent.accentColor }}
                  >
                    {localizedActiveEvent.detail}
                  </span>
                </div>
              </div>
            )}
          </div>
        </header>
      )}

      {/* Stage 1: Clickable "Press Anything to Start" Attract Title Screen */}
      {hud.gameState === 'TITLE' &&
        titleStage === 'attract' &&
        !armoryOpen &&
        !recordsOpen &&
        !arsenalOpen &&
        !unlocksOpen &&
        !settingsOpen &&
        !isPortrait && (
          <div
            role="button"
            tabIndex={0}
            aria-label={tr.attract.pressAnything}
            onClick={handleDismissAttract}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleDismissAttract();
              }
            }}
            className="safe-inset-overlay absolute inset-0 z-30 flex flex-col items-center justify-center p-4 bg-gradient-to-b from-slate-950/65 via-slate-950/40 to-slate-950/75 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <div className="w-full max-w-xl flex flex-col items-center text-center">
              <div className="font-mono text-[10px] sm:text-xs font-bold uppercase tracking-[0.18em] text-amber-300/95">
                {tr.attract.badge}
              </div>

              <h1
                dir="ltr"
                className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-slate-50 drop-shadow-[0_4px_18px_rgba(2,6,23,0.95)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {tr.common.gameTitleFull}
              </h1>

              <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-md">
                {tr.attract.subtitle}
              </p>

              <div className="mt-3.5 sm:mt-4 flex items-center gap-3.5 rounded-2xl bg-slate-900/85 border-2 border-slate-700/90 px-4 py-2 shadow-2xl">
                <CharacterIcon
                  id={selectedCharacter}
                  className="w-11 h-11 sm:w-14 sm:h-14 shrink-0"
                />
                <div className="text-start min-w-0">
                  <div
                    className="text-xs sm:text-sm font-bold text-slate-100 truncate"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tr.characters[selectedCharacter].name}
                  </div>
                  <div className="text-[11px] font-medium text-slate-400 truncate">
                    {tr.characters[selectedCharacter].weaponName} · {tr.themes[selectedTheme].name}
                  </div>
                </div>
              </div>

              <div className="mt-4 sm:mt-5 inline-flex items-center gap-2.5 min-h-[46px] px-7 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm sm:text-base tracking-wide border-2 border-slate-950 shadow-[0_3px_0_#090D16] transition-colors duration-150">
                <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                <span style={{ fontFamily: 'var(--font-display)' }}>
                  {tr.attract.pressAnything}
                </span>
              </div>

              <p className="mt-2 font-mono text-[10px] sm:text-[11px] text-slate-300/85 tracking-wide">
                {tr.attract.controlsHint}
              </p>

              <p className="mt-3 pt-2 border-t border-slate-800/70 w-full max-w-xs text-[10px] sm:text-[11px] text-slate-300 tracking-wide font-semibold">
                {tr.common.createdByLine}
              </p>
            </div>
          </div>
        )}

      {/* Stage 2: Main Command Hub */}
      {hud.gameState === 'TITLE' &&
        titleStage === 'hub' &&
        !armoryOpen &&
        !recordsOpen &&
        !arsenalOpen &&
        !unlocksOpen &&
        !settingsOpen &&
        !isPortrait && (
          <div className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3.5 bg-slate-950/50">
            <section className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900/95 border-2 border-slate-800 p-3 sm:p-4 shadow-2xl">
              {/* Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
                <div className="flex items-baseline gap-2.5">
                  <h1
                    dir="ltr"
                    className="text-base sm:text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tr.common.gameTitleFull}
                  </h1>
                  <div
                    className="flex items-center gap-1 text-xs sm:text-sm font-mono font-bold tabular-nums text-amber-400"
                    aria-label={tr.common.medals}
                  >
                    <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{meta.medals}</span>
                    <span className="text-[11px] font-sans font-medium text-slate-400">
                      {tr.common.medalsShort}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={tr.hud.muteTitle}
                    className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  {fullscreenSupported && (
                    <button
                      type="button"
                      onClick={handleToggleFullscreen}
                      aria-label={tr.hud.fullscreenTitle}
                      title={tr.hud.fullscreenTitle}
                      className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="w-4 h-4" />
                      ) : (
                        <Maximize2 className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Active Deployment Briefing & Primary Start / New Game CTA */}
              <div className="mt-3 rounded-xl bg-slate-950/80 border border-slate-800 p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CharacterIcon
                    id={selectedCharacter}
                    className="w-12 h-12 sm:w-14 sm:h-14 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-400">
                      {tr.hub.commandHub}
                    </div>
                    <div
                      className="text-sm sm:text-base font-bold text-slate-50 truncate"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {tr.characters[selectedCharacter].name}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400">
                      <span
                        className="inline-block w-2 h-2 rounded-sm border border-slate-950 shrink-0"
                        style={{ backgroundColor: THEMES[selectedTheme].swatchPrimary }}
                        aria-hidden="true"
                      />
                      <span className="text-slate-200 font-medium">
                        {tr.themes[selectedTheme].name}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-sky-300">
                        {tr.modes[selectedMode].shortLabel}
                      </span>
                      {getThreatMedalBonusPct(selectedThreats) > 0 && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-amber-300">
                            +{getThreatMedalBonusPct(selectedThreats)}
                            {pctSign} {tr.setup.selectThreats}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    setTitleStage('setup');
                  }}
                  className="min-h-[46px] flex items-center justify-center gap-2 px-6 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm sm:text-base tracking-wide border-2 border-slate-950 shadow-[0_3px_0_#090D16] active:translate-y-0.5 active:shadow-none transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  <span>{tr.hub.newGame}</span>
                </button>
              </div>

              {/* Hub Navigation Grid */}
              <div className="mt-3 grid grid-cols-2 min-[560px]:grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={() => setArmoryOpen(true)}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 rounded-xl border font-semibold text-xs active:scale-[0.98] transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    canAffordAnyArmory
                      ? 'bg-amber-950/65 hover:bg-amber-900/65 text-amber-100 border-amber-400/80'
                      : 'bg-slate-800/90 hover:bg-slate-700 text-slate-100 border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>{tr.hub.armory}</span>
                  </div>
                  <span className="font-mono text-[10px] text-amber-300/90 tabular-nums">
                    {canAffordAnyArmory
                      ? tr.hub.armoryTagReady
                      : `${meta.medals} ${tr.common.medalsShort}`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setUnlocksOpen(true)}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 rounded-xl border font-semibold text-xs active:scale-[0.98] transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                    unclaimedUnlocksCount > 0
                      ? 'bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-100 border-emerald-400/80'
                      : 'bg-slate-800/90 hover:bg-slate-700 text-slate-100 border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <ListChecks className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>{tr.hub.unlocks}</span>
                  </div>
                  <span className="font-mono text-[10px] text-emerald-300/90 tabular-nums">
                    {unclaimedUnlocksCount > 0
                      ? `${unclaimedUnlocksCount} ${tr.hub.unlocksTagClaim}`
                      : tr.unlocks.completedCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRecordsOpen(true)}
                  className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700 active:scale-[0.98] transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>{tr.hub.records}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {endlessBestSec > 0
                      ? `∞ ${formatClock(endlessBestSec)}`
                      : `${records.length} ${tr.hub.recordsTagSaved}`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setArsenalOpen(true)}
                  className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700 active:scale-[0.98] transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                    <span>{tr.hub.codex}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">
                    {tr.codex.tabWeapons}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="col-span-2 min-[560px]:col-span-1 min-h-[48px] flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700 active:scale-[0.98] transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  <div className="flex items-center gap-1.5">
                    <Settings className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
                    <span>{tr.hub.settings}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">
                    {lang === 'fa' ? 'فارسی' : 'EN'} · {settings.cameraZoom}
                    {zoomMult}
                  </span>
                </button>
              </div>

              <footer className="mt-2.5 pt-2 border-t border-slate-800/80 text-center text-[10px] sm:text-[11px] text-slate-300 font-semibold">
                {tr.common.createdByLine}
              </footer>
            </section>
          </div>
        )}

      {/* Stage 3: Pre-Run Deployment Setup (Character + Zone + Mode + Modifiers) */}
      {hud.gameState === 'TITLE' &&
        titleStage === 'setup' &&
        !armoryOpen &&
        !recordsOpen &&
        !arsenalOpen &&
        !unlocksOpen &&
        !settingsOpen &&
        !isPortrait && (
          <div className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-1.5 sm:p-3 bg-slate-950/50">
            <section className="w-full max-w-5xl max-h-[95dvh] overflow-y-auto rounded-xl bg-slate-900/95 border-2 border-slate-800 p-2 sm:p-3 shadow-2xl">
              {/* Top Bar: Back to Hub + Title + Medal Balance + Zone Picker */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTitleStage('hub')}
                    aria-label={tr.common.back}
                    className="min-h-[34px] flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700 active:scale-95 transition-transform duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    {isRtl ? (
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{tr.common.back}</span>
                  </button>

                  <h1
                    className="text-base sm:text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tr.setup.missionSetup}
                  </h1>

                  <div
                    className="flex items-center gap-1 text-xs font-mono font-bold tabular-nums text-amber-400"
                    aria-label={tr.common.medals}
                  >
                    <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{meta.medals}</span>
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center gap-0.5 p-0.5 bg-slate-950 rounded-lg border border-slate-800"
                  role="radiogroup"
                  aria-label={tr.setup.selectZone}
                >
                  {THEME_LIST.map((theme) => {
                    const unlocked = isThemeUnlocked(theme.id, unlocks.claimed);
                    const active = unlocked && selectedTheme === theme.id;
                    const tLoc = tr.themes[theme.id];
                    const reqTitle = theme.unlockMilestoneId
                      ? tr.milestones[theme.unlockMilestoneId].title
                      : undefined;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-disabled={!unlocked}
                        disabled={!unlocked}
                        title={
                          !unlocked && reqTitle
                            ? `${tr.setup.unlocksViaMilestone}: ${reqTitle}`
                            : `${tLoc.name} — ${tLoc.subtitle}`
                        }
                        onClick={() => handleSelectTheme(theme.id)}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          !unlocked
                            ? 'text-slate-500/80 cursor-not-allowed'
                            : active
                              ? 'bg-slate-800 text-slate-50 shadow-sm'
                              : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {unlocked ? (
                          <span
                            className="w-2 h-2 rounded-sm border border-slate-950 shrink-0"
                            style={{ backgroundColor: theme.swatchPrimary }}
                            aria-hidden="true"
                          />
                        ) : (
                          <Lock className="w-2.5 h-2.5 text-amber-400/80 shrink-0" aria-hidden="true" />
                        )}
                        <span>{tLoc.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Session Duration Selector */}
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-slate-950/75 border border-slate-800 px-2 py-1">
                <div
                  className="flex flex-wrap items-center gap-1"
                  role="radiogroup"
                  aria-label={tr.setup.selectMode}
                >
                  {GAME_MODE_LIST.map((mode) => {
                    const active = selectedMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleSelectMode(mode.id)}
                        className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          active
                            ? 'bg-sky-400 text-slate-950 font-bold shadow-sm'
                            : 'text-slate-400 hover:text-slate-200 bg-slate-900/70'
                        }`}
                      >
                        {tr.modes[mode.id].label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-slate-400">
                  <span className="hidden md:inline">
                    {settings.compactDescriptions
                      ? (tr.modes[selectedMode].shortDescription ??
                        tr.modes[selectedMode].description)
                      : tr.modes[selectedMode].description}
                  </span>
                  {selectedMode === 'endless' && endlessBestSec > 0 && (
                    <span className="font-mono font-bold tabular-nums text-amber-400 whitespace-nowrap">
                      {tr.records.endlessBest}: {formatClock(endlessBestSec)}
                    </span>
                  )}
                </div>
              </div>

              {/* Pre-Run Tactical Doctrine Selector */}
              <div className="mt-1.5 rounded-lg bg-slate-950/75 border border-slate-800 px-2 py-1.5">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className="text-[10px] sm:text-[11px] font-bold text-slate-200 tracking-wide whitespace-nowrap"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tr.setup.selectDoctrine}
                  </span>
                  <span
                    className="font-mono text-[10px] font-bold truncate"
                    style={{ color: TACTICAL_DOCTRINE_MAP[selectedDoctrine].accentColor }}
                  >
                    {tr.doctrines[selectedDoctrine].name}
                  </span>
                </div>

                <div
                  className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
                  role="radiogroup"
                  aria-label={tr.setup.selectDoctrine}
                >
                  {TACTICAL_DOCTRINES.map((doc) => {
                    const active = selectedDoctrine === doc.id;
                    const docLoc = tr.doctrines[doc.id];
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleSelectDoctrine(doc.id)}
                        className={`flex items-start gap-1.5 text-start rounded-md px-2 py-1 border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          active
                            ? 'bg-slate-800/95 border-sky-400/90 shadow-sm'
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <span
                          className="mt-1 w-2 h-2 rounded-sm border border-slate-950 shrink-0"
                          style={{ backgroundColor: doc.accentColor }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] sm:text-[11px] font-bold text-slate-100 truncate leading-tight">
                            {docLoc.shortLabel}
                          </div>
                          <div className="text-[9px] text-slate-400 leading-tight truncate">
                            {settings.compactDescriptions
                              ? (docLoc.shortEffectSummary ?? docLoc.effectSummary)
                              : docLoc.effectSummary}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Threat Modifiers Panel */}
              <div className="mt-1.5 rounded-lg bg-slate-950/75 border border-slate-800 px-2 py-1.5">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="text-[10px] sm:text-[11px] font-bold text-slate-200 tracking-wide whitespace-nowrap"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {tr.setup.selectThreats}
                    </span>
                    <EliteThreatBadges language={lang} />
                  </div>
                  <span
                    className={`font-mono text-[10px] font-bold tabular-nums whitespace-nowrap ${
                      getThreatMedalBonusPct(selectedThreats) > 0
                        ? 'text-amber-300'
                        : 'text-slate-500'
                    }`}
                  >
                    {formatLoc(tr.setup.threatTotalBonus, getThreatMedalBonusPct(selectedThreats))}
                  </span>
                </div>

                <div
                  className="grid grid-cols-3 gap-1.5"
                  role="group"
                  aria-label={tr.setup.selectThreats}
                >
                  {THREAT_MODIFIERS.map((mod) => {
                    const active = selectedThreats[mod.id];
                    const modLoc = tr.threats[mod.id];
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        role="checkbox"
                        aria-checked={active}
                        onClick={() => handleToggleThreat(mod.id)}
                        className={`flex items-center justify-between gap-1.5 text-start rounded-md px-2 py-1 border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          active
                            ? 'bg-slate-800/95 border-amber-400/85 shadow-sm'
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`flex items-center justify-center w-5 h-5 rounded border shrink-0 transition-colors ${
                              active
                                ? 'border-slate-950 text-slate-950'
                                : 'bg-slate-950 border-slate-700 text-slate-400'
                            }`}
                            style={active ? { backgroundColor: mod.accentColor } : undefined}
                          >
                            <ThreatIcon id={mod.id} className="w-3 h-3" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-[10px] sm:text-[11px] font-bold text-slate-100 truncate leading-tight">
                              {modLoc.name}
                            </div>
                            <div className="text-[9px] text-slate-400 leading-tight truncate">
                              {settings.compactDescriptions
                                ? (modLoc.shortEffectSummary ?? modLoc.effectSummary)
                                : modLoc.effectSummary}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <span
                            dir="ltr"
                            className="font-mono text-[9px] sm:text-[10px] font-bold tabular-nums whitespace-nowrap"
                            style={{ color: active ? mod.accentColor : '#94A3B8' }}
                          >
                            +{mod.medalBonusPct}%
                          </span>
                          {active && (
                            <Check className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Character Cards */}
              <div
                className="mt-1.5 grid grid-cols-3 min-[540px]:grid-cols-5 min-[960px]:grid-cols-9 gap-1.5"
                role="radiogroup"
                aria-label={tr.setup.selectOperative}
              >
                {CHARACTER_LIST.map((char) => {
                  const unlocked = isCharacterUnlocked(
                    char.id,
                    meta.totalMedalsEarned,
                    unlocks.claimed
                  );
                  const milestone = CHARACTER_MEDAL_MILESTONES[char.id];
                  const milestoneLoc = char.unlockMilestoneId
                    ? tr.milestones[char.unlockMilestoneId]
                    : null;
                  const milestoneReady = Boolean(
                    char.unlockMilestoneId && unlocks.unlocked[char.unlockMilestoneId]
                  );
                  const isSelected = unlocked && selectedCharacter === char.id;
                  const charLoc = tr.characters[char.id];
                  const progressPct =
                    milestone > 0
                      ? Math.min(100, Math.round((meta.totalMedalsEarned / milestone) * 100))
                      : 100;

                  return (
                    <button
                      key={char.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-disabled={!unlocked}
                      disabled={!unlocked}
                      onClick={() => handleSelectCharacter(char.id)}
                      className={`relative flex flex-col items-center text-center rounded-lg p-1.5 border-2 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                        !unlocked
                          ? 'bg-slate-950/80 border-slate-800/80 opacity-85 cursor-not-allowed'
                          : isSelected
                            ? 'bg-slate-800 border-sky-400 shadow-md active:scale-[0.98]'
                            : 'bg-slate-950/60 border-slate-800 hover:border-slate-600 active:scale-[0.98]'
                      }`}
                    >
                      <div className={`relative ${!unlocked ? 'grayscale opacity-50' : ''}`}>
                        <CharacterIcon
                          id={char.id}
                          className="w-8 h-8 sm:w-9 sm:h-9 shrink-0"
                        />
                      </div>

                      {!unlocked && (
                        <div className="absolute top-1 end-1 flex items-center justify-center w-4 h-4 rounded bg-slate-900 border border-slate-700 text-amber-400">
                          <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                        </div>
                      )}

                      <div
                        className="mt-1 text-[10px] font-bold text-slate-50 leading-tight"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {charLoc.name}
                      </div>

                      {unlocked ? (
                        <>
                          <div
                            className="mt-0.5 text-[9px] font-semibold leading-tight"
                            style={{ color: char.accentColor }}
                          >
                            {charLoc.weaponName}
                          </div>
                          <div className="mt-0.5 text-[9px] text-slate-400 leading-tight">
                            {settings.compactDescriptions
                              ? (charLoc.shortStatSummary ?? charLoc.statSummary)
                              : charLoc.statSummary}
                          </div>
                          {char.ultimate && charLoc.ultimateName && (
                            <div
                              className="mt-0.5 w-full truncate text-[8.5px] font-mono font-bold text-amber-300/95 leading-tight"
                              title={
                                settings.compactDescriptions ? undefined : charLoc.ultimateDesc
                              }
                            >
                              {tr.setup.specialUltTag}: {charLoc.ultimateName}
                            </div>
                          )}
                          <CharacterThreatBadges
                            earned={characterThreats[char.id]}
                            characterName={charLoc.name}
                            language={lang}
                          />
                        </>
                      ) : milestoneLoc ? (
                        <div className="mt-0.5 w-full">
                          <div
                            className={`text-[9px] font-mono font-bold leading-tight ${
                              milestoneReady ? 'text-amber-300' : 'text-sky-300'
                            }`}
                          >
                            {milestoneReady ? tr.unlocks.claimBtn : milestoneLoc.title}
                          </div>
                          <div className="mt-0.5 text-[9px] text-slate-400 leading-tight">
                            {tr.setup.unlocksViaMilestone}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-0.5 w-full">
                          <div
                            dir="ltr"
                            className="text-[9px] font-mono font-bold tabular-nums text-amber-400"
                          >
                            {meta.totalMedalsEarned}/{milestone}
                          </div>
                          <div className="mt-0.5 mx-auto w-4/5 h-1 bg-slate-800 rounded-sm overflow-hidden">
                            <div
                              className="h-full bg-amber-400"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                          <div className="mt-0.5 text-[9px] text-slate-400 leading-tight">
                            {formatLoc(tr.setup.unlocksAtMedals, milestone)}
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Bottom Launch Bar */}
              <div className="mt-2 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300 min-w-0">
                  <span className="font-semibold text-slate-100 truncate">
                    {tr.characters[selectedCharacter].name}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate">{tr.themes[selectedTheme].name}</span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-sky-300 whitespace-nowrap">
                    {tr.modes[selectedMode].shortLabel}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="min-h-[38px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap select-none">
                    <input
                      type="checkbox"
                      checked={settings.compactDescriptions}
                      onChange={(e) =>
                        handleUpdateSettings({ compactDescriptions: e.target.checked })
                      }
                      aria-label={tr.settings.compactDescriptionsTitle}
                      className="w-3.5 h-3.5 rounded accent-sky-400 cursor-pointer shrink-0"
                    />
                    <span>{tr.settings.compactDescriptionsShort}</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setArmoryOpen(true)}
                    className={`min-h-[38px] flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs border transition-all duration-150 active:scale-95 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      canAffordAnyArmory
                        ? 'bg-amber-950/70 hover:bg-amber-900/70 text-amber-200 border-amber-400/80'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>{tr.hub.armory}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    aria-label={tr.hub.settings}
                    className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    <Settings className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={handleStart}
                    className="min-h-[38px] px-5 sm:px-6 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm tracking-wide border-2 border-slate-950 shadow-[0_2px_0_#090D16] active:translate-y-0.5 active:shadow-none transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tr.setup.deployBtn}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

      {/* Battle Records Modal: Top 5 Personal Deployments */}
      {hud.gameState === 'TITLE' && recordsOpen && !isPortrait && (
        <BattleRecordsModal
          records={records}
          endlessBestSec={endlessBestSec}
          language={lang}
          onClose={() => setRecordsOpen(false)}
        />
      )}

      {/* Arsenal Codex Modal: Weapons, Passives & Evolution Recipes */}
      {hud.gameState === 'TITLE' && arsenalOpen && !isPortrait && (
        <ArsenalCodexModal
          language={lang}
          compactDescriptions={settings.compactDescriptions}
          onClose={() => setArsenalOpen(false)}
        />
      )}

      {/* Unlocks Checklist Modal */}
      {hud.gameState === 'TITLE' && unlocksOpen && !isPortrait && (
        <UnlocksModal
          unlocksState={unlocks}
          language={lang}
          compactDescriptions={settings.compactDescriptions}
          onClaim={handleClaimMilestone}
          onClose={() => setUnlocksOpen(false)}
        />
      )}

      {/* Dedicated Settings Modal (accessible from Hub, Setup, or Pause) */}
      {(hud.gameState === 'TITLE' || hud.gameState === 'PAUSED') &&
        settingsOpen &&
        !isPortrait && (
          <SettingsModal
            settings={settings}
            inActiveRun={hud.gameState === 'PAUSED'}
            onUpdateSettings={handleUpdateSettings}
            onResetSaveData={handleResetSaveData}
            onClose={() => setSettingsOpen(false)}
          />
        )}

      {/* Armory Modal: Permanent Account-Wide Upgrades (Compact Landscape Layout) */}
      {hud.gameState === 'TITLE' && armoryOpen && !isPortrait && (
        <div
          className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3.5 bg-slate-950/75"
          role="dialog"
          aria-modal="true"
          aria-labelledby="armory-heading"
        >
          <section className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 border-slate-700 p-2.5 sm:p-3.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div>
                <h2
                  id="armory-heading"
                  className="text-base sm:text-lg font-bold text-slate-50 leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {tr.armory.title}
                </h2>
                {!settings.compactDescriptions && (
                  <p className="text-[10px] sm:text-[11px] text-slate-400">
                    {tr.armory.subtitle}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="flex items-center gap-1 text-xs sm:text-sm font-mono font-bold tabular-nums text-amber-400">
                  <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{meta.medals}</span>
                  <span className="text-[11px] font-sans font-medium text-slate-400">
                    {tr.common.medalsShort}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setArmoryOpen(false)}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-600 active:scale-95 transition-transform duration-150 whitespace-nowrap"
                >
                  {tr.common.close}
                </button>
              </div>
            </div>

            <div className="mt-2 grid grid-cols-2 min-[680px]:grid-cols-3 gap-1.5 sm:gap-2">
              {ARMORY_UPGRADES.map((upg, index) => {
                const rank = meta.armoryRanks[upg.id];
                const cost = getArmoryUpgradeCost(upg.id, rank);
                const isMax = rank >= upg.maxRank || cost === null;
                const canBuy = !isMax && cost !== null && meta.medals >= cost;
                const activeStatusLabel = getArmoryActiveLabel(upg, rank, lang);
                const upgLoc = tr.armoryItems[upg.id];
                const isFullRowTrailing = index === ARMORY_UPGRADES.length - 1;

                return (
                  <div
                    key={upg.id}
                    className={`flex flex-col justify-between rounded-lg bg-slate-950/75 border border-slate-800 p-2 ${
                      isFullRowTrailing
                        ? 'col-span-2 min-[680px]:col-span-3 min-[560px]:flex-row min-[560px]:items-center min-[560px]:justify-between min-[560px]:gap-3'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5 min-w-0">
                      <div className="min-w-0">
                        <div
                          className="text-xs font-bold text-slate-50 leading-tight truncate"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {upgLoc?.title ?? upg.title}
                        </div>
                        <div className="mt-0.5 text-[10px] font-medium text-slate-400 leading-tight">
                          <span style={{ color: upg.accentColor }}>
                            {settings.compactDescriptions
                              ? (upgLoc?.shortPerRankLabel ?? upgLoc?.perRankLabel ?? upg.perRankLabel)
                              : (upgLoc?.perRankLabel ?? upg.perRankLabel)}
                          </span>
                          <span className="mx-1 text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono tabular-nums text-slate-300">
                            {activeStatusLabel}
                          </span>
                        </div>
                      </div>

                      <span
                        dir="ltr"
                        className="font-mono text-[10px] font-bold tabular-nums text-slate-300 whitespace-nowrap shrink-0"
                      >
                        {rank}/{upg.maxRank}
                      </span>
                    </div>

                    <div
                      className={`flex items-center justify-between gap-2 ${
                        isFullRowTrailing ? 'mt-1.5 min-[560px]:mt-0 shrink-0' : 'mt-1.5'
                      }`}
                    >
                      <div
                        className="flex items-center gap-1"
                        aria-label={`${tr.common.rank} ${rank}/${upg.maxRank}`}
                      >
                        {Array.from({ length: upg.maxRank }, (_, pip) => (
                          <span
                            key={pip}
                            className="w-3 sm:w-3.5 h-1.5 rounded-sm border border-slate-950"
                            style={{
                              backgroundColor: pip < rank ? upg.accentColor : '#1E293B',
                            }}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => handleBuyArmoryUpgrade(upg.id)}
                        aria-label={upgLoc?.title ?? upg.title}
                        className={`min-h-[36px] px-2.5 py-1 rounded-md font-mono text-[10px] sm:text-[11px] font-bold tabular-nums border transition-all duration-150 whitespace-nowrap shrink-0 ${
                          isMax
                            ? 'bg-slate-800/80 text-emerald-400 border-slate-700 cursor-default'
                            : canBuy
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-slate-950 shadow-[0_2px_0_#090D16] active:translate-y-0.5'
                              : 'bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed'
                        }`}
                      >
                        {isMax ? tr.armory.maxedBtn : `${cost} ${tr.common.medalsShort}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-2 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-400">
              <span className="font-mono tabular-nums">
                {tr.armory.availableMedals}:{' '}
                <strong className="text-slate-200">
                  {meta.totalMedalsEarned} {tr.common.medalsShort}
                </strong>
              </span>
              {!settings.compactDescriptions && (
                <span>
                  {!isCharacterUnlocked('field_marshal', meta.totalMedalsEarned, unlocks.claimed)
                    ? `${tr.characters.field_marshal.name}: ${meta.totalMedalsEarned}/100`
                    : !isCharacterUnlocked('nuclear_scientist', meta.totalMedalsEarned, unlocks.claimed)
                      ? `${tr.characters.nuclear_scientist.name}: ${meta.totalMedalsEarned}/250`
                      : tr.armory.footerNote}
                </span>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Level-Up Upgrade Selection (Compact Landscape Cards) */}
      {hud.gameState === 'LEVEL_UP' && !isPortrait && (
        <div
          className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3 bg-slate-950/75"
          role="dialog"
          aria-modal="true"
          aria-labelledby="level-up-heading"
        >
          <section
            className={`w-full max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 border-slate-700 p-2.5 sm:p-3.5 shadow-2xl ${
              hud.upgradeChoices.length >= 4 ? 'max-w-4xl' : 'max-w-3xl'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="min-w-0">
                <h2
                  id="level-up-heading"
                  className="text-base sm:text-lg font-bold text-slate-50 leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {tr.levelUp.title} · {tr.common.lv} {hud.level}
                </h2>
                {banishNotice ? (
                  <p
                    role="status"
                    aria-live="polite"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300"
                  >
                    <Ban className="w-3 h-3 shrink-0 text-rose-400" aria-hidden="true" />
                    <span>
                      {tr.levelUp.banishedToast}: {banishNotice.title}
                    </span>
                  </p>
                ) : (
                  <p
                    className={`text-[11px] font-medium ${
                      banishMode ? 'text-rose-300' : 'text-slate-400'
                    }`}
                  >
                    {banishMode ? tr.levelUp.banishSelectPrompt : tr.levelUp.subtitle}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={hud.rerollsRemaining <= 0 || banishMode}
                  onClick={handleRerollUpgrades}
                  aria-label={`${tr.levelUp.rerollBtn} (${hud.rerollsRemaining})`}
                  className={`min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-xs border transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    hud.rerollsRemaining > 0 && !banishMode
                      ? 'bg-slate-800 hover:bg-slate-700 text-sky-200 border-sky-400/70 active:scale-95'
                      : 'bg-slate-950/70 text-slate-500 border-slate-800 cursor-not-allowed'
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{tr.levelUp.rerollBtn}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-bold tabular-nums leading-none ${
                      hud.rerollsRemaining > 0 && !banishMode
                        ? 'bg-sky-400/20 text-sky-300'
                        : 'bg-slate-900 text-slate-500'
                    }`}
                  >
                    {hud.rerollsRemaining}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={hud.banishesRemaining <= 0 && !banishMode}
                  onClick={handleToggleBanishMode}
                  aria-pressed={banishMode}
                  aria-label={banishMode ? tr.levelUp.banishCancel : tr.levelUp.banishBtn}
                  className={`min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-xs border transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-rose-400 ${
                    banishMode
                      ? 'bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold border-slate-950 active:scale-95'
                      : hud.banishesRemaining > 0
                        ? 'bg-slate-800 hover:bg-slate-700 text-rose-200 border-rose-400/70 active:scale-95'
                        : 'bg-slate-950/70 text-slate-500 border-slate-800 cursor-not-allowed'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{banishMode ? tr.levelUp.banishCancel : tr.levelUp.banishBtn}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-bold tabular-nums leading-none ${
                      banishMode
                        ? 'bg-slate-950/20 text-slate-950'
                        : hud.banishesRemaining > 0
                          ? 'bg-rose-400/20 text-rose-300'
                          : 'bg-slate-900 text-slate-500'
                    }`}
                  >
                    {hud.banishesRemaining}
                  </span>
                </button>
              </div>
            </div>

            <div
              className={`grid gap-2 ${
                hud.upgradeChoices.length >= 4
                  ? 'grid-cols-2 min-[520px]:grid-cols-4'
                  : 'grid-cols-3'
              }`}
            >
              {hud.upgradeChoices.map((opt, idx) => {
                const isEvo = Boolean(opt.isEvolution);
                const hint = opt.evolutionHint;
                const isEvoReady = Boolean(isEvo || hint?.prerequisitesMet);
                const isBanishable = opt.category === 'Weapon' || opt.category === 'Passive';
                const cardDisabled = banishMode && !isBanishable;
                const wasReplaced = banishNotice?.slotIndex === idx;
                const locOpt = getLocalizedUpgradeOption(
                  opt,
                  lang,
                  settings.compactDescriptions
                );

                const rankLabel = isEvo
                  ? tr.records.evolvedTag
                  : opt.category === 'Supply'
                    ? tr.levelUp.supplyBadge
                    : opt.currentRank === 0
                      ? `${tr.levelUp.newBadge} · ${tr.common.lv} 1`
                      : opt.nextRank >= opt.maxRank
                        ? `${tr.common.lv} ${opt.currentRank} ← ${tr.common.max}`
                        : `${tr.common.lv} ${opt.currentRank} → ${opt.nextRank}`;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={cardDisabled}
                    onClick={() => handleUpgradeCardClick(opt, idx)}
                    className={`group flex flex-col justify-between text-start rounded-xl border-2 p-2 sm:p-2.5 min-h-[124px] sm:min-h-[144px] transition-all duration-150 focus-visible:outline-2 ${
                      banishMode
                        ? isBanishable
                          ? 'bg-rose-950/40 hover:bg-rose-950/65 border-rose-400/90 hover:border-rose-300 active:scale-[0.97] focus-visible:outline-rose-400'
                          : 'bg-slate-900/60 border-slate-800 opacity-45 cursor-not-allowed'
                        : wasReplaced
                          ? 'bg-slate-800 border-sky-400 ring-2 ring-sky-400/50 active:scale-[0.97] focus-visible:outline-sky-400'
                          : isEvo
                            ? 'bg-gradient-to-b from-amber-950/70 to-slate-900 border-amber-400 hover:border-amber-300 shadow-[0_0_20px_rgba(250,204,21,0.28)] active:scale-[0.97] focus-visible:outline-amber-300'
                            : isEvoReady
                              ? 'bg-slate-800/95 hover:bg-slate-800 border-amber-400/80 hover:border-amber-300 shadow-[0_0_14px_rgba(250,204,21,0.18)] active:scale-[0.97] focus-visible:outline-amber-300'
                              : 'bg-slate-800/95 hover:bg-slate-800 border-slate-700 hover:border-sky-400 active:scale-[0.97] focus-visible:outline-sky-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5 mb-1.5">
                        <UpgradeIcon id={opt.id} className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
                        <div className="flex flex-col items-end gap-0.5">
                          <span
                            className={`font-mono text-[10px] font-semibold tabular-nums ${
                              isEvo ? 'text-amber-300' : 'text-slate-400'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          {isEvoReady && !banishMode ? (
                            <span className="font-mono text-[9px] font-bold tracking-wider uppercase text-amber-300 drop-shadow-[0_0_8px_rgba(250,204,21,0.75)] whitespace-nowrap">
                              {tr.levelUp.evoBadge}
                            </span>
                          ) : wasReplaced && !banishMode ? (
                            <span className="font-mono text-[9px] font-bold tracking-wider uppercase text-sky-300 whitespace-nowrap">
                              {isRtl ? 'تعویض شد' : 'REPLACED'}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="text-[10px] font-medium text-slate-400">
                        <span className={isEvo ? 'text-amber-200 font-semibold' : undefined}>
                          {locOpt.categoryLabel}
                        </span>
                        <span className="mx-1 text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={`font-mono tabular-nums ${isEvo ? 'font-bold tracking-wider' : ''}`}
                          style={{ color: opt.accentColor }}
                        >
                          {rankLabel}
                        </span>
                      </div>

                      <div
                        className={`mt-0.5 text-xs sm:text-sm font-bold leading-tight ${
                          isEvo ? 'text-amber-100' : 'text-slate-50'
                        }`}
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {locOpt.title}
                      </div>

                      <p
                        className={`mt-1 text-[11px] leading-snug ${
                          isEvo ? 'text-amber-100/90' : 'text-slate-300'
                        }`}
                      >
                        {locOpt.effect}
                      </p>
                    </div>

                    {/* Footer: Evolution Hint Badge or Banish Prompt */}
                    {banishMode ? (
                      <div className="mt-1.5 pt-1.5 border-t border-slate-700/70 flex items-center gap-1 text-[10px] font-bold">
                        {isBanishable ? (
                          <>
                            <Ban className="w-3 h-3 text-rose-400 shrink-0" aria-hidden="true" />
                            <span className="text-rose-300">{tr.levelUp.banishBtn}</span>
                          </>
                        ) : (
                          <span className="text-slate-500">{tr.common.locked}</span>
                        )}
                      </div>
                    ) : hint ? (
                      <div className="mt-1.5 pt-1.5 border-t border-slate-700/70 flex items-center gap-1 text-[10px] leading-tight">
                        <UpgradeIcon id={hint.partnerId} className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-slate-400 truncate">
                          {opt.category === 'Evolution'
                            ? `${tr.records.evolvedTag}: `
                            : opt.category === 'Passive'
                              ? `${tr.codex.evolvesInto} `
                              : `${tr.levelUp.evoRequires} `}
                          <strong
                            className={
                              hint.partnerOwned ? 'text-emerald-300' : 'text-slate-200'
                            }
                          >
                            {locOpt.partnerTitle}
                          </strong>
                        </span>
                        {hint.completesPrerequisites ? (
                          <span className="ms-auto font-mono text-[9px] font-bold text-amber-300 whitespace-nowrap shrink-0">
                            {tr.common.ready}
                          </span>
                        ) : hint.partnerOwned ? (
                          <Check
                            className="ms-auto w-3 h-3 text-emerald-400 shrink-0"
                            aria-label={tr.common.ready}
                          />
                        ) : null}
                      </div>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Compact Landscape Pause Menu (centered clear of left joystick & right ultimate zones) */}
      {hud.gameState === 'PAUSED' && !settingsOpen && !isPortrait && (
        <div className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center px-16 py-2 bg-slate-950/70">
          <section
            className="w-full max-w-[360px] max-h-[90dvh] overflow-y-auto rounded-xl bg-slate-900/95 border-2 border-slate-700 p-3 text-center shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pause-heading"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
              <h2
                id="pause-heading"
                className="text-lg font-bold text-slate-50 leading-none"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {tr.pause.title}
              </h2>
              <div className="flex items-center gap-2">
                <p className="text-[11px] text-slate-400 font-mono tabular-nums whitespace-nowrap">
                  <span dir="ltr">
                    {formatClock(
                      hud.modeId === 'endless' ? hud.timeSurvivedSec : hud.timeRemainingSec
                    )}
                  </span>{' '}
                  · {tr.modes[hud.modeId].shortLabel} · {tr.common.lv} {hud.level}
                </p>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label={tr.pause.settings}
                  title={tr.pause.settings}
                  className="flex items-center justify-center w-7 h-7 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95 transition-transform duration-150"
                >
                  <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {(hud.doctrineId !== 'standard' || getThreatMedalBonusPct(hud.threatModifiers) > 0) && (
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[10px] font-mono tabular-nums">
                {hud.doctrineId !== 'standard' && (
                  <span style={{ color: activeDoctrine.accentColor }}>
                    {activeDoctrineLoc.name}
                  </span>
                )}
                {getThreatMedalBonusPct(hud.threatModifiers) > 0 && (
                  <span className="text-amber-300">
                    {getActiveThreatModifiers(hud.threatModifiers)
                      .map((m) => tr.threats[m.id].name)
                      .join(' · ')}{' '}
                    (+{getThreatMedalBonusPct(hud.threatModifiers)}
                    {pctSign})
                  </span>
                )}
              </div>
            )}

            {/* Quick Toggles: Sound & Haptics */}
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-pressed={!muted}
                className={`min-h-[34px] flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                  !muted
                    ? 'bg-slate-800/95 border-sky-400/60 text-slate-100 hover:bg-slate-800'
                    : 'bg-slate-950/85 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isRtl ? 'صدا:' : 'Sound:'} {muted ? tr.common.off : tr.common.on}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleHaptics}
                aria-pressed={hapticsEnabled}
                className={`min-h-[34px] flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                  hapticsEnabled
                    ? 'bg-slate-800/95 border-emerald-400/60 text-slate-100 hover:bg-slate-800'
                    : 'bg-slate-950/85 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Smartphone
                  className={`w-3.5 h-3.5 shrink-0 ${
                    hapticsEnabled ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {isRtl ? 'لرزش:' : 'Haptics:'} {hapticsEnabled ? tr.common.on : tr.common.off}
                </span>
              </button>
            </div>

            {/* Camera Zoom Quick Selector */}
            <div className="mt-2 rounded-lg bg-slate-950/75 border border-slate-800 p-1.5">
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1 px-0.5">
                <span className="font-semibold text-slate-300">{tr.settings.cameraZoom}</span>
                <span className="font-mono font-bold tabular-nums text-sky-400">
                  {hud.cameraZoom}
                  {zoomMult} · {getCameraZoomLabel(hud.cameraZoom, lang)}
                </span>
              </div>
              <div
                className="grid grid-cols-3 gap-1"
                role="radiogroup"
                aria-label={tr.settings.cameraZoom}
              >
                {CAMERA_ZOOM_LEVELS.map((z) => {
                  const active = hud.cameraZoom === z;
                  return (
                    <button
                      key={z}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSetZoom(z)}
                      className={`min-h-[30px] px-1.5 py-1 rounded-md font-mono text-[10px] font-bold tabular-nums transition-colors duration-150 whitespace-nowrap ${
                        active
                          ? 'bg-sky-400 text-slate-950 shadow-sm'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                      }`}
                    >
                      {z}
                      {zoomMult} {getCameraZoomLabel(z, lang)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2.5 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="min-h-[36px] w-full px-4 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm border-2 border-slate-950 active:scale-[0.98] transition-transform duration-150 whitespace-nowrap"
              >
                {tr.pause.resume}
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleStart}
                  className="min-h-[34px] flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-600 active:scale-[0.98] transition-transform duration-150 whitespace-nowrap"
                >
                  <RefreshCw className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>{tr.endScreen.playAgain}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReturnToTitle}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-600 active:scale-[0.98] transition-transform duration-150 whitespace-nowrap"
                >
                  {tr.pause.abort}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {(hud.gameState === 'VICTORY' || hud.gameState === 'GAME_OVER') && !isPortrait && (
        <div className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/75">
          <section className="w-full max-w-lg max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 border-slate-700 p-3.5 sm:p-5 text-center shadow-2xl">
            <h2
              className={`text-xl sm:text-2xl font-bold ${
                hud.gameState === 'VICTORY' ? 'text-emerald-400' : 'text-rose-400'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {hud.gameState === 'VICTORY'
                ? tr.endScreen.victoryTitle
                : tr.endScreen.defeatTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {hud.gameState === 'VICTORY'
                ? tr.endScreen.victorySub
                : tr.endScreen.defeatSub}
            </p>

            <div className="mt-3 grid grid-cols-4 gap-2 py-2.5 border-y border-slate-800 text-center">
              <div>
                <div className="text-[11px] text-slate-400">{tr.endScreen.timeSurvived}</div>
                <div
                  dir="ltr"
                  className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-100"
                >
                  {formatClock(hud.timeSurvivedSec)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{tr.common.lv}</div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-sky-400">
                  {hud.level}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{tr.endScreen.enemiesDefeated}</div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-amber-400">
                  {hud.kills}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">
                  {isRtl ? 'گوهر تجربه' : 'XP Gems'}
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-emerald-400">
                  {hud.gemsCollected}
                </div>
              </div>
            </div>

            {hud.lastRunMedals && (
              <div className="mt-2.5 rounded-lg bg-slate-950/80 border border-amber-500/40 px-3 py-2 text-center">
                <div className="flex items-center justify-center gap-1.5 font-mono text-sm sm:text-base font-bold tabular-nums text-amber-400">
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    +{hud.lastRunMedals.totalEarned} {tr.common.medals}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] sm:text-[11px] font-mono tabular-nums text-slate-400">
                  {tr.endScreen.baseMedals}: +{hud.lastRunMedals.combatMedals + hud.lastRunMedals.survivalMedals}
                  {hud.lastRunMedals.victoryBonus > 0
                    ? ` · ${tr.endScreen.victoryMultiplier} +${hud.lastRunMedals.victoryBonus}`
                    : ''}
                  {hud.lastRunMedals.modeMultiplier > 1
                    ? ` · ×${hud.lastRunMedals.modeMultiplier.toFixed(1)}`
                    : ''}
                  {hud.lastRunMedals.medalGainMultiplier > 1
                    ? ` · ${tr.endScreen.armoryBonus} ×${hud.lastRunMedals.medalGainMultiplier.toFixed(1)}`
                    : ''}
                  {hud.lastRunMedals.threatBonusPct > 0
                    ? ` · ${tr.endScreen.threatBonus} +${hud.lastRunMedals.threatBonusPct}${pctSign}`
                    : ''}
                  {(hud.lastRunMedals.doctrineBonusPct ?? 0) > 0
                    ? ` · ${tr.setup.selectDoctrine} +${hud.lastRunMedals.doctrineBonusPct}${pctSign}`
                    : ''}
                  {(hud.lastRunMedals.bonusMedals ?? 0) > 0
                    ? ` · ${tr.endScreen.crateBonus} +${hud.lastRunMedals.bonusMedals}`
                    : ''}
                </div>
                <div className="mt-1 text-[10px] sm:text-[11px] font-mono tabular-nums text-slate-300">
                  {tr.armory.availableMedals}:{' '}
                  <strong className="text-amber-300">
                    {meta.medals} {tr.common.medalsShort}
                  </strong>
                  {hud.modeId === 'endless' && endlessBestSec > 0 ? (
                    <span className="ms-2 text-sky-300">
                      · {tr.records.endlessBest}: {formatClock(endlessBestSec)}
                    </span>
                  ) : null}
                </div>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleStart}
                className="min-h-[38px] px-5 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs sm:text-sm border-2 border-slate-950 shadow-[0_2px_0_#090D16] active:translate-y-0.5 transition-all duration-150 whitespace-nowrap"
              >
                {tr.endScreen.playAgain}
              </button>
              <button
                type="button"
                onClick={handleShareResult}
                className={`min-h-[38px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold text-xs sm:text-sm border active:scale-[0.98] transition-all duration-150 whitespace-nowrap ${
                  shareFeedback !== 'idle'
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-400/80'
                    : 'bg-slate-800 hover:bg-slate-700 text-sky-300 border-sky-400/60'
                }`}
              >
                {shareFeedback !== 'idle' ? (
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {shareFeedback === 'copied'
                    ? tr.endScreen.copiedToast
                    : shareFeedback === 'shared'
                      ? tr.endScreen.sharedToast
                      : tr.endScreen.shareResult}
                </span>
              </button>
              <button
                type="button"
                onClick={handleOpenArmoryFromSummary}
                className="min-h-[38px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-950/70 hover:bg-amber-900/70 text-amber-200 font-bold text-xs sm:text-sm border border-amber-400/70 active:scale-[0.98] transition-transform duration-150 whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span>{tr.hub.armory}</span>
              </button>
              <button
                type="button"
                onClick={handleReturnToTitle}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs sm:text-sm border border-slate-600 active:scale-[0.98] transition-transform duration-150 whitespace-nowrap"
              >
                {tr.endScreen.returnHub}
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
            {tr.portrait.title}
          </h2>
          <p className="mt-2 max-w-xs text-sm text-slate-400">{tr.portrait.desc}</p>
        </div>
      )}

      {/* Active Gameplay Bottom-Right Signature Ultimate Button */}
      {hud.gameState === 'PLAYING' && hud.ultimateName && !isPortrait && (
        <button
          type="button"
          onClick={() => engineRef.current?.triggerUltimate()}
          disabled={hud.ultimateChargePct < 100}
          aria-label={tr.characters[hud.characterId]?.ultimateName ?? hud.ultimateName}
          title={`${tr.characters[hud.characterId]?.ultimateName ?? hud.ultimateName} (Space / E)`}
          className={`safe-bottom-right fixed z-20 flex items-center gap-2 min-h-[46px] px-3 py-1.5 rounded-xl border-2 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 ${
            hud.ultimateChargePct >= 100
              ? hud.characterId === 'fortification_officer'
                ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-slate-950 shadow-[0_3px_0_#090D16] active:translate-y-0.5 active:shadow-none'
                : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 border-slate-950 shadow-[0_3px_0_#090D16] active:translate-y-0.5 active:shadow-none'
              : 'bg-slate-950/85 text-slate-300 border-slate-700/85 opacity-90 cursor-not-allowed'
          }`}
        >
          <span
            className={`flex items-center justify-center w-7 h-7 rounded-lg border shrink-0 ${
              hud.ultimateChargePct >= 100
                ? 'bg-slate-950/15 border-slate-950/30 text-slate-950'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            <Zap className="w-4 h-4 fill-current" aria-hidden="true" />
          </span>
          <div className="text-start min-w-[74px]">
            <div
              className="text-[11px] font-bold leading-tight whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {hud.ultimateChargePct >= 100 ? tr.hud.ultimateReady : tr.hud.ultimateCharging}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <div className="w-12 h-1.5 rounded-sm bg-slate-950/35 overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    hud.ultimateChargePct >= 100 ? 'bg-slate-950' : 'bg-sky-400'
                  }`}
                  style={{ width: `${hud.ultimateChargePct}%` }}
                />
              </div>
              <span dir="ltr" className="font-mono text-[10px] font-bold tabular-nums leading-none">
                {hud.ultimateChargePct >= 100
                  ? 'SPACE'
                  : `${hud.ultimateChargePct}${pctSign}`}
              </span>
            </div>
          </div>
        </button>
      )}

      {/* Subtle Bottom-Left Version Tag (Tap 5x to open Dev Test Panel) */}
      {!isPortrait && (
        <button
          type="button"
          dir="ltr"
          onClick={handleVersionTap}
          aria-label="Game version"
          className="safe-bottom-left fixed z-40 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-400/60 hover:text-slate-200/90 transition-colors"
        >
          {tr.common.versionPrefix}1.0.0
        </button>
      )}

      {/* Live Slide-Down Achievement Banner */}
      {!isPortrait && (
        <AchievementBanner
          milestone={activeBanner}
          visible={bannerVisible}
          language={lang}
        />
      )}

      {/* Hidden Dev Test Panel */}
      {devPanelOpen && !isPortrait && (
        <DevTestPanel
          inRun={isPlayingHudVisible}
          language={lang}
          onLevelUp={handleDevLevelUp}
          onSpawnBoss={handleDevSpawnBoss}
          onHealFull={handleDevHealFull}
          onAddMedals={handleDevAddMedals}
          onClose={() => setDevPanelOpen(false)}
        />
      )}
    </main>
  );
}
