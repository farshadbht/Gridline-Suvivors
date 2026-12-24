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
  LayoutGrid,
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
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomOut,
} from 'lucide-react';
import { AchievementBanner } from './components/AchievementBanner';
import { CharacterIcon } from './components/CharacterIcon';
import { DevTestPanel } from './components/DevTestPanel';
import { EnergyBadge, OutOfEnergyModal } from './components/EnergyIndicator';
import { ExtrasModal, ExtrasTabId } from './components/ExtrasModal';
import { ParentGateModal } from './components/ParentGateModal';
import { SettingsModal } from './components/SettingsModal';
import {
  MockPurchaseConfirmModal,
  PendingPurchaseAction,
  ToyShopModal,
} from './components/ToyShopModal';
import { isPackagedNativeApp } from './hooks/usePWAInstall';
import { CharacterThreatBadges, EliteThreatBadges, ThreatIcon } from './components/ThreatBadgeIcon';
import { UpgradeIcon } from './components/UpgradeIcon';
import { CHARACTER_LIST, CHARACTERS } from './config/characters';
import { MilestoneConfig, MilestoneId } from './config/milestones';
import { DEFAULT_GAME_MODE, GAME_MODES, GAME_MODE_LIST, GameModeId } from './config/modes';
import { THEME_LIST, THEMES, ThemeId } from './config/themes';
import {
  EVOLUTION_BY_WEAPON,
  MAX_ACTIVE_PASSIVES,
  MAX_ACTIVE_WEAPONS,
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
import {
  consumeEnergy,
  EnergyState,
  getMsUntilNextDailyReset,
  loadEnergyState,
  MAX_DAILY_ENERGY,
  refillEnergyFull,
  refreshEnergyIfNewDay,
} from './game/energy';
import {
  equipSoldierTheme,
  getSoldierThemeConfig,
  loadShopState,
  purchaseSoldierTheme,
  resetShopStateForTest,
  ShopState,
  SoldierThemeId,
  unlockUnlimitedPlay,
} from './game/shop';
import {
  clearBossDefeatRecords,
  createEmptyBossDefeatRecords,
  loadBossDefeatRecords,
  recordBossDefeat,
  type BossDefeatRecords,
  type BossId,
} from './game/bosses';
import { SurvivalEngine } from './game/engine';
import {
  ArmoryUpgradeId,
  CAMERA_ZOOM_LEVELS,
  CHARACTER_MEDAL_MILESTONES,
  CharacterThreatClears,
  GameSettings,
  getCameraZoomLabel,
  hasAffordableArmoryUpgrade,
  isCharacterUnlocked,
  isThemeUnlocked,
  loadCameraZoom,
  loadCharacterThreatClears,
  loadGameSettings,
  loadLastLoadout,
  loadMetaProgression,
  MetaProgression,
  purchaseArmoryUpgrade,
  recordCharacterThreatClear,
  resetCharacterThreatClears,
  resetLastLoadout,
  resetMetaProgression,
  saveGameSettings,
  saveLastLoadout,
  saveMetaProgression,
} from './game/meta';
import { formatClock, formatNumber } from './i18n/format';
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
  FallbackChoiceId,
  HudSnapshot,
  RunCompletePayload,
  TACTICAL_DOCTRINES,
  TACTICAL_DOCTRINE_MAP,
  TacticalDoctrineId,
  UpgradeOption,
} from './game/types';
import { isFallbackOptionList } from './game/upgrades';
import {
  formatLoc,
  getLocalizedEventText,
  getLocalizedUpgradeOption,
  getTranslations,
} from './i18n/translations';

type TitleStage = 'title' | 'setup';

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
    spring_mortar: 0,
    toy_minefield: 0,
    static_coil: 0,
    ricochet_disc: 0,
    recon_drone: 0,
    confetti_flak: 0,
    combat_boots: 0,
    radar_magnet: 0,
    reactive_plating: 0,
    capacitor_coil: 0,
    gyro_stabilizer: 0,
    targeting_optics: 0,
    ammo_crate: 0,
    blast_fuse: 0,
    overclock_chip: 0,
    rubber_bumper: 0,
    wing_battery: 0,
    brass_powder: 0,
  },
  evolutions: {
    swarm_barrage: false,
    plasma_sawblades: false,
    carpet_bombing: false,
    ion_storm: false,
    railgun_lance: false,
    autonomous_bastion: false,
    cluster_jackbox: false,
    seismic_carpet: false,
    tesla_overdrive: false,
    hyper_spinner: false,
    sky_squadron: false,
    party_broadside: false,
  },
  upgradeChoices: [],
  rerollsRemaining: 2,
  banishesRemaining: 2,
  threatModifiers: createDefaultThreatModifiers(),
  lastRunMedals: null,
  activeEvent: null,
  activeBoss: null,
  bossAlert: null,
  ultimateName: null,
  ultimateChargePct: 0,
  overclockSec: 0,
  bonusMedals: 0,
  fallbackAutoPick: null,
};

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
  const [bossRecords, setBossRecords] = useState<BossDefeatRecords>(() => loadBossDefeatRecords());
  const [endlessBestSec, setEndlessBestSec] = useState<number>(() => loadEndlessBestSec());
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [extrasTab, setExtrasTab] = useState<ExtrasTabId>('armory');
  const [modifiersOpen, setModifiersOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [energyState, setEnergyState] = useState<EnergyState>(() => loadEnergyState());
  const [energyMsUntilReset, setEnergyMsUntilReset] = useState<number>(() =>
    getMsUntilNextDailyReset()
  );
  const [energyModalOpen, setEnergyModalOpen] = useState(false);
  const [shopState, setShopState] = useState<ShopState>(() => loadShopState());
  const [shopOpen, setShopOpen] = useState(false);
  const [gateTarget, setGateTarget] = useState<PendingPurchaseAction | null>(null);
  const [confirmedPurchase, setConfirmedPurchase] = useState<PendingPurchaseAction | null>(null);
  const [titleStage, setTitleStage] = useState<TitleStage>('title');
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [unlocks, setUnlocks] = useState<UnlocksState>(() =>
    loadUnlocksState(meta.totalMedalsEarned)
  );
  const unlocksRef = useRef<UnlocksState>(unlocks);
  const [bannerQueue, setBannerQueue] = useState<MilestoneConfig[]>([]);
  const [activeBanner, setActiveBanner] = useState<MilestoneConfig | null>(null);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [banishMode, setBanishMode] = useState(false);
  const [fallbackSetDefault, setFallbackSetDefault] = useState(false);
  const [banishNotice, setBanishNotice] = useState<{ title: string; slotIndex: number } | null>(
    null
  );
  const banishNoticeTimerRef = useRef<number | null>(null);
  const [shareFeedback, setShareFeedback] = useState<'idle' | 'copied' | 'shared'>('idle');
  const [devPanelOpen, setDevPanelOpen] = useState(false);
  const [debugDesertColliders, setDebugDesertColliders] = useState(false);
  const [debugArcticColliders, setDebugArcticColliders] = useState(false);
  const [debugJungleColliders, setDebugJungleColliders] = useState(false);
  const [debugNavalColliders, setDebugNavalColliders] = useState(false);
  const [debugUrbanColliders, setDebugUrbanColliders] = useState(false);
  const [debugVolcanicColliders, setDebugVolcanicColliders] = useState(false);
  const [devTelemetryEnabled, setDevTelemetryEnabled] = useState(false);
  const [devTelemetry, setDevTelemetry] = useState({
    w: 0,
    h: 0,
    vvScale: 1,
    dpr: 1,
    fps: 0,
  });
  const devTapCountRef = useRef(0);
  const devLastTapRef = useRef(0);
  const firstTapFullscreenRef = useRef(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [savedLoadoutInit] = useState(() => {
    const saved = loadLastLoadout();
    const validChar: CharacterId =
      saved && isCharacterUnlocked(saved.characterId, meta.totalMedalsEarned, unlocks.claimed)
        ? saved.characterId
        : 'supreme_leader';
    const validTheme: ThemeId =
      saved && isThemeUnlocked(saved.themeId, unlocks.claimed) ? saved.themeId : 'desert';
    return {
      characterId: validChar,
      themeId: validTheme,
      modeId: saved?.modeId ?? DEFAULT_GAME_MODE,
      doctrineId: saved?.doctrineId ?? ('standard' as TacticalDoctrineId),
      threatModifiers: saved?.threatModifiers ?? createDefaultThreatModifiers(),
      hasPlayed: Boolean(saved?.hasPlayed),
    };
  });
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(savedLoadoutInit.themeId);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>(
    savedLoadoutInit.characterId
  );
  const [previewedHeroId, setPreviewedHeroId] = useState<CharacterId | null>(null);
  const [selectedMode, setSelectedMode] = useState<GameModeId>(savedLoadoutInit.modeId);
  const [selectedDoctrine, setSelectedDoctrine] = useState<TacticalDoctrineId>(
    savedLoadoutInit.doctrineId
  );
  const [buildDrawerOpen, setBuildDrawerOpen] = useState(false);
  const [selectedThreats, setSelectedThreats] = useState<ThreatModifiersState>(
    savedLoadoutInit.threatModifiers
  );
  const [hasQuickStart, setHasQuickStart] = useState<boolean>(savedLoadoutInit.hasPlayed);
  const initialLoadoutRef = useRef(savedLoadoutInit);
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
        if (payload.reward.totalEarned > 0) {
          const { nextState, newlyUnlocked, changed } = applyMilestoneProgressDelta(
            unlocksRef.current,
            { medalsBankedDelta: payload.reward.totalEarned },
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
      },
      (bossId: BossId) => {
        setBossRecords(recordBossDefeat(bossId));
      }
    );
    const initialSettings = loadGameSettings();
    soundEngine.setMasterVolume(initialSettings.masterVolume);
    soundEngine.setSfxVolume(initialSettings.sfxVolume);
    soundEngine.setMusicVolume(initialSettings.musicVolume);
    soundEngine.setMuted(initialSettings.muted);
    soundEngine.setHapticsEnabled(initialSettings.hapticsEnabled);
    engine.setCameraZoom(initialSettings.cameraZoom);
    engine.setPerformanceMode(initialSettings.performanceMode);
    engine.setLanguage(initialSettings.language);
    const saved = initialLoadoutRef.current;
    engine.setCharacter(saved.characterId);
    engine.setTheme(saved.themeId);
    engine.setMode(saved.modeId);
    engine.setDoctrine(saved.doctrineId);
    engine.setThreatModifiers(saved.threatModifiers);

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
      if (!target || !target.closest('.overflow-y-auto, .overflow-x-auto')) {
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

  // Enforce Landscape orientation check, debounced visualViewport sync & fullscreen state
  useEffect(() => {
    let rafId: number | null = null;
    let settleTimer: number | null = null;

    const applyViewportSync = () => {
      const vv = window.visualViewport;
      const vw = vv && vv.width > 0 ? vv.width : window.innerWidth;
      const vh = vv && vv.height > 0 ? vv.height : window.innerHeight;
      const portrait = vh > vw;
      setIsPortrait(portrait);
      setIsFullscreen(isDocumentFullscreen());
      engineRef.current?.setPortraitLocked(portrait);
      engineRef.current?.resize();
    };

    const scheduleViewportSync = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        applyViewportSync();
      });
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
      settleTimer = window.setTimeout(() => {
        settleTimer = null;
        applyViewportSync();
      }, 140);
    };

    const onFirstTap = () => {
      if (firstTapFullscreenRef.current) return;
      firstTapFullscreenRef.current = true;
      enterFullscreenAndLockLandscape();
      scheduleViewportSync();
    };

    const handleResume = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      syncNativeImmersiveBars();
      scheduleViewportSync();
    };

    syncNativeImmersiveBars();
    applyViewportSync();
    window.addEventListener('resize', scheduleViewportSync);
    window.addEventListener('orientationchange', scheduleViewportSync);
    window.addEventListener('focus', handleResume);
    window.addEventListener('pageshow', handleResume);
    document.addEventListener('visibilitychange', handleResume);
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', scheduleViewportSync);
      vv.addEventListener('scroll', scheduleViewportSync);
    }
    const screenOrientation =
      typeof screen !== 'undefined' ? screen.orientation : undefined;
    if (screenOrientation && typeof screenOrientation.addEventListener === 'function') {
      screenOrientation.addEventListener('change', scheduleViewportSync);
    }
    document.addEventListener('fullscreenchange', scheduleViewportSync);
    document.addEventListener('webkitfullscreenchange', scheduleViewportSync);
    document.addEventListener('click', onFirstTap, { once: true, capture: true });
    document.addEventListener('touchend', onFirstTap, { once: true, capture: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      window.removeEventListener('resize', scheduleViewportSync);
      window.removeEventListener('orientationchange', scheduleViewportSync);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('pageshow', handleResume);
      document.removeEventListener('visibilitychange', handleResume);
      if (vv) {
        vv.removeEventListener('resize', scheduleViewportSync);
        vv.removeEventListener('scroll', scheduleViewportSync);
      }
      if (screenOrientation && typeof screenOrientation.removeEventListener === 'function') {
        screenOrientation.removeEventListener('change', scheduleViewportSync);
      }
      document.removeEventListener('fullscreenchange', scheduleViewportSync);
      document.removeEventListener('webkitfullscreenchange', scheduleViewportSync);
      document.removeEventListener('click', onFirstTap, { capture: true });
      document.removeEventListener('touchend', onFirstTap, { capture: true });
    };
  }, []);

  // Poll lightweight viewport/FPS telemetry only when explicitly toggled on inside DevTestPanel
  useEffect(() => {
    if (!devTelemetryEnabled) return;
    const sample = () => {
      const vv = window.visualViewport;
      setDevTelemetry({
        w: window.innerWidth,
        h: window.innerHeight,
        vvScale: vv ? Number(vv.scale.toFixed(2)) : 1,
        dpr: Number((engineRef.current?.getDpr() ?? Math.min(window.devicePixelRatio || 1, 1.5)).toFixed(2)),
        fps: Math.round(engineRef.current?.getRollingFps() ?? 0),
      });
    };
    sample();
    const timer = window.setInterval(sample, 400);
    return () => window.clearInterval(timer);
  }, [devTelemetryEnabled]);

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

  // Persist last selected loadout for Quick Start recall
  useEffect(() => {
    saveLastLoadout({
      characterId: selectedCharacter,
      themeId: selectedTheme,
      modeId: selectedMode,
      doctrineId: selectedDoctrine,
      threatModifiers: selectedThreats,
      hasPlayed: hasQuickStart,
    });
  }, [
    selectedCharacter,
    selectedTheme,
    selectedMode,
    selectedDoctrine,
    selectedThreats,
    hasQuickStart,
  ]);

  const handleOpenExtras = useCallback((tab: ExtrasTabId = 'armory') => {
    soundEngine.unlock();
    setSettingsOpen(false);
    setModifiersOpen(false);
    setExtrasTab(tab);
    setExtrasOpen(true);
  }, []);

  const handleOpenSetup = useCallback(() => {
    soundEngine.unlock();
    enterFullscreenAndLockLandscape();
    soundEngine.playPurchase();
    setPreviewedHeroId(null);
    setModifiersOpen(false);
    setTitleStage('setup');
  }, []);

  // Tick daily energy countdown & handle local midnight rollover
  useEffect(() => {
    const syncEnergyClock = () => {
      const now = new Date();
      setEnergyMsUntilReset(getMsUntilNextDailyReset(now));
      setEnergyState((prev) => refreshEnergyIfNewDay(prev, now));
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncEnergyClock();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (energyState.energy >= MAX_DAILY_ENERGY && !energyModalOpen) {
      return () => {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      };
    }

    syncEnergyClock();
    const timer = window.setInterval(syncEnergyClock, 1000);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [energyState.energy, energyModalOpen]);

  const isFallbackLevelUp = isFallbackOptionList(hud.upgradeChoices);

  // Clear banish targeting and fallback checkbox whenever transitioning out of their valid state
  useEffect(() => {
    if (isFallbackLevelUp && banishMode) {
      setBanishMode(false);
    }
    if (hud.gameState !== 'LEVEL_UP' || !isFallbackLevelUp) {
      setFallbackSetDefault(false);
    }
  }, [hud.gameState, isFallbackLevelUp, banishMode]);

  // Keyboard shortcuts 1/2/3/4 for level-up cards (disabled during banish targeting; Escape cancels banish)
  useEffect(() => {
    if (hud.gameState !== 'LEVEL_UP' || hud.upgradeChoices.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && banishMode) {
        setBanishMode(false);
        return;
      }
      if (banishMode) return;
      const shouldSetDefault = isFallbackLevelUp && fallbackSetDefault;
      if (e.key === '1' && hud.upgradeChoices[0]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[0].id, shouldSetDefault);
        setFallbackSetDefault(false);
      } else if (e.key === '2' && hud.upgradeChoices[1]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[1].id, shouldSetDefault);
        setFallbackSetDefault(false);
      } else if (e.key === '3' && hud.upgradeChoices[2]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[2].id, shouldSetDefault);
        setFallbackSetDefault(false);
      } else if (e.key === '4' && hud.upgradeChoices[3]) {
        engineRef.current?.selectUpgrade(hud.upgradeChoices[3].id, shouldSetDefault);
        setFallbackSetDefault(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.gameState, hud.upgradeChoices, banishMode, isFallbackLevelUp, fallbackSetDefault]);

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
      if (!isCharacterUnlocked(charId, meta.totalMedalsEarned, unlocks.claimed)) {
        setPreviewedHeroId(charId);
        return;
      }
      setPreviewedHeroId(null);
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
      if (patch.musicVolume !== undefined) {
        soundEngine.setMusicVolume(next.musicVolume);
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
    clearBossDefeatRecords();
    const freshUnlocks = resetUnlocksState();
    resetLastLoadout();
    const defaultThreats = createDefaultThreatModifiers();

    setMeta(freshMeta);
    setCharacterThreats(freshThreats);
    setRecords([]);
    setBossRecords(createEmptyBossDefeatRecords());
    setEndlessBestSec(0);
    unlocksRef.current = freshUnlocks;
    setUnlocks(freshUnlocks);
    setBannerQueue([]);
    setActiveBanner(null);
    setBannerVisible(false);
    setSelectedCharacter('supreme_leader');
    setPreviewedHeroId(null);
    setSelectedTheme('desert');
    setSelectedMode(DEFAULT_GAME_MODE);
    setSelectedDoctrine('standard');
    setSelectedThreats(defaultThreats);
    setHasQuickStart(false);

    engineRef.current?.setArmoryRanks(freshMeta.armoryRanks);
    engineRef.current?.setCharacter('supreme_leader');
    engineRef.current?.setTheme('desert');
    engineRef.current?.setMode(DEFAULT_GAME_MODE);
    engineRef.current?.setDoctrine('standard');
    engineRef.current?.setThreatModifiers(defaultThreats);
  }, []);

  const handleOpenArmoryFromSummary = useCallback(() => {
    engineRef.current?.returnToTitle();
    setTitleStage('title');
    setSettingsOpen(false);
    setModifiersOpen(false);
    setExtrasTab('armory');
    setExtrasOpen(true);
  }, []);

  const handleOpenEnergyModal = useCallback(() => {
    soundEngine.unlock();
    const now = new Date();
    setEnergyState((prev) => refreshEnergyIfNewDay(prev, now));
    setEnergyMsUntilReset(getMsUntilNextDailyReset(now));
    setEnergyModalOpen(true);
  }, []);

  const handleRefillEnergyTest = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playPurchase();
    const now = new Date();
    setEnergyState((prev) => refillEnergyFull(prev, { trackMockPurchase: false }, now));
    setEnergyMsUntilReset(getMsUntilNextDailyReset(now));
  }, []);

  const handleOpenShop = useCallback(() => {
    soundEngine.unlock();
    setExtrasOpen(false);
    setModifiersOpen(false);
    setSettingsOpen(false);
    setEnergyModalOpen(false);
    setShopOpen(true);
  }, []);

  const handleEquipSoldierTheme = useCallback((themeId: SoldierThemeId) => {
    soundEngine.unlock();
    soundEngine.playPurchase();
    setShopState((prev) => equipSoldierTheme(prev, themeId));
  }, []);

  const handleRequestPurchase = useCallback((action: PendingPurchaseAction) => {
    soundEngine.unlock();
    setConfirmedPurchase(null);
    setGateTarget(action);
  }, []);

  const handleParentGatePass = useCallback(() => {
    if (gateTarget) {
      setConfirmedPurchase(gateTarget);
    }
    setGateTarget(null);
  }, [gateTarget]);

  const handleCompleteMockPurchase = useCallback((action: PendingPurchaseAction) => {
    soundEngine.unlock();
    soundEngine.playPurchase();
    if (action.kind === 'energy_refill') {
      const now = new Date();
      setEnergyState((prev) => refillEnergyFull(prev, { trackMockPurchase: true }, now));
      setEnergyMsUntilReset(getMsUntilNextDailyReset(now));
      setEnergyModalOpen(false);
    } else if (action.kind === 'unlimited_play') {
      setShopState((prev) => unlockUnlimitedPlay(prev));
    } else if (action.kind === 'soldier_theme') {
      setShopState((prev) => purchaseSoldierTheme(prev, action.themeId));
    }
    setConfirmedPurchase(null);
  }, []);

  const handleResetTestPurchases = useCallback(() => {
    soundEngine.unlock();
    setShopState(resetShopStateForTest());
  }, []);

  const handleStart = useCallback(() => {
    soundEngine.unlock();
    const now = new Date();
    const energyResult = consumeEnergy(energyState, 1, now, shopState.unlimitedEnergy);
    setEnergyState(energyResult.next);
    setEnergyMsUntilReset(getMsUntilNextDailyReset(now));
    if (!energyResult.allowed) {
      setExtrasOpen(false);
      setModifiersOpen(false);
      setSettingsOpen(false);
      setShopOpen(false);
      setEnergyModalOpen(true);
      return;
    }
    enterFullscreenAndLockLandscape();
    setExtrasOpen(false);
    setModifiersOpen(false);
    setSettingsOpen(false);
    setShopOpen(false);
    setEnergyModalOpen(false);
    setBanishMode(false);
    setFallbackSetDefault(false);
    setPreviewedHeroId(null);
    setShareFeedback('idle');
    setHasQuickStart(true);
    saveLastLoadout({
      characterId: selectedCharacter,
      themeId: selectedTheme,
      modeId: selectedMode,
      doctrineId: selectedDoctrine,
      threatModifiers: selectedThreats,
      hasPlayed: true,
    });
    engineRef.current?.startNewGame();
  }, [
    energyState,
    shopState.unlimitedEnergy,
    selectedCharacter,
    selectedTheme,
    selectedMode,
    selectedDoctrine,
    selectedThreats,
  ]);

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
    if (isFallbackLevelUp) return;
    soundEngine.unlock();
    setBanishMode(false);
    setBanishNotice(null);
    if (banishNoticeTimerRef.current !== null) {
      window.clearTimeout(banishNoticeTimerRef.current);
      banishNoticeTimerRef.current = null;
    }
    engineRef.current?.rerollUpgrades();
  }, [isFallbackLevelUp]);

  const handleToggleBanishMode = useCallback(() => {
    if (isFallbackLevelUp) return;
    soundEngine.unlock();
    setBanishMode((prev) => !prev);
  }, [isFallbackLevelUp]);

  const handleSetFallbackAutoPick = useCallback((choice: FallbackChoiceId | null) => {
    soundEngine.unlock();
    engineRef.current?.setFallbackAutoPick(choice);
  }, []);

  const handleUpgradeCardClick = useCallback(
    (opt: UpgradeOption, slotIndex: number) => {
      const isFallbackCard = Boolean(opt.isFallback || opt.lockedAction);
      if (banishMode && !isFallbackCard) {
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
      engineRef.current?.selectUpgrade(opt.id, isFallbackLevelUp && fallbackSetDefault);
      setFallbackSetDefault(false);
    },
    [banishMode, settings.language, isFallbackLevelUp, fallbackSetDefault]
  );

  const handleReturnToTitle = useCallback(() => {
    setExtrasOpen(false);
    setModifiersOpen(false);
    setSettingsOpen(false);
    setBanishMode(false);
    setFallbackSetDefault(false);
    setPreviewedHeroId(null);
    setShareFeedback('idle');
    setTitleStage('title');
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

  const handleToggleDesertColliders = useCallback(() => {
    setDebugDesertColliders((prev) => {
      const next = !prev;
      engineRef.current?.setDebugDesertColliders(next);
      return next;
    });
  }, []);

  const handleToggleArcticColliders = useCallback(() => {
    setDebugArcticColliders((prev) => {
      const next = !prev;
      engineRef.current?.setDebugArcticColliders(next);
      return next;
    });
  }, []);

  const handleToggleJungleColliders = useCallback(() => {
    setDebugJungleColliders((prev) => {
      const next = !prev;
      engineRef.current?.setDebugJungleColliders(next);
      return next;
    });
  }, []);

  const handleToggleNavalColliders = useCallback(() => {
    setDebugNavalColliders((prev) => {
      const next = !prev;
      engineRef.current?.setDebugNavalColliders(next);
      return next;
    });
  }, []);

  const handleToggleUrbanColliders = useCallback(() => {
    setDebugUrbanColliders((prev) => {
      const next = !prev;
      engineRef.current?.setDebugUrbanColliders(next);
      return next;
    });
  }, []);

  const handleToggleVolcanicColliders = useCallback(() => {
    setDebugVolcanicColliders((prev) => {
      const next = !prev;
      engineRef.current?.setDebugVolcanicColliders(next);
      return next;
    });
  }, []);

  const canAffordAnyArmory = hasAffordableArmoryUpgrade(meta);
  const unclaimedUnlocksCount = getUnclaimedMilestoneCount(unlocks);
  const hasExtrasBadge = canAffordAnyArmory || unclaimedUnlocksCount > 0;
  const activeThreatBonusPct = getThreatMedalBonusPct(selectedThreats);
  const hasActiveModifiers = selectedDoctrine !== 'standard' || activeThreatBonusPct > 0;
  const displayedHeroId = previewedHeroId ?? selectedCharacter;
  const displayedHeroCfg = CHARACTERS[displayedHeroId];
  const displayedHeroUnlocked = isCharacterUnlocked(
    displayedHeroId,
    meta.totalMedalsEarned,
    unlocks.claimed
  );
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
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-black select-none"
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
                  {tr.hud.hp}{' '}
                  <span dir="ltr">
                    {formatNumber(hud.hp, lang)}/{formatNumber(hud.maxHp, lang)}
                  </span>
                </span>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-slate-200 bg-slate-950/80 border border-slate-800/80 rounded-lg px-2 py-1 whitespace-nowrap">
                <span className="font-mono tabular-nums text-sky-400">
                  {tr.common.lv} {formatNumber(hud.level, lang)}
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span dir="ltr" className="font-mono tabular-nums text-slate-300">
                  {formatNumber(hud.xp, lang)}/{formatNumber(hud.xpToNext, lang)} XP
                </span>
              </div>

              {hud.overclockSec > 0 && (
                <div className="flex items-center gap-1 bg-cyan-950/90 border border-cyan-400/80 rounded-lg px-2 py-1 text-[10px] sm:text-[11px] font-mono font-bold tabular-nums text-cyan-300 whitespace-nowrap shadow-sm">
                  <Zap className="w-3 h-3 text-amber-300 fill-current shrink-0" aria-hidden="true" />
                  <span>
                    {tr.hud.overclockActive} {formatNumber(hud.overclockSec, lang)}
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
                  <span>+{formatNumber(hud.bonusMedals, lang)}</span>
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
                  hud.modeId === 'endless' ? hud.timeSurvivedSec : hud.timeRemainingSec,
                  lang
                )}
              </span>
            </div>

            {/* End: Defeated Counter + Zoom, 1x/2x Speed, Mute, Fullscreen & Pause Controls */}
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
              <div className="hidden md:flex items-center gap-1.5 bg-slate-950/80 border border-slate-800/80 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-200 whitespace-nowrap">
                <span className="font-mono font-bold tabular-nums text-amber-400">
                  {formatNumber(hud.kills, lang)}
                </span>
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

                <span
                  className="font-mono text-[9px] font-bold px-1 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-slate-300 tabular-nums"
                  title={`${activeWeapons.length}/${MAX_ACTIVE_WEAPONS} · ${activePassives.length}/${MAX_ACTIVE_PASSIVES}`}
                >
                  {activeWeapons.length}/{MAX_ACTIVE_WEAPONS} · {activePassives.length}/{MAX_ACTIVE_PASSIVES}
                </span>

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
                      {tr.hud.buildDrawerTitle} ({activeWeapons.length}/{MAX_ACTIVE_WEAPONS} · {activePassives.length}/{MAX_ACTIVE_PASSIVES})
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

            {hud.activeBoss && hud.gameState === 'PLAYING' && (
              <div className="flex justify-center pe-6 sm:pe-8">
                <div
                  className="w-full max-w-[340px] rounded-lg bg-slate-950/85 border px-2.5 py-1 shadow-md"
                  style={{ borderColor: hud.activeBoss.accentColor }}
                  role="status"
                  aria-live="polite"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] leading-tight mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ backgroundColor: hud.activeBoss.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="font-bold text-slate-50 truncate">
                        {lang === 'fa' ? hud.activeBoss.nameFa : hud.activeBoss.name}
                      </span>
                      {hud.activeBoss.isMajor && (
                        <span className="text-[9px] font-black uppercase px-1 rounded bg-rose-600/35 text-rose-200 border border-rose-400/50 shrink-0">
                          {lang === 'fa' ? 'باس بزرگ' : 'MAJOR'}
                        </span>
                      )}
                      {hud.activeBoss.extraActiveCount > 0 && (
                        <span
                          dir="ltr"
                          className="font-mono font-bold text-amber-300 shrink-0"
                        >
                          +{hud.activeBoss.extraActiveCount}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {hud.activeBoss.statusTag !== 'none' && (
                        <span
                          className={`text-[9px] font-bold uppercase px-1 rounded ${
                            hud.activeBoss.statusTag === 'overheat'
                              ? 'bg-amber-500/25 text-amber-300'
                              : hud.activeBoss.statusTag === 'stunned'
                                ? 'bg-sky-500/25 text-sky-300'
                                : hud.activeBoss.statusTag === 'charging'
                                  ? 'bg-orange-500/25 text-orange-300'
                                  : 'bg-emerald-500/25 text-emerald-300'
                          }`}
                        >
                          {hud.activeBoss.statusTag === 'overheat'
                            ? lang === 'fa'
                              ? 'داغ‌کرده'
                              : 'OVERHEAT'
                            : hud.activeBoss.statusTag === 'stunned'
                              ? lang === 'fa'
                                ? 'گیج‌شده'
                                : 'STUNNED'
                              : hud.activeBoss.statusTag === 'charging'
                                ? lang === 'fa'
                                  ? 'یورش'
                                  : 'CHARGE'
                                : lang === 'fa'
                                  ? 'خمپاره'
                                  : 'MORTAR'}
                        </span>
                      )}
                      <div className="flex items-center gap-0.5" aria-label="Phase">
                        {Array.from({ length: hud.activeBoss.maxPhases }).map((_, pIdx) => (
                          <span
                            key={pIdx}
                            className="w-2 h-1.5 rounded-xs border border-slate-900"
                            style={{
                              backgroundColor:
                                pIdx < hud.activeBoss!.phase
                                  ? hud.activeBoss!.accentColor
                                  : '#334155',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-sm bg-slate-800 overflow-hidden border border-slate-900">
                    <div
                      className="h-full transition-[width] duration-100"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100)
                        )}%`,
                        backgroundColor:
                          hud.activeBoss.statusTag === 'overheat'
                            ? '#FACC15'
                            : hud.activeBoss.statusTag === 'stunned'
                              ? '#38BDF8'
                              : hud.activeBoss.accentColor,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {hud.bossAlert && hud.gameState === 'PLAYING' && (
              <div className="flex justify-center pe-6 sm:pe-8 pointer-events-none">
                <div
                  className={`px-3 py-1 rounded-md border shadow-lg text-center max-w-[340px] ${
                    hud.bossAlert.isMajor
                      ? 'bg-rose-950/90 border-rose-400/80 text-rose-100'
                      : 'bg-slate-950/90 border-amber-400/70 text-amber-100'
                  }`}
                  role="alert"
                >
                  <div className="text-[10px] font-black tracking-wide uppercase">
                    {hud.bossAlert.isMajor
                      ? lang === 'fa'
                        ? 'هشدار! باس بزرگ وارد شد'
                        : 'WARNING! MAJOR BOSS INCOMING'
                      : lang === 'fa'
                        ? 'هشدار! باس وارد میدان شد'
                        : 'BOSS INCOMING'}
                  </div>
                  <div className="text-[11px] font-bold text-white truncate">
                    {lang === 'fa' ? hud.bossAlert.nameFa : hud.bossAlert.name}
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>
      )}

      {/* Main Menu Full-Screen Background (unmounted outside Title Screen) */}
      {hud.gameState === 'TITLE' && titleStage === 'title' && !isPortrait && (
        <div
          className="main-menu-bg pointer-events-none fixed inset-0 z-20 select-none bg-[#1c140e]"
          aria-hidden="true"
        >
          <img
            src="./assets/aistudio/Gemini_Generated_Image_56c76a33475d219f_5945d6b0.jpeg"
            alt=""
            decoding="async"
            draggable={false}
            className="block w-full h-full object-cover object-center"
          />
          <div className="main-menu-scrim absolute inset-0" />
        </div>
      )}

      {/* Stage 1: Clean Title Screen (Logo in Art + Lower-Center Controls + Corner Safe Areas) */}
      {hud.gameState === 'TITLE' &&
        titleStage === 'title' &&
        !extrasOpen &&
        !settingsOpen &&
        !modifiersOpen &&
        !isPortrait && (
          <div className="menu-safe-overlay absolute inset-0 z-30 flex flex-col justify-between overflow-hidden">
            {/* Compact Corner Bar: Energy & Settings (keeps upper-center sky logo completely clear) */}
            <div className="flex items-start justify-between gap-2 pt-0.5">
              <EnergyBadge
                energy={energyState.energy}
                maxEnergy={MAX_DAILY_ENERGY}
                msUntilReset={energyMsUntilReset}
                language={lang}
                unlimitedEnergy={shopState.unlimitedEnergy}
                showCountdown
                compactOnNarrow
                onClick={handleOpenEnergyModal}
              />

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  setSettingsOpen(true);
                }}
                aria-label={tr.hub.settings}
                title={tr.hub.settings}
                className="flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-slate-950/80 hover:bg-slate-900 text-slate-100 border border-slate-700/90 shadow-lg active:scale-95 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <Settings className="w-5 h-5 text-slate-100" aria-hidden="true" />
              </button>
            </div>

            {/* Lower-Center Action Cluster (leaves title logo, left heroes, and right enemies clear) */}
            <div className="mt-auto flex flex-col items-center gap-2 pb-1 sm:pb-1.5">
              {/* Primary CTA Row */}
              <div className="flex flex-wrap items-center justify-center gap-2 max-w-full">
                <button
                  type="button"
                  onClick={handleOpenSetup}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[46px] sm:min-h-[52px] min-w-[168px] sm:min-w-[204px] px-7 sm:px-9 py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-base sm:text-lg tracking-wide border-2 border-slate-950 shadow-[0_4px_0_#090D16] active:translate-y-0.5 active:shadow-none transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <Play className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
                  <span>{tr.hub.startBtn}</span>
                </button>

                {hasQuickStart && (
                  <button
                    type="button"
                    onClick={handleStart}
                    className="inline-flex items-center gap-1.5 min-h-[42px] sm:min-h-[46px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-slate-600/90 text-[11px] sm:text-xs text-slate-100 shadow-lg active:scale-[0.98] transition-all duration-150 max-w-[260px] sm:max-w-xs focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    <CharacterIcon id={selectedCharacter} className="w-5 h-5 shrink-0" />
                    <span className="font-bold text-sky-300 whitespace-nowrap">
                      {tr.hub.quickStartBtn}:
                    </span>
                    <span className="truncate font-semibold text-slate-100">
                      {tr.characters[selectedCharacter].name}
                    </span>
                    <span className="hidden sm:inline text-slate-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="hidden sm:inline whitespace-nowrap text-slate-300">
                      {tr.themes[selectedTheme].name}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono whitespace-nowrap text-slate-300">
                      {tr.modes[selectedMode].shortLabel}
                    </span>
                  </button>
                )}
              </div>

              {/* Compact Secondary Navigation Bar */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-full">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    setExtrasOpen(false);
                    setSettingsOpen(false);
                    setModifiersOpen(true);
                  }}
                  aria-label={tr.setup.modifiersBtn}
                  title={tr.setup.modifiersBtn}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold border shadow-lg active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    hasActiveModifiers
                      ? 'bg-slate-950/90 hover:bg-slate-900 text-amber-300 border-amber-400/80'
                      : 'bg-slate-950/85 hover:bg-slate-900 text-slate-100 border-slate-700/90'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-300 shrink-0" aria-hidden="true" />
                  <span>{tr.setup.modifiersBtn}</span>
                  {activeThreatBonusPct > 0 && (
                    <span dir="ltr" className="font-mono text-[10px] font-bold text-amber-300">
                      +{formatNumber(activeThreatBonusPct, lang)}%
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleOpenShop}
                  aria-label={tr.shop.title}
                  title={tr.shop.title}
                  className="inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3 rounded-xl bg-slate-950/85 hover:bg-slate-900 text-amber-200 border border-amber-400/60 text-[11px] sm:text-xs font-bold shadow-lg active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>{tr.shop.title}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenExtras('codex')}
                  aria-label={tr.hub.codex}
                  title={tr.hub.codex}
                  className="inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3 rounded-xl bg-slate-950/85 hover:bg-slate-900 text-slate-100 border border-slate-700/90 text-[11px] sm:text-xs font-bold shadow-lg active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                  <span>{tr.hub.codex}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenExtras(unclaimedUnlocksCount > 0 ? 'unlocks' : 'armory')}
                  aria-label={tr.hub.extrasBtn}
                  title={tr.hub.extrasBtn}
                  className="relative inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3 rounded-xl bg-slate-950/85 hover:bg-slate-900 text-slate-100 border border-slate-700/90 text-[11px] sm:text-xs font-bold shadow-lg active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>{tr.hub.extrasBtn}</span>
                  {hasExtrasBadge && (
                    <span
                      className={`absolute -top-1 -end-1 w-2.5 h-2.5 rounded-full border border-slate-950 ${
                        unclaimedUnlocksCount > 0 ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>
            </div>

            {/* Subtle Creator Credit in Bottom-Right Corner (opposite version tag at safe-bottom-left) */}
            <footer dir="ltr" className="flex justify-end pointer-events-none">
              <span
                dir={isRtl ? 'rtl' : 'ltr'}
                className="text-[10px] sm:text-[11px] font-medium text-slate-100/80 drop-shadow-[0_1px_4px_rgba(2,6,23,0.95)] tracking-wide whitespace-nowrap"
              >
                {tr.common.createdByLine}
              </span>
            </footer>
          </div>
        )}

      {/* Stage 2: Streamlined Pre-Run Setup (Hero Icon Grid → Zone & Mode Pills → Play) */}
      {hud.gameState === 'TITLE' &&
        titleStage === 'setup' &&
        !extrasOpen &&
        !settingsOpen &&
        !modifiersOpen &&
        !isPortrait && (
          <div className="setup-modal-safe absolute inset-0 z-30 flex items-center justify-center bg-slate-950/55">
            <section className="setup-modal-panel w-full max-w-4xl overflow-hidden rounded-2xl bg-slate-900/95 border-2 border-slate-800 px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-2xl flex flex-col gap-1.5 sm:gap-2">
              {/* Top Bar: Back + Title + Medals + Modifiers + Settings */}
              <div className="shrink-0 flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewedHeroId(null);
                      setTitleStage('title');
                    }}
                    aria-label={tr.common.back}
                    className="min-h-[34px] sm:min-h-[38px] flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700 active:scale-95 transition-transform duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    {isRtl ? (
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">{tr.common.back}</span>
                  </button>

                  <h1
                    className="text-sm sm:text-base font-bold tracking-tight text-slate-50 truncate"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tr.setup.selectOperative}
                  </h1>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <EnergyBadge
                    energy={energyState.energy}
                    maxEnergy={MAX_DAILY_ENERGY}
                    msUntilReset={energyMsUntilReset}
                    language={lang}
                    unlimitedEnergy={shopState.unlimitedEnergy}
                    showCountdown
                    compactOnNarrow
                    onClick={handleOpenEnergyModal}
                  />

                  <button
                    type="button"
                    onClick={handleOpenShop}
                    aria-label={tr.shop.title}
                    title={tr.shop.title}
                    className="flex items-center justify-center w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-xl bg-slate-800/90 hover:bg-slate-700 text-amber-300 border border-amber-400/50 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-amber-400"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenExtras('armory')}
                    aria-label={tr.hub.armory}
                    className={`relative min-h-[34px] sm:min-h-[38px] flex items-center gap-1 px-2.5 py-1 rounded-xl font-mono text-xs font-bold tabular-nums border active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      canAffordAnyArmory
                        ? 'bg-amber-950/65 text-amber-200 border-amber-400/80'
                        : 'bg-slate-800/90 text-amber-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>{formatNumber(meta.medals, lang)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModifiersOpen(true)}
                    aria-label={`${tr.setup.modifiersBtn} · ${tr.modes[selectedMode].shortLabel}`}
                    title={`${tr.setup.modifiersBtn} — ${tr.modes[selectedMode].label}`}
                    className={`min-h-[34px] sm:min-h-[38px] flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold border active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400 ${
                      hasActiveModifiers
                        ? 'bg-slate-800 text-amber-300 border-amber-400/80'
                        : 'bg-slate-800/90 text-slate-200 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">{tr.setup.modifiersBtn}</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-sky-400/15 border border-sky-400/40 text-sky-300 font-mono text-[10px] font-bold leading-none">
                      {formatNumber(tr.modes[selectedMode].shortLabel, lang)}
                    </span>
                    {activeThreatBonusPct > 0 && (
                      <span dir="ltr" className="font-mono text-[10px] font-bold text-amber-300">
                        +{formatNumber(activeThreatBonusPct, lang)}%
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    aria-label={tr.hub.settings}
                    title={tr.hub.settings}
                    className="flex items-center justify-center w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Scrollable Body (Hero Strip + Detail Card + Zone/Mode Pills) */}
              <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-1.5 sm:gap-2">
                {/* Compact 9-Hero Icon Tiles */}
                <div
                  className="grid grid-cols-5 min-[520px]:grid-cols-9 gap-1.5"
                  role="radiogroup"
                  aria-label={tr.setup.selectOperative}
                >
                  {CHARACTER_LIST.map((char) => {
                    const unlocked = isCharacterUnlocked(
                      char.id,
                      meta.totalMedalsEarned,
                      unlocks.claimed
                    );
                    const isActive = unlocked && selectedCharacter === char.id && !previewedHeroId;
                    const isPreviewed = previewedHeroId === char.id;
                    const charLoc = tr.characters[char.id];

                    return (
                      <button
                        key={char.id}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        aria-label={charLoc.name}
                        title={charLoc.name}
                        onClick={() => handleSelectCharacter(char.id)}
                        className={`relative flex items-center justify-center min-h-[42px] sm:min-h-[48px] rounded-xl p-1 border-2 transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          isActive
                            ? 'bg-slate-800 border-sky-400 shadow-[0_0_0_1px_rgba(56,189,248,0.45)]'
                            : isPreviewed
                              ? 'bg-slate-900 border-amber-400/80'
                              : unlocked
                                ? 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                                : 'bg-slate-950/85 border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div className={!unlocked ? 'grayscale opacity-45' : ''}>
                          <CharacterIcon id={char.id} className="w-7 h-7 sm:w-8 sm:h-8" />
                        </div>
                        {!unlocked && (
                          <span className="absolute top-0.5 end-0.5 flex items-center justify-center w-3.5 h-3.5 rounded bg-slate-900/95 border border-slate-700 text-amber-400">
                            <Lock className="w-2 h-2" aria-hidden="true" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Hero Summary Card (Name, Starting Weapon, Inline 0/3 Badges, Compact Summary) */}
                {(() => {
                  const heroLoc = tr.characters[displayedHeroId];
                  const milestone = CHARACTER_MEDAL_MILESTONES[displayedHeroId];
                  const milestoneLoc = displayedHeroCfg.unlockMilestoneId
                    ? tr.milestones[displayedHeroCfg.unlockMilestoneId]
                    : null;
                  const milestoneReady = Boolean(
                    displayedHeroCfg.unlockMilestoneId &&
                      unlocks.unlocked[displayedHeroCfg.unlockMilestoneId]
                  );

                  const activeSoldierTheme = getSoldierThemeConfig(shopState.equippedTheme);
                  const activeSoldierThemeLoc = tr.shop.themes[activeSoldierTheme.id];

                  return (
                    <div
                      className={`rounded-xl bg-gradient-to-r ${activeSoldierTheme.cardGradientClass} border ${activeSoldierTheme.cardBorderClass} px-2.5 py-1.5 sm:px-3 sm:py-2 flex items-center justify-between gap-2.5`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={!displayedHeroUnlocked ? 'grayscale opacity-60 shrink-0' : 'shrink-0'}
                          style={
                            displayedHeroUnlocked && activeSoldierTheme.iconFilter !== 'none'
                              ? { filter: activeSoldierTheme.iconFilter }
                              : undefined
                          }
                        >
                          <CharacterIcon id={displayedHeroId} className="w-10 h-10 sm:w-11 sm:h-11" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <h2
                              className="text-sm sm:text-[15px] font-bold text-slate-50 truncate leading-tight"
                              style={{ fontFamily: 'var(--font-display)' }}
                            >
                              {heroLoc.name}
                            </h2>
                            <span
                              className="text-[11px] sm:text-xs font-semibold whitespace-nowrap leading-tight"
                              style={{ color: displayedHeroCfg.accentColor }}
                            >
                              {heroLoc.weaponName}
                            </span>
                            {displayedHeroUnlocked && !activeSoldierTheme.isDefault && (
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-bold leading-none whitespace-nowrap ${activeSoldierTheme.badgeClass}`}
                              >
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: activeSoldierTheme.swatchHex }}
                                  aria-hidden="true"
                                />
                                <span>{activeSoldierThemeLoc.name}</span>
                              </span>
                            )}
                            {displayedHeroUnlocked && (
                              <CharacterThreatBadges
                                earned={characterThreats[displayedHeroId]}
                                characterName={heroLoc.name}
                                language={lang}
                                inline
                              />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300 leading-tight">
                            {settings.compactDescriptions
                              ? (heroLoc.shortStatSummary ?? heroLoc.statSummary)
                              : heroLoc.statSummary}
                          </p>
                        </div>
                      </div>

                      {!displayedHeroUnlocked && (
                        <button
                          type="button"
                          onClick={() => handleOpenExtras(milestoneLoc ? 'unlocks' : 'armory')}
                          className={`min-h-[34px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border shrink-0 whitespace-nowrap ${
                            milestoneReady
                              ? 'bg-amber-400 text-slate-950 border-slate-950'
                              : 'bg-slate-900 text-amber-300 border-amber-500/50 hover:bg-slate-800'
                          }`}
                        >
                          <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>
                            {milestoneLoc
                              ? milestoneReady
                                ? tr.unlocks.claimBtn
                                : milestoneLoc.title
                              : `${meta.totalMedalsEarned}/${milestone}`}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })()}

                {/* Compact Single-Row Zone/Theme + Run Duration Pill Selector right above Play */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  <div
                    className="inline-flex items-center gap-1 shrink-0"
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
                          className={`min-h-[30px] sm:min-h-[32px] flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] sm:text-[11px] font-semibold border transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                            !unlocked
                              ? 'bg-slate-950/60 border-slate-800/70 text-slate-500 cursor-not-allowed'
                              : active
                                ? 'bg-slate-100 text-slate-950 border-slate-100 font-bold shadow-sm'
                                : 'bg-slate-950/75 text-slate-300 border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          {unlocked ? (
                            <span
                              className="w-2 h-2 rounded-full border border-slate-950/40 shrink-0"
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
              </div>

              {/* Single-Line Footer Action Bar: Credits + Version + Prominent Play Button */}
              <div className="shrink-0 flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                <div className="flex items-center gap-1.5 min-w-0 text-[10px] sm:text-[11px] text-slate-400/80 whitespace-nowrap overflow-hidden">
                  <span className="truncate">{tr.common.createdByLine}</span>
                  <span className="text-slate-600 shrink-0" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    dir="ltr"
                    onClick={handleVersionTap}
                    aria-label="Game version"
                    className="shrink-0 font-mono text-[10px] text-slate-400/80 hover:text-slate-200 transition-colors"
                  >
                    {tr.common.versionPrefix}
                    {formatNumber('1.0.0', lang)}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleStart}
                  className="shrink-0 min-h-[40px] sm:min-h-[44px] sm:min-w-[200px] inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm sm:text-base tracking-wide border-2 border-slate-950 shadow-[0_3px_0_#090D16] active:translate-y-0.5 active:shadow-none transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  <span>{tr.setup.playBtn}</span>
                </button>
              </div>
            </section>
          </div>
        )}

      {/* Collapsible Modifiers Dialog (Doctrines & Threat Modifiers preserved without cluttering Setup) */}
      {hud.gameState === 'TITLE' && modifiersOpen && !isPortrait && (
        <div
          className="setup-modal-safe absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modifiers-heading"
        >
          <section className="setup-modal-panel w-full max-w-3xl overflow-hidden rounded-2xl bg-slate-900 border-2 border-slate-700 p-2.5 sm:p-3.5 shadow-2xl flex flex-col gap-2">
            <div className="shrink-0 flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <h2
                  id="modifiers-heading"
                  className="text-base sm:text-lg font-bold text-slate-50"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {tr.setup.modifiersBtn}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setModifiersOpen(false)}
                aria-label={tr.common.close}
                className="min-h-[34px] sm:min-h-[38px] flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-600 active:scale-95 transition-transform duration-150 whitespace-nowrap"
              >
                <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tr.common.close}</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2">
              {/* Match Duration Selector (5 Min / 15 Min Full Operation default / Endless) */}
              <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className="text-xs font-bold text-slate-200"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tr.setup.selectMode}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-sky-300 whitespace-nowrap">
                    {formatNumber(tr.modes[selectedMode].label, lang)}
                  </span>
                </div>

                <div
                  className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 sm:gap-2"
                  role="radiogroup"
                  aria-label={tr.setup.selectMode}
                >
                  {GAME_MODE_LIST.map((mode) => {
                    const active = selectedMode === mode.id;
                    const modeLoc = tr.modes[mode.id];
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          soundEngine.unlock();
                          handleSelectMode(mode.id);
                        }}
                        className={`flex flex-col items-start text-start rounded-lg p-2 border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          active
                            ? 'bg-sky-400/15 border-sky-400 shadow-sm'
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="w-full flex items-center justify-between gap-1.5">
                          <span
                            className={`text-xs font-bold leading-tight ${
                              active ? 'text-sky-300' : 'text-slate-100'
                            }`}
                          >
                            {formatNumber(modeLoc.label, lang)}
                          </span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <span className="mt-0.5 text-[10px] text-slate-400 leading-tight">
                          {formatNumber(
                            settings.compactDescriptions
                              ? (modeLoc.shortDescription ?? modeLoc.description)
                              : modeLoc.description,
                            lang
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tactical Doctrine Selector */}
              <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className="text-xs font-bold text-slate-200"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {tr.setup.selectDoctrine}
                </span>
                <span
                  className="font-mono text-[11px] font-bold truncate"
                  style={{ color: TACTICAL_DOCTRINE_MAP[selectedDoctrine].accentColor }}
                >
                  {tr.doctrines[selectedDoctrine].name}
                </span>
              </div>

              <div
                className="grid grid-cols-2 sm:grid-cols-4 gap-2"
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
                      className={`flex items-start gap-2 text-start rounded-lg p-2 border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                        active
                          ? 'bg-slate-800/95 border-sky-400/90 shadow-sm'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="mt-1 w-2.5 h-2.5 rounded-sm border border-slate-950 shrink-0"
                        style={{ backgroundColor: doc.accentColor }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate leading-tight">
                          {docLoc.shortLabel}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-400 leading-tight">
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

            {/* Optional Threat Modifiers */}
            <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="text-xs font-bold text-slate-200"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tr.setup.selectThreats}
                  </span>
                  <EliteThreatBadges language={lang} />
                </div>
                <span
                  className={`font-mono text-[11px] font-bold tabular-nums whitespace-nowrap ${
                    activeThreatBonusPct > 0 ? 'text-amber-300' : 'text-slate-500'
                  }`}
                >
                  {formatLoc(tr.setup.threatTotalBonus, activeThreatBonusPct)}
                </span>
              </div>

              <div
                className="grid grid-cols-1 sm:grid-cols-3 gap-2"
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
                      className={`flex items-center justify-between gap-2 text-start rounded-lg p-2 border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                        active
                          ? 'bg-slate-800/95 border-amber-400/85 shadow-sm'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`flex items-center justify-center w-6 h-6 rounded border shrink-0 transition-colors ${
                            active
                              ? 'border-slate-950 text-slate-950'
                              : 'bg-slate-950 border-slate-700 text-slate-400'
                          }`}
                          style={active ? { backgroundColor: mod.accentColor } : undefined}
                        >
                          <ThreatIcon id={mod.id} className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-100 truncate leading-tight">
                            {modLoc.name}
                          </div>
                          <div className="text-[10px] text-slate-400 leading-tight truncate">
                            {settings.compactDescriptions
                              ? (modLoc.shortEffectSummary ?? modLoc.effectSummary)
                              : modLoc.effectSummary}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <span
                          dir="ltr"
                          className="font-mono text-[10px] font-bold tabular-nums whitespace-nowrap"
                          style={{ color: active ? mod.accentColor : '#94A3B8' }}
                        >
                          +{mod.medalBonusPct}%
                        </span>
                        {active && (
                          <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            </div>
          </section>
        </div>
      )}

      {/* Unified Tabbed Extras Modal (Armory/Medals, Unlocks, Battle Records, Arsenal Codex) */}
      {hud.gameState === 'TITLE' && extrasOpen && !isPortrait && (
        <ExtrasModal
          activeTab={extrasTab}
          onChangeTab={setExtrasTab}
          meta={meta}
          unlocks={unlocks}
          records={records}
          endlessBestSec={endlessBestSec}
          bossRecords={bossRecords}
          language={lang}
          compactDescriptions={settings.compactDescriptions}
          onBuyArmoryUpgrade={handleBuyArmoryUpgrade}
          onClaimMilestone={handleClaimMilestone}
          onClose={() => setExtrasOpen(false)}
        />
      )}

      {/* Dedicated Settings Modal (accessible from Title, Setup, or Pause) */}
      {(hud.gameState === 'TITLE' || hud.gameState === 'PAUSED') &&
        settingsOpen &&
        !isPortrait && (
          <SettingsModal
            settings={settings}
            inActiveRun={hud.gameState === 'PAUSED'}
            energy={energyState.energy}
            maxEnergy={MAX_DAILY_ENERGY}
            unlimitedEnergy={shopState.unlimitedEnergy}
            onRefillEnergyTest={handleRefillEnergyTest}
            onResetTestPurchases={handleResetTestPurchases}
            onUpdateSettings={handleUpdateSettings}
            onResetSaveData={handleResetSaveData}
            onClose={() => setSettingsOpen(false)}
          />
        )}

      {/* Offline Toy Shop Modal (Cosmetic Plastic Soldier Themes + Unlimited Play) */}
      {shopOpen && !isPortrait && (
        <ToyShopModal
          shopState={shopState}
          selectedCharacter={selectedCharacter}
          language={lang}
          onEquipTheme={handleEquipSoldierTheme}
          onRequestPurchase={handleRequestPurchase}
          onClose={() => setShopOpen(false)}
        />
      )}

      {/* Out-of-Energy / Daily Energy Modal */}
      {energyModalOpen && !isPortrait && (
        <OutOfEnergyModal
          energy={energyState.energy}
          maxEnergy={MAX_DAILY_ENERGY}
          msUntilReset={energyMsUntilReset}
          mockPurchasesCount={energyState.mockPurchasesCount}
          unlimitedEnergy={shopState.unlimitedEnergy}
          language={lang}
          onRequestRefillPurchase={() => handleRequestPurchase({ kind: 'energy_refill' })}
          onClose={() => setEnergyModalOpen(false)}
        />
      )}

      {/* Kid-Friendly Parent Gate (required before any mock purchase confirmation) */}
      {gateTarget && !isPortrait && (
        <ParentGateModal
          language={lang}
          onPass={handleParentGatePass}
          onCancel={() => setGateTarget(null)}
        />
      )}

      {/* Mock Purchase Confirmation Card (shown only after passing Parent Gate) */}
      {confirmedPurchase && !isPortrait && (
        <MockPurchaseConfirmModal
          action={confirmedPurchase}
          selectedCharacter={selectedCharacter}
          language={lang}
          onSimulatePurchase={handleCompleteMockPurchase}
          onClose={() => setConfirmedPurchase(null)}
        />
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
            className={`w-full max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 ${
              isFallbackLevelUp ? 'border-amber-400/75 max-w-xl' : 'border-slate-700'
            } p-2.5 sm:p-3.5 shadow-2xl ${
              !isFallbackLevelUp && hud.upgradeChoices.length >= 4 ? 'max-w-4xl' : !isFallbackLevelUp ? 'max-w-3xl' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="min-w-0">
                <h2
                  id="level-up-heading"
                  className={`text-base sm:text-lg font-bold leading-tight ${
                    isFallbackLevelUp ? 'text-amber-300' : 'text-slate-50'
                  }`}
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {isFallbackLevelUp ? tr.levelUp.fallbackTitle : tr.levelUp.title} ·{' '}
                  {tr.common.lv} {formatNumber(hud.level, lang)}
                  <span className="ms-2 inline-block align-middle font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/80 text-slate-200 tabular-nums">
                    {activeWeapons.length}/{MAX_ACTIVE_WEAPONS} · {activePassives.length}/{MAX_ACTIVE_PASSIVES}
                  </span>
                </h2>
                {isFallbackLevelUp ? (
                  <p className="text-[11px] font-medium text-slate-300">
                    {tr.levelUp.fallbackSubtitle}
                  </p>
                ) : banishNotice ? (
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

              {!isFallbackLevelUp && (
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
              )}
            </div>

            <div
              className={`grid gap-2 ${
                isFallbackLevelUp
                  ? 'grid-cols-2'
                  : hud.upgradeChoices.length >= 4
                    ? 'grid-cols-2 min-[520px]:grid-cols-4'
                    : 'grid-cols-3'
              }`}
            >
              {hud.upgradeChoices.map((opt, idx) => {
                const isEvo = Boolean(opt.isEvolution);
                const isFallbackCard = Boolean(opt.isFallback || opt.lockedAction);
                const hint = opt.evolutionHint;
                const isEvoReady = Boolean(isEvo || hint?.prerequisitesMet);
                const isBanishable =
                  !isFallbackCard && (opt.category === 'Weapon' || opt.category === 'Passive');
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

            {isFallbackLevelUp && (
              <div className="mt-2.5 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={fallbackSetDefault}
                    onChange={(e) => setFallbackSetDefault(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-600 bg-slate-950 accent-amber-400 cursor-pointer"
                  />
                  <span>{tr.levelUp.setAsDefaultRun}</span>
                </label>
                <span className="text-[10px] font-medium text-slate-400">
                  {tr.levelUp.fallbackLockedNote}
                </span>
              </div>
            )}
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
                      hud.modeId === 'endless' ? hud.timeSurvivedSec : hud.timeRemainingSec,
                      lang
                    )}
                  </span>{' '}
                  · {tr.modes[hud.modeId].shortLabel} · {tr.common.lv}{' '}
                  {formatNumber(hud.level, lang)}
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

            {hud.fallbackAutoPick !== null && (
              <div className="mt-2 rounded-lg bg-slate-950/75 border border-amber-400/35 p-1.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1 px-0.5">
                  <span className="font-semibold text-amber-200">
                    {tr.pause.fallbackDefaultLabel}
                  </span>
                </div>
                <div
                  className="grid grid-cols-3 gap-1"
                  role="radiogroup"
                  aria-label={tr.pause.fallbackDefaultLabel}
                >
                  {(
                    [
                      { value: null, label: tr.pause.fallbackPromptEach },
                      { value: 'bonus_medals', label: tr.pause.fallbackMedals },
                      { value: 'supply_drop', label: tr.pause.fallbackHealth },
                    ] as const
                  ).map((item) => {
                    const active = hud.fallbackAutoPick === item.value;
                    return (
                      <button
                        key={item.value ?? 'ask'}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleSetFallbackAutoPick(item.value)}
                        className={`min-h-[30px] px-1.5 py-1 rounded-md text-[10px] font-bold transition-colors duration-150 whitespace-nowrap ${
                          active
                            ? item.value === 'bonus_medals'
                              ? 'bg-amber-400 text-slate-950 shadow-sm'
                              : item.value === 'supply_drop'
                                ? 'bg-emerald-400 text-slate-950 shadow-sm'
                                : 'bg-sky-400 text-slate-950 shadow-sm'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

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
                  {formatClock(hud.timeSurvivedSec, lang)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{tr.common.lv}</div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-sky-400">
                  {formatNumber(hud.level, lang)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{tr.endScreen.enemiesDefeated}</div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-amber-400">
                  {formatNumber(hud.kills, lang)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">
                  {isRtl ? 'گوهر تجربه' : 'XP Gems'}
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-emerald-400">
                  {formatNumber(hud.gemsCollected, lang)}
                </div>
              </div>
            </div>

            {hud.lastRunMedals && (() => {
              const r = hud.lastRunMedals;
              const pickupBonus = r.bonusMedals ?? 0;
              const baseAcquired =
                r.baseAcquiredMedals ?? r.combatMedals + r.survivalMedals + pickupBonus;
              const modeClearBonus = r.modeCompletionBonus ?? r.victoryBonus;
              const hasMultipliers =
                r.modeMultiplier > 1 ||
                r.medalGainMultiplier > 1 ||
                r.threatBonusPct > 0 ||
                (r.doctrineBonusPct ?? 0) > 0;

              return (
                <div className="mt-2.5 rounded-lg bg-slate-950/80 border border-amber-500/40 px-3 py-2">
                  <div className="space-y-1 text-[10px] sm:text-[11px] font-mono tabular-nums">
                    <div className="flex items-center justify-between gap-3 text-slate-300">
                      <span>
                        {tr.endScreen.baseAcquired}
                        {pickupBonus > 0 ? (
                          <span className="ms-1 text-slate-400">
                            ({tr.endScreen.pickupsIncluded} +{formatNumber(pickupBonus, lang)})
                          </span>
                        ) : null}
                      </span>
                      <span className="text-slate-100 font-semibold">
                        +{formatNumber(baseAcquired, lang)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 text-slate-300">
                      <span>
                        {hud.modeId === 'endless'
                          ? tr.endScreen.noClearBonusEndless
                          : tr.endScreen.modeClearBonus}
                      </span>
                      <span
                        className={
                          modeClearBonus > 0
                            ? 'text-emerald-300 font-semibold'
                            : 'text-slate-500'
                        }
                      >
                        {modeClearBonus > 0
                          ? `+${formatNumber(modeClearBonus, lang)}`
                          : formatNumber(0, lang)}
                      </span>
                    </div>

                    {hasMultipliers && (
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] text-slate-400 pt-0.5">
                        <span>{tr.endScreen.multipliersLabel}</span>
                        <span className="text-sky-300">
                          {[
                            r.modeMultiplier > 1
                              ? `×${formatNumber(r.modeMultiplier.toFixed(1), lang)}`
                              : null,
                            r.medalGainMultiplier > 1
                              ? `${tr.endScreen.armoryBonus} ×${formatNumber(r.medalGainMultiplier.toFixed(1), lang)}`
                              : null,
                            r.threatBonusPct > 0
                              ? `${tr.endScreen.threatBonus} +${formatNumber(r.threatBonusPct, lang)}${pctSign}`
                              : null,
                            (r.doctrineBonusPct ?? 0) > 0
                              ? `${tr.setup.selectDoctrine} +${formatNumber(r.doctrineBonusPct ?? 0, lang)}${pctSign}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                    )}

                    <div className="mt-1 pt-1.5 border-t border-amber-500/25 flex items-center justify-between gap-3 text-sm sm:text-base font-bold text-amber-400">
                      <span className="flex items-center gap-1.5">
                        <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{tr.endScreen.totalBanked}</span>
                      </span>
                      <span>
                        +{formatNumber(r.totalEarned, lang)} {tr.common.medals}
                      </span>
                    </div>
                  </div>

                  <div className="mt-1 text-center text-[10px] sm:text-[11px] font-mono tabular-nums text-slate-300">
                    {tr.armory.availableMedals}:{' '}
                    <strong className="text-amber-300">
                      {formatNumber(meta.medals, lang)} {tr.common.medalsShort}
                    </strong>
                    {hud.modeId === 'endless' && endlessBestSec > 0 ? (
                      <span className="ms-2 text-sky-300">
                        · {tr.records.endlessBest}: {formatClock(endlessBestSec, lang)}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })()}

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
            <footer className="mt-3 pt-2 border-t border-slate-800/70 text-center text-[10px] text-slate-400/70">
              {tr.common.createdByLine}
            </footer>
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
      {!isPortrait &&
        !(
          hud.gameState === 'TITLE' &&
          titleStage === 'setup' &&
          !extrasOpen &&
          !settingsOpen &&
          !modifiersOpen
        ) && (
          <button
            type="button"
            dir="ltr"
            onClick={handleVersionTap}
            aria-label="Game version"
            className="safe-bottom-left fixed z-40 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-400/60 hover:text-slate-200/90 transition-colors"
          >
            {tr.common.versionPrefix}
            {formatNumber('1.0.0', lang)}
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
          debugDesertColliders={debugDesertColliders}
          onToggleDesertColliders={handleToggleDesertColliders}
          debugArcticColliders={debugArcticColliders}
          onToggleArcticColliders={handleToggleArcticColliders}
          debugJungleColliders={debugJungleColliders}
          onToggleJungleColliders={handleToggleJungleColliders}
          debugNavalColliders={debugNavalColliders}
          onToggleNavalColliders={handleToggleNavalColliders}
          debugUrbanColliders={debugUrbanColliders}
          onToggleUrbanColliders={handleToggleUrbanColliders}
          debugVolcanicColliders={debugVolcanicColliders}
          onToggleVolcanicColliders={handleToggleVolcanicColliders}
          devTelemetryEnabled={devTelemetryEnabled}
          onToggleDevTelemetry={() => setDevTelemetryEnabled((prev) => !prev)}
          onLevelUp={handleDevLevelUp}
          onSpawnBoss={handleDevSpawnBoss}
          onHealFull={handleDevHealFull}
          onAddMedals={handleDevAddMedals}
          onClose={() => setDevPanelOpen(false)}
        />
      )}

      {/* Optional Dev-Only Viewport & FPS Telemetry Readout (off by default) */}
      {devTelemetryEnabled && !isPortrait && (
        <div
          dir="ltr"
          className="pointer-events-none fixed bottom-2 right-3 z-50 rounded-md bg-slate-950/85 border border-lime-400/60 px-2 py-1 font-mono text-[10px] leading-tight text-lime-200 tabular-nums shadow-lg"
        >
          {devTelemetry.w}×{devTelemetry.h} · vv:{devTelemetry.vvScale} · dpr:{devTelemetry.dpr} · fps:{devTelemetry.fps}
        </div>
      )}
    </main>
  );
}
