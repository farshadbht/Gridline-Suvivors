import type { BossId } from '../config/bosses';
import type { CharacterId } from '../config/characters';
import type { MilestoneId } from '../config/milestones';
import type { GameModeId } from '../config/modes';
import type { ThemeId } from '../config/themes';
import type { EliteArchetypeId, ThreatModifierId } from '../config/threats';
import type { UpgradeId } from '../config/weapons';
import type {
  CameraZoomLevel,
  MapEventType,
  TacticalDoctrineId,
  UpgradeOption,
} from '../game/types';

export type LanguageCode = 'fa' | 'en';
export const DEFAULT_LANGUAGE: LanguageCode = 'fa';

export interface CharacterLocaleEntry {
  name: string;
  weaponName: string;
  statSummary: string;
  shortStatSummary?: string;
  ultimateName?: string;
  ultimateDesc?: string;
}

export interface ThemeLocaleEntry {
  name: string;
  subtitle: string;
}

export interface ModeLocaleEntry {
  label: string;
  shortLabel: string;
  description: string;
  shortDescription?: string;
}

export interface DoctrineLocaleEntry {
  name: string;
  shortLabel: string;
  effectSummary: string;
  shortEffectSummary?: string;
}

export interface ThreatLocaleEntry {
  name: string;
  shortLabel: string;
  effectSummary: string;
  shortEffectSummary?: string;
}

export interface EliteLocaleEntry {
  name: string;
  shortLabel: string;
  roleSummary: string;
  shortRoleSummary?: string;
}

export interface BossLocaleEntry {
  name: string;
  subtitle: string;
  telegraphNote: string;
}

export interface UpgradeLocaleEntry {
  title: string;
  categoryLabel: string;
  newEffect: string;
  rankEffect: string;
  shortNewEffect?: string;
  shortRankEffect?: string;
}

export interface MilestoneLocaleEntry {
  title: string;
  description: string;
  shortDescription?: string;
  rewardLabel: string;
}

export interface ArmoryLocaleEntry {
  title: string;
  perRankLabel: string;
  shortPerRankLabel?: string;
}

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    common: {
      gameTitleTop: string;
      gameTitleBottom: string;
      gameTitleFull: string;
      close: string;
      back: string;
      medals: string;
      medalsShort: string;
      rank: string;
      max: string;
      lv: string;
      defeated: string;
      active: string;
      inactive: string;
      locked: string;
      ready: string;
      secondsShort: string;
      metersShort: string;
      multiplierSuffix: string;
      creatorsLabel: string;
      creatorNames: string;
      createdByLine: string;
      versionPrefix: string;
      on: string;
      off: string;
    };
    attract: {
      badge: string;
      subtitle: string;
      pressAnything: string;
      controlsHint: string;
    };
    hub: {
      commandHub: string;
      tacticalArena: string;
      headline: string;
      newGame: string;
      newGameSub: string;
      armory: string;
      armorySub: string;
      armoryTagReady: string;
      armoryTagRank: string;
      armoryTagNone: string;
      records: string;
      recordsSub: string;
      recordsTagEmpty: string;
      recordsTagSaved: string;
      unlocks: string;
      unlocksSub: string;
      unlocksTagClaim: string;
      codex: string;
      codexSub: string;
      settings: string;
      settingsSub: string;
      installTitle: string;
      startBtn: string;
      quickStartBtn: string;
      extrasBtn: string;
    };
    setup: {
      missionSetup: string;
      deployBtn: string;
      playBtn: string;
      modifiersBtn: string;
      selectOperative: string;
      selectZone: string;
      selectMode: string;
      selectDoctrine: string;
      selectThreats: string;
      bonusMedals: string;
      unlocksAtMedals: string;
      unlocksViaMilestone: string;
      clearsSummary: string;
      specialUltTag: string;
      threatTotalBonus: string;
      doctrineNote: string;
    };
    settings: {
      title: string;
      subtitle: string;
      languageTitle: string;
      languageDesc: string;
      languageFa: string;
      languageEn: string;
      compactDescriptionsTitle: string;
      compactDescriptionsDesc: string;
      compactDescriptionsShort: string;
      masterVolume: string;
      sfxVolume: string;
      musicVolume: string;
      muteAudio: string;
      haptics: string;
      hapticsDesc: string;
      cameraZoom: string;
      cameraZoomDesc: string;
      performanceGovernor: string;
      performanceDesc: string;
      perfAuto: string;
      perfQuality: string;
      perfSaver: string;
      saveManagement: string;
      resetProgress: string;
      resetConfirmTitle: string;
      resetConfirmDesc: string;
      confirmReset: string;
      cancel: string;
      creditsHeading: string;
      creditsSub: string;
    };
    zoomLabels: Record<CameraZoomLevel, string>;
    armory: {
      title: string;
      subtitle: string;
      availableMedals: string;
      upgradeBtn: string;
      maxedBtn: string;
      insufficientBtn: string;
      footerNote: string;
    };
    armoryItems: Record<
      'maxHp' | 'damage' | 'moveSpeed' | 'medalGain' | 'rerollTokens' | 'banishTokens' | 'emergencySupply',
      ArmoryLocaleEntry
    >;
    records: {
      title: string;
      subtitle: string;
      emptyTitle: string;
      emptyDesc: string;
      endlessBest: string;
      victory: string;
      defeat: string;
      evolvedTag: string;
      clearHistory: string;
      confirmClear: string;
      bossBountiesTitle: string;
    };
    unlocks: {
      title: string;
      subtitle: string;
      completedCount: string;
      claimBtn: string;
      claimedBadge: string;
      inProgressBadge: string;
      rewardPrefix: string;
    };
    codex: {
      title: string;
      subtitle: string;
      tabWeapons: string;
      tabPassives: string;
      tabEvolutions: string;
      tabThreats: string;
      pairsWith: string;
      evolvesInto: string;
      maxRankReq: string;
      activeThreatMod: string;
      fieldElite: string;
      fieldBoss: string;
      aerialTag: string;
      groundTag: string;
      bossesHeading: string;
      medalBonus: string;
    };
    banner: {
      unlockedTitle: string;
      claimInUnlocks: string;
    };
    pwa: {
      installBtn: string;
      installGuideTitle: string;
      iosStep1: string;
      iosStep2: string;
      androidStep1: string;
      androidStep2: string;
      gotIt: string;
    };
    dev: {
      title: string;
      close: string;
      medalsLabel: string;
      addMedals: string;
      unlockAllBtn: string;
      resetProgressBtn: string;
      godMode: string;
      forceBoss: string;
      grantLevel: string;
      grantEvolution: string;
      statusReady: string;
    };
    hud: {
      hp: string;
      waveDefeated: string;
      endlessTag: string;
      speedToggleTitle: string;
      zoomToggleTitle: string;
      fullscreenTitle: string;
      muteTitle: string;
      pauseTitle: string;
      loadoutBtn: string;
      ultimateReady: string;
      ultimateCharging: string;
      overclockActive: string;
      buildDrawerTitle: string;
      weaponsSection: string;
      passivesSection: string;
      noWeapons: string;
      noPassives: string;
      evolvedBadge: string;
      surgeWarning: string;
    };
    levelUp: {
      title: string;
      subtitle: string;
      newBadge: string;
      evoBadge: string;
      supplyBadge: string;
      rerollBtn: string;
      banishBtn: string;
      banishSelectPrompt: string;
      banishCancel: string;
      banishedToast: string;
      evoRequires: string;
      evoReadyHint: string;
      fallbackTitle: string;
      fallbackSubtitle: string;
      setAsDefaultRun: string;
      fallbackLockedNote: string;
    };
    pause: {
      title: string;
      subtitle: string;
      resume: string;
      settings: string;
      abort: string;
      fallbackDefaultLabel: string;
      fallbackPromptEach: string;
      fallbackMedals: string;
      fallbackHealth: string;
    };
    endScreen: {
      victoryTitle: string;
      defeatTitle: string;
      victorySub: string;
      defeatSub: string;
      timeSurvived: string;
      enemiesDefeated: string;
      topGear: string;
      medalsEarned: string;
      baseMedals: string;
      armoryBonus: string;
      threatBonus: string;
      crateBonus: string;
      victoryMultiplier: string;
      baseAcquired: string;
      modeClearBonus: string;
      noClearBonusEndless: string;
      totalBanked: string;
      pickupsIncluded: string;
      multipliersLabel: string;
      playAgain: string;
      returnHub: string;
      shareResult: string;
      copiedToast: string;
      sharedToast: string;
    };
    portrait: {
      title: string;
      desc: string;
      fullscreenHint: string;
    };
    energy: {
      title: string;
      nextRechargeIn: string;
      squadNeedsRest: string;
      squadNeedsRestDesc: string;
      refillBtn: string;
      storePreviewTitle: string;
      storePreviewSubtitle: string;
      packTitle: string;
      pricePreview: string;
      simulatePurchaseBtn: string;
      purchaseSuccess: string;
      fullLabel: string;
      dailyCostNote: string;
      mockDisclaimer: string;
      testRefillTitle: string;
      testRefillDesc: string;
      testRefillBtn: string;
      testRefillDone: string;
      backToTimer: string;
      unlimitedLabel: string;
    };
    shop: {
      title: string;
      visualOnlyBadge: string;
      unlimitedTitle: string;
      unlimitedDesc: string;
      unlimitedActiveNote: string;
      colorsSection: string;
      owned: string;
      equip: string;
      equipped: string;
      confirmTitle: string;
      confirmSubtitle: string;
      purchaseSuccess: string;
      resetTestBtn: string;
      resetTestDone: string;
      themes: Record<
        'classic_green' | 'desert_tan' | 'retro_blue' | 'golden_collector',
        { name: string; desc: string }
      >;
    };
    parentGate: {
      title: string;
      subtitle: string;
      prompt: string;
      verifyBtn: string;
      clearBtn: string;
      wrongAnswer: string;
    };
    events: Record<
      MapEventType,
      {
        label: string;
        capturing: string;
        relay: string;
        armor: string;
        blastZone: string;
      }
    >;
    canvas: {
      sandGustInbound: string;
      sandGustActive: string;
      deckRollInbound: string;
      deckRollActive: string;
      metersSuffix: string;
    };
    characters: Record<CharacterId, CharacterLocaleEntry>;
    themes: Record<ThemeId, ThemeLocaleEntry>;
    modes: Record<GameModeId, ModeLocaleEntry>;
    doctrines: Record<TacticalDoctrineId, DoctrineLocaleEntry>;
    threats: Record<ThreatModifierId, ThreatLocaleEntry>;
    elites: Record<EliteArchetypeId, EliteLocaleEntry>;
    bosses: Record<BossId, BossLocaleEntry>;
    upgrades: Record<UpgradeId, UpgradeLocaleEntry>;
    milestones: Record<MilestoneId, MilestoneLocaleEntry>;
  }
> = {
  fa: {
    common: {
      gameTitleTop: 'Gridline:',
      gameTitleBottom: 'بازی اکشن بقا',
      gameTitleFull: 'Gridline: بازی اکشن بقا',
      close: 'بستن',
      back: 'بازگشت',
      medals: 'مدال تاکتیکی',
      medalsShort: 'مدال',
      rank: 'رتبه',
      max: 'کامل',
      lv: 'سطح',
      defeated: 'حذف‌شده',
      active: 'فعال',
      inactive: 'غیرفعال',
      locked: 'قفل',
      ready: 'آماده',
      secondsShort: 'ث',
      metersShort: 'م',
      multiplierSuffix: 'برابر',
      creatorsLabel: 'سازندگان',
      creatorNames: 'فرشاد بیگی و محمد اسکندری',
      createdByLine: 'ساخته شده توسط فرشاد بیگی و محمد اسکندری',
      versionPrefix: 'نسخه',
      on: 'روشن',
      off: 'خاموش',
    },
    attract: {
      badge: 'میدان نبرد سربازهای اسباب‌بازی',
      subtitle: 'بقا در امواج دشمن، ارتقای تسلیحات خودکار و تکامل تجهیزات',
      pressAnything: 'برای شروع لمس کنید یا کلیدی بزنید',
      controlsHint: 'جوی‌استیک لمسی شناور · شلیک کاملاً خودکار · اجرا در حالت افقی',
    },
    hub: {
      commandHub: 'مرکز فرماندهی',
      tacticalArena: 'بخش نبرد تاکتیکی',
      headline: 'نیروها را اعزام کنید، زرادخانه را ارتقا دهید و از هجوم موج‌ها جان سالم به در ببرید.',
      newGame: 'عملیات جدید',
      newGameSub: 'انتخاب سرباز، منطقه، حالت بازی و دکترین',
      armory: 'زرادخانه دائمی',
      armorySub: 'ارتقای پایدار با مدال‌های تاکتیکی',
      armoryTagReady: 'ارتقا آماده',
      armoryTagRank: 'رتبه',
      armoryTagNone: 'بدون ارتقا',
      records: 'سوابق نبرد',
      recordsSub: 'تاریخچه عملیات‌ها و رکورد بقا',
      recordsTagEmpty: 'خالی',
      recordsTagSaved: 'رکورد',
      unlocks: 'دستاوردها و آزادسازی',
      unlocksSub: 'ماموریت‌ها، پاداش مدال و آزادسازی نیروها',
      unlocksTagClaim: 'جایزه آماده',
      codex: 'دانشنامه تجهیزات',
      codexSub: 'سلاح‌ها، تکامل‌ها، تجهیزات جانبی و تهدیدها',
      settings: 'تنظیمات',
      settingsSub: 'زبان، صدا، لرزش، دوربین و عملکرد',
      installTitle: 'نصب نسخه آفلاین',
      startBtn: 'شروع',
      quickStartBtn: 'شروع سریع',
      extrasBtn: 'امکانات',
    },
    setup: {
      missionSetup: 'آماده‌سازی عملیات',
      deployBtn: 'شروع اعزام',
      playBtn: 'شروع عملیات',
      modifiersBtn: 'تغییرات نبرد',
      selectOperative: 'انتخاب سرباز اسباب‌بازی',
      selectZone: 'انتخاب منطقه نبرد',
      selectMode: 'حالت عملیات',
      selectDoctrine: 'دکترین تاکتیکی',
      selectThreats: 'عوامل تشدید تهدید',
      bonusMedals: 'مدال پاداش',
      unlocksAtMedals: 'آزادسازی با {n} مدال کل',
      unlocksViaMilestone: 'آزادسازی از طریق دستاورد',
      clearsSummary: 'نشان فتح تهدید',
      specialUltTag: 'قدرت ویژه',
      threatTotalBonus: 'پاداش کل تهدید: +{n}٪ مدال',
      doctrineNote: 'دکترین‌های تاکتیکی بدون نیاز به خرید، سبک شروع عملیات را تغییر می‌دهند.',
    },
    settings: {
      title: 'تنظیمات سیستم',
      subtitle: 'تنظیمات زبان، صوت، دوربین و عملکرد گرافیکی',
      languageTitle: 'زبان بازی (Language)',
      languageDesc: 'تغییر فوری زبان منوها و میدان نبرد (پیش‌فرض: فارسی)',
      languageFa: 'فارسی (پیش‌فرض)',
      languageEn: 'English',
      compactDescriptionsTitle: 'توضیحات خلاصه',
      compactDescriptionsDesc: 'کوتاه‌کردن توضیح سلاح‌ها، قابلیت‌ها، ارتقاها و کدکس',
      compactDescriptionsShort: 'توضیحات کوتاه',
      masterVolume: 'صدای اصلی',
      sfxVolume: 'صدای افکت‌ها',
      musicVolume: 'صدای موسیقی',
      muteAudio: 'قطع کامل صدا',
      haptics: 'بازخورد لمسی (ویبره)',
      hapticsDesc: 'لرزش سبک هنگام برخوردها، ارتقا و شلیک قدرت ویژه',
      cameraZoom: 'زاویه و زوم دوربین',
      cameraZoomDesc: 'تنظیم وسعت دید میدان نبرد روی صفحه',
      performanceGovernor: 'مدیریت خودکار ۶۰ فریم',
      performanceDesc: 'کاهش هوشمند ذرات در امواج سنگین برای حفظ روانی بازی روی موبایل',
      perfAuto: 'خودکار',
      perfQuality: 'کیفیت بالا',
      perfSaver: 'حفظ فریم',
      saveManagement: 'مدیریت ذخیره محلی',
      resetProgress: 'بازنشانی کامل پیشرفت',
      resetConfirmTitle: 'همه اطلاعات پاک شود؟',
      resetConfirmDesc: 'تمام مدال‌ها، ارتقاهای زرادخانه، سوابق نبرد و دستاوردها حذف می‌شوند. تنظیمات زبان حفظ می‌گردد.',
      confirmReset: 'تایید و پاک‌سازی',
      cancel: 'انصراف',
      creditsHeading: 'سازندگان',
      creditsSub: 'طراحی و توسعه مستقل بدون نیاز به اینترنت',
    },
    zoomLabels: {
      0.55: 'دور',
      0.65: 'متعادل',
      0.85: 'نزدیک',
    },
    armory: {
      title: 'زرادخانه دائمی',
      subtitle: 'تقویت همیشگی سربازها با مدال‌های تاکتیکی',
      availableMedals: 'مدال موجود',
      upgradeBtn: 'ارتقا',
      maxedBtn: 'حداکثر',
      insufficientBtn: 'مدال ناکافی',
      footerNote: 'تمامی ارتقاها از لحظه شروع هر عملیات اعمال می‌شوند و به صورت محلی ذخیره می‌گردند.',
    },
    armoryItems: {
      maxHp: {
        title: 'بدنه تقویت‌شده',
        perRankLabel: '+۵٪ حداکثر جان در هر رتبه',
        shortPerRankLabel: '+۵٪ جان',
      },
      damage: {
        title: 'کالیبراتور مهمات',
        perRankLabel: '+۵٪ قدرت آسیب در هر رتبه',
        shortPerRankLabel: '+۵٪ آسیب',
      },
      moveSpeed: {
        title: 'پیشران سروو',
        perRankLabel: '+۵٪ سرعت حرکت در هر رتبه',
        shortPerRankLabel: '+۵٪ سرعت',
      },
      medalGain: {
        title: 'ضریب غنیمت مدال',
        perRankLabel: '+۱۰٪ مدال بیشتر در هر رتبه',
        shortPerRankLabel: '+۱۰٪ مدال',
      },
      rerollTokens: {
        title: 'تعویض تاکتیکی',
        perRankLabel: '+۱ فرصت تعویض انتخاب‌ها در شروع',
        shortPerRankLabel: '+۱ تعویض',
      },
      banishTokens: {
        title: 'حذف از فهرست',
        perRankLabel: '+۱ فرصت حذف دائمی آیتم در شروع',
        shortPerRankLabel: '+۱ حذف',
      },
      emergencySupply: {
        title: 'محموله تدارکاتی اضطراری',
        perRankLabel: '+۱ تعویض و حذف پس از شکست هر غول',
        shortPerRankLabel: '+۱/غول',
      },
    },
    records: {
      title: 'سوابق نبرد',
      subtitle: 'برترین عملیات‌ها و رکوردهای ثبت‌شده',
      emptyTitle: 'هنوز عملیاتی ثبت نشده است',
      emptyDesc: 'پس از پایان اولین عملیات، آمار بقا و تجهیزات برتر شما در اینجا ثبت می‌شود.',
      endlessBest: 'رکورد حالت بی‌پایان',
      victory: 'پیروزی',
      defeat: 'شکست',
      evolvedTag: 'تکامل‌یافته',
      clearHistory: 'پاک‌سازی تاریخچه',
      confirmClear: 'تایید حذف سوابق',
      bossBountiesTitle: 'رکورد باس‌های شکست‌خورده',
    },
    unlocks: {
      title: 'دستاوردها و آزادسازی',
      subtitle: 'چالش‌ها را کامل کنید تا مدال، نقشه و سرباز جدید بگیرید',
      completedCount: 'تکمیل‌شده',
      claimBtn: 'دریافت پاداش',
      claimedBadge: 'دریافت شد',
      inProgressBadge: 'در حال انجام',
      rewardPrefix: 'پاداش:',
    },
    codex: {
      title: 'دانشنامه تجهیزات',
      subtitle: 'راهنمای کامل سلاح‌ها، تجهیزات جانبی، تکامل‌ها و تهدیدهای میدان',
      tabWeapons: 'سلاح‌ها',
      tabPassives: 'تجهیزات جانبی',
      tabEvolutions: 'تکامل‌ها',
      tabThreats: 'تهدیدها، نخبه‌ها و باس‌ها',
      pairsWith: 'ترکیب با:',
      evolvesInto: 'تکامل به:',
      maxRankReq: 'نیاز به سطح ۵ سلاح + داشتن تجهیزات جانبی جفت آن',
      activeThreatMod: 'عامل تشدید تهدید',
      fieldElite: 'دشمن ویژه میدان',
      fieldBoss: 'باس میدان',
      aerialTag: 'هوایی',
      groundTag: 'زمینی',
      bossesHeading: 'فهرست باس‌ها',
      medalBonus: '+{n}٪ مدال',
    },
    banner: {
      unlockedTitle: 'دستاورد باز شد!',
      claimInUnlocks: 'برای دریافت به بخش دستاوردها بروید',
    },
    pwa: {
      installBtn: 'نصب بازی',
      installGuideTitle: 'راهنمای نصب آفلاین',
      iosStep1: '۱. در سافاری دکمه اشتراک‌گذاری (Share) را لمس کنید.',
      iosStep2: '۲. گزینه «Add to Home Screen» را بزنید تا بازی آفلاین نصب شود.',
      androidStep1: '۱. منوی سه‌نقطه مرورگر را باز کنید.',
      androidStep2: '۲. گزینه «Install App» یا «Add to Home Screen» را انتخاب کنید.',
      gotIt: 'متوجه شدم',
    },
    dev: {
      title: 'پنل تست توسعه‌دهنده',
      close: 'بستن',
      medalsLabel: 'مدال‌های تست',
      addMedals: '+۵۰۰ مدال',
      unlockAllBtn: 'آزادسازی همه',
      resetProgressBtn: 'ریست کامل',
      godMode: 'حالت شکست‌ناپذیر',
      forceBoss: 'احضار فوری جت غول‌آسا',
      grantLevel: 'ارتقای فوری سطح',
      grantEvolution: 'تکامل تصادفی',
      statusReady: 'ابزارهای اشکال‌زدایی آماده است',
    },
    hud: {
      hp: 'جان',
      waveDefeated: 'حذف‌شده',
      endlessTag: 'بی‌پایان',
      speedToggleTitle: 'تغییر سرعت بازی',
      zoomToggleTitle: 'تغییر زوم دوربین',
      fullscreenTitle: 'تمام‌صفحه',
      muteTitle: 'قطع/وصل صدا',
      pauseTitle: 'توقف بازی',
      loadoutBtn: 'تجهیزات',
      ultimateReady: 'آماده! لمس کنید',
      ultimateCharging: 'در حال شارژ',
      overclockActive: 'اورکلاک',
      buildDrawerTitle: 'تجهیزات فعال فعلی',
      weaponsSection: 'سلاح‌ها',
      passivesSection: 'تجهیزات جانبی',
      noWeapons: 'سلاحی انتخاب نشده',
      noPassives: 'تجهیز جانبی ندارد',
      evolvedBadge: 'تکامل‌یافته',
      surgeWarning: 'اخطار هجوم موج سنگین!',
    },
    levelUp: {
      title: 'ارتقای سطح!',
      subtitle: 'یکی از تجهیزات زیر را برای تقویت میدان نبرد انتخاب کنید',
      newBadge: 'جدید',
      evoBadge: 'تکامل!',
      supplyBadge: 'تدارکات',
      rerollBtn: 'تعویض',
      banishBtn: 'حذف گزینه',
      banishSelectPrompt: 'روی یکی از کارت‌ها بزنید تا در این عملیات دیگر ظاهر نشود',
      banishCancel: 'لغو حذف',
      banishedToast: 'حذف شد',
      evoRequires: 'نیاز به جفت:',
      evoReadyHint: 'پیش‌نیاز تکامل آماده است!',
      fallbackTitle: 'تمامی تجهیزات تکمیل شد!',
      fallbackSubtitle: 'پاداش جایگزین این سطح را انتخاب کنید',
      setAsDefaultRun: 'انتخاب به عنوان پیش‌فرض تا پایان این عملیات',
      fallbackLockedNote: 'تعویض و حذف در حالت جایگزین غیرفعال است',
    },
    pause: {
      title: 'توقف عملیات',
      subtitle: 'بازی متوقف شده است',
      resume: 'ادامه نبرد',
      settings: 'تنظیمات',
      abort: 'پایان و بازگشت به منو',
      fallbackDefaultLabel: 'پاداش پیش‌فرض پس از تکمیل تجهیزات',
      fallbackPromptEach: 'سؤال هر بار',
      fallbackMedals: 'مدال اضافه',
      fallbackHealth: 'جیره جان',
    },
    endScreen: {
      victoryTitle: 'منطقه پاک‌سازی شد!',
      defeatTitle: 'سرباز از پا درآمد',
      victorySub: 'تمامی امواج دشمن با موفقیت دفع شدند.',
      defeatSub: 'امواج دشمن غلبه کردند. برای اعزام بعدی آماده شوید.',
      timeSurvived: 'مدت بقا',
      enemiesDefeated: 'دشمنان حذف‌شده',
      topGear: 'برترین سلاح',
      medalsEarned: 'مدال‌های کسب‌شده',
      baseMedals: 'مدال پایه بقا و حذف دشمن',
      armoryBonus: 'پاداش زرادخانه',
      threatBonus: 'پاداش تهدیدها',
      crateBonus: 'جعبه‌های تدارکات',
      victoryMultiplier: 'ضریب پیروزی',
      baseAcquired: 'مدال‌های کسب‌شده',
      modeClearBonus: 'پاداش اتمام حالت',
      noClearBonusEndless: 'بدون پاداش اتمام (بی‌پایان)',
      totalBanked: 'مجموع ذخیره‌شده',
      pickupsIncluded: 'شامل تدارکات/پاداش',
      multipliersLabel: 'ضریب‌ها',
      playAgain: 'اعزام مجدد',
      returnHub: 'بازگشت به مرکز فرماندهی',
      shareResult: 'کپی نتیجه نبرد',
      copiedToast: 'نتیجه کپی شد!',
      sharedToast: 'ارسال شد!',
    },
    portrait: {
      title: 'گوشی را به حالت افقی بچرخانید',
      desc: '«\u2066Gridline: بازی اکشن بقا\u2069» برای کنترل دو‌دستی و دید کامل میدان فقط در حالت افقی اجرا می‌شود.',
      fullscreenHint: 'برای تجربه بهتر، بازی با اولین لمس تمام‌صفحه می‌شود.',
    },
    energy: {
      title: 'انرژی',
      nextRechargeIn: 'شارژ بعدی تا',
      squadNeedsRest: 'سربازان نیاز به استراحت دارند',
      squadNeedsRestDesc: 'انرژی امروز به پایان رسید. تا شارژ رایگان روزانه صبر کنید یا انرژی را شارژ کنید.',
      refillBtn: 'شارژ فوری انرژی',
      storePreviewTitle: 'پیش‌نمایش فروشگاه',
      storePreviewSubtitle: 'بسته شارژ کامل انرژی (۳/۳) — بدون پرداخت واقعی',
      packTitle: 'پک باتری عروسکی ×۳',
      pricePreview: '$0.99 — پیش‌نمایش',
      simulatePurchaseBtn: 'شبیه‌سازی خرید (تست خرید)',
      purchaseSuccess: 'انرژی به ۳/۳ شارژ شد! (تست)',
      fullLabel: 'کامل',
      dailyCostNote: 'هر عملیات ۱ انرژی مصرف می‌کند',
      mockDisclaimer: 'حالت آفلاین و آزمایشی: هیچ خرید واقعی یا اتصال به فروشگاه انجام نمی‌شود.',
      testRefillTitle: 'انرژی روزانه (تست)',
      testRefillDesc: 'بازنشانی فوری انرژی به ۳/۳ برای آزمایش',
      testRefillBtn: 'بازنشانی / شارژ انرژی (تست)',
      testRefillDone: 'شارژ شد!',
      backToTimer: 'بازگشت',
      unlimitedLabel: 'نامحدود',
    },
    shop: {
      title: 'فروشگاه اسباب‌بازی',
      visualOnlyBadge: 'فقط ظاهری (بدون برتری در بازی)',
      unlimitedTitle: 'نسخه کامل بدون محدودیت',
      unlimitedDesc: 'حذف محدودیت انرژی روزانه ۳/۳ برای بازی بی‌وقفه',
      unlimitedActiveNote: 'فعال — بدون نیاز به انتظار برای انرژی روزانه',
      colorsSection: 'رنگ سرباز پلاستیکی',
      owned: 'خریداری شده',
      equip: 'انتخاب',
      equipped: 'انتخاب‌شده',
      confirmTitle: 'تأیید خرید تستی',
      confirmSubtitle: 'پیش‌نمایش آفلاین فروشگاه — بدون پرداخت واقعی',
      purchaseSuccess: 'خرید آزمایشی با موفقیت انجام شد!',
      resetTestBtn: 'بازنشانی خریدهای تستی',
      resetTestDone: 'بازنشانی شد!',
      themes: {
        classic_green: {
          name: 'سبز کلاسیک',
          desc: 'پلاستیک نظامی کلاسیک',
        },
        desert_tan: {
          name: 'خاکی بیابانی',
          desc: 'قاب گرم و رنگ ماسه‌ای',
        },
        retro_blue: {
          name: 'آبی رترو',
          desc: 'پلاستیک کلکسیونی آبی',
        },
        golden_collector: {
          name: 'طلایی کلکسیونی',
          desc: 'جلوه ویژه طلایی و درخشان',
        },
      },
    },
    parentGate: {
      title: 'تأیید والدین',
      subtitle: 'برای ادامه پیش‌نمایش فروشگاه، حاصل جمع را وارد کنید',
      prompt: 'حاصل این جمع چند است؟',
      verifyBtn: 'تأیید',
      clearBtn: 'پاک',
      wrongAnswer: 'پاسخ نادرست است! دوباره تلاش کنید.',
    },
    events: {
      signal_relay: {
        label: 'تسخیر دکل سیگنال',
        capturing: 'در حال تسخیر {n}٪',
        relay: 'پیشرفت دکل {n}٪',
        armor: '',
        blastZone: '',
      },
      supply_convoy: {
        label: 'کاروان تدارکاتی سرکش',
        capturing: '',
        relay: '',
        armor: 'زره کاروان {n}٪',
        blastZone: '',
      },
      danger_airstrike: {
        label: 'حمله هوایی منطقه خطر',
        capturing: '',
        relay: '',
        armor: '',
        blastZone: 'منطقه انفجار فعال است',
      },
    },
    canvas: {
      sandGustInbound: 'طوفان شن در راه است',
      sandGustActive: 'طوفان شن',
      deckRollInbound: 'تلاطم عرشه در راه است',
      deckRollActive: 'تلاطم عرشه',
      metersSuffix: 'م',
    },
    characters: {
      supreme_leader: {
        name: 'ژنرالیسمو پلاستیکی',
        weaponName: 'مینی‌موشک‌های ردیاب',
        statSummary: 'جان حداکثری بالا · +۲۰٪ شعاع جذب تجربه',
        shortStatSummary: 'جان بالا · +۲۰٪ جذب',
      },
      field_marshal: {
        name: 'گروهبان حلبی',
        weaponName: 'خمپاره‌های تاکتیکی',
        statSummary: '+۱۵٪ زره · +۱۵٪ سرعت پرتابه',
        shortStatSummary: '+۱۵٪ زره/پرتابه',
      },
      nuclear_scientist: {
        name: 'پروفسور شمعک',
        weaponName: 'گوی‌های ایزوتوپ گردان',
        statSummary: '+۲۰٪ سرعت حرکت · +۱۵٪ کاهش زمان انتظار',
        shortStatSummary: '+۲۰٪ سرعت · -۱۵٪ انتظار',
      },
      admiral: {
        name: 'ناخدا وان‌آب',
        weaponName: 'پالس شوک الکترومغناطیسی',
        statSummary: '+۲۵٪ شعاع انفجار و اثرگذاری',
        shortStatSummary: '+۲۵٪ شعاع اثر',
      },
      logistics_chief: {
        name: 'تدارکاتچی جعبه‌دار',
        weaponName: 'خمپاره‌انداز فنری',
        statSummary: '+۳۰٪ کسب تجربه · +۱ کارت انتخاب در ارتقا',
        shortStatSummary: '+۳۰٪ تجربه · +۱ کارت',
      },
      artillery_ace: {
        name: 'سروان ماشه‌چکان',
        weaponName: 'میدان مین جهنده',
        statSummary: '+۲۰٪ شعاع انفجار · +۱۵٪ کاهش زمان انتظار',
        shortStatSummary: '+۲۰٪ شعاع · -۱۵٪ انتظار',
      },
      cyber_commando: {
        name: 'ستوان گلیچ‌بایت',
        weaponName: 'سیم‌پیچ جرقه استاتیک',
        statSummary: '+۱۵٪ سرعت · +۱۵٪ زره · +۱۵٪ کاهش انتظار',
        shortStatSummary: '+۱۵٪ سرعت/زره/شارژ',
      },
      ballistics_engineer: {
        name: 'مهندس کمانه',
        weaponName: 'گلوله گاوس کمانه‌زن',
        statSummary: '+۱ نفوذ و کمانه · +۲۰٪ سرعت پرتابه',
        shortStatSummary: '+۱ کمانه · +۲۰٪ سرعت',
        ultimateName: 'رگبار ریلی ابرشارژ',
        ultimateDesc: 'شلیک بادبزنی گلوله‌های ریلی فوق‌سریع با نفوذ کامل',
      },
      fortification_officer: {
        name: 'سرجوخه کیسه‌شن',
        weaponName: 'برجک خودکار قابل استقرار',
        statSummary: '+۲۵٪ دوام برجک · +۲۰٪ نرخ شلیک برجک',
        shortStatSummary: '+۲۵٪ دوام · +۲۰٪ نرخ',
        ultimateName: 'چتر دفاعی محیطی',
        ultimateDesc: 'استقرار حلقه ۴ برجک خودکار + موج ضربه محافظ',
      },
    },
    themes: {
      desert: {
        name: 'میدان آزمایش بیابان',
        subtitle: 'بادهای شنی جهت‌دار و تپه‌های ماسه‌ای کندکننده',
      },
      arctic: {
        name: 'میدان آزمایش قطب',
        subtitle: 'صفحات یخ لغزنده و دریچه‌های حرارتی فورانگر',
      },
      naval: {
        name: 'عرشه ناو هواپیمابر',
        subtitle: 'امواج کج‌کننده عرشه و خطوط باند فرود',
      },
      urban: {
        name: 'میدان آزمایش شهری',
        subtitle: 'سنگرهای مکعبی اسباب‌بازی و مسیرهای پرخطر',
      },
      jungle: {
        name: 'میدان آزمایش جنگل',
        subtitle: 'محوطه خزه‌پوش و شبکه گِلی تاکتیکی',
      },
      volcanic: {
        name: 'دهانه آزمایش آتشفشانی',
        subtitle: 'شبکه بازالت سوخته و شکاف‌های گدازه درخشان',
      },
    },
    modes: {
      blitz: {
        label: '۵ دقیقه (حمله سریع)',
        shortLabel: '۵د سریع',
        description: 'رشد سریع تجربه · غول‌ها در ۲:۳۰ و ۴:۳۰ · ۱.۰ برابر مدال',
        shortDescription: 'غول ۲:۳۰ و ۴:۳۰ · ۱x مدال',
      },
      operation: {
        label: '۱۵ دقیقه (عملیات کامل)',
        shortLabel: '۱۵د کامل',
        description: 'رشد ۱.۶ برابری · ۳ فاز + دو غول همزمان · ۲.۰ برابر مدال پیروزی',
        shortDescription: '۳ فاز + دو غول · ۲x مدال',
      },
      endless: {
        label: 'بی‌پایان',
        shortLabel: 'بی‌پایان',
        description: 'شمارش صعودی · غول در هر ۴:۰۰ · سختی افزایشی در هر دقیقه',
        shortDescription: 'غول هر ۴:۰۰ · بی‌پایان',
      },
    },
    doctrines: {
      standard: {
        name: 'استاندارد',
        shortLabel: 'استاندارد',
        effectSummary: 'آمار پایه متعادل بدون تغییر',
        shortEffectSummary: 'متعادل',
      },
      vanguard_tempo: {
        name: 'شتاب پیشتاز',
        shortLabel: 'شتاب پیشتاز',
        effectSummary: '+۱۵٪ سرعت حرکت و کاهش انتظار · -۱۵٪ جان کل',
        shortEffectSummary: '+۱۵٪ سرعت/شارژ · -۱۵٪ جان',
      },
      bastion_logistics: {
        name: 'تدارکات دژ',
        shortLabel: 'تدارکات دژ',
        effectSummary: '+۲۵٪ جان کل · +۲۵٪ شعاع جذب · -۱۲٪ سرعت حرکت',
        shortEffectSummary: '+۲۵٪ جان/جذب · -۱۲٪ سرعت',
      },
      high_stakes: {
        name: 'میدان پرریسک',
        shortLabel: 'پرریسک',
        effectSummary: '+۲۰٪ مدال · +۱۵٪ قدرت سلاح · +۱۵٪ آسیب دریافتی',
        shortEffectSummary: '+۲۰٪ مدال · +۱۵٪ آسیب',
      },
    },
    threats: {
      double_swarm: {
        name: 'ازدحام مضاعف',
        shortLabel: 'ازدحام',
        effectSummary: '+۴۰٪ تعداد دشمنان · -۱۵٪ جان دشمنان',
        shortEffectSummary: '+۴۰٪ تعداد دشمن',
      },
      hyper_speed: {
        name: 'فوق‌سریع',
        shortLabel: 'سرعت بالا',
        effectSummary: '+۲۵٪ سرعت دشمنان · +۱۵٪ کسب تجربه',
        shortEffectSummary: '+۲۵٪ سرعت دشمن',
      },
      twin_air_wing: {
        name: 'بال دوقلوی هوایی',
        shortLabel: 'دو جت',
        effectSummary: 'ظهور ۲ جت جنگنده در هر موج غول',
        shortEffectSummary: '۲ جت غول همزمان',
      },
    },
    elites: {
      shield_bearer: {
        name: 'سپردار پیشتاز',
        shortLabel: 'سپردار',
        roleSummary: 'قوس زرهی روبه‌رو · رهاسازی تجربه بالا',
        shortRoleSummary: 'سپر جلو · تجربه بالا',
      },
      flanker_raider: {
        name: 'یورشگر جناحین',
        shortLabel: 'یورشگر',
        roleSummary: 'هجوم جانبی علامت‌گذاری‌شده · ضد توقف',
        shortRoleSummary: 'یورش سریع جانبی',
      },
    },
    bosses: {
      windup_titan: {
        name: 'سرهنگ کوکی غول‌پیکر',
        subtitle: 'مهاجم موج شوک',
        telegraphNote: 'از حلقه بگریز، زمان داغ‌کردن بزن',
      },
      baron_brickwall: {
        name: 'بارون دیوارآجری',
        subtitle: 'یورشگر زره‌پوش',
        telegraphNote: 'یورش را به صخره بکشان تا گیج شود',
      },
      marshal_paperclip: {
        name: 'مارشال هوایی گیره کاغذی',
        subtitle: 'جنگنده بمب‌افکن',
        telegraphNote: 'عبور از صخره · از خطوط قرمز بگریز',
      },
      mortar_crate: {
        name: 'تدارکات‌چی جعبه خمپاره',
        subtitle: 'توپخانه صحرایی',
        telegraphNote: 'شلیک روی مسیرهای باز',
      },
      overclock_commander: {
        name: 'فرمانده جعبه‌اسباب‌بازی اورکلاک',
        subtitle: 'باس نهایی ۳ فازه',
        telegraphNote: 'موج شوک، یورش و اسکورت',
      },
    },
    upgrades: {
      homing_missiles: {
        title: 'مینی‌موشک‌های ردیاب',
        categoryLabel: 'سلاح',
        newEffect: 'شلیک راکت‌های کوچک با رد دود به سمت نزدیک‌ترین دشمنان.',
        rankEffect: '+۱ موشک در هر رگبار و سرعت بارگذاری بیشتر.',
        shortNewEffect: 'موشک ردیاب خودکار',
        shortRankEffect: '+۱ موشک، شارژ سریع‌تر',
      },
      isotope_orbs: {
        title: 'گوی‌های ایزوتوپ گردان',
        categoryLabel: 'سلاح',
        newEffect: 'گوی‌های سبز درخشان به دور شما می‌چرخند و دشمنان را عقب می‌زنند.',
        rankEffect: '+۱ گوی گردان و سرعت چرخش بالاتر.',
        shortNewEffect: 'گوی گردان دفع‌کننده',
        shortRankEffect: '+۱ گوی، چرخش سریع‌تر',
      },
      mortar_shells: {
        title: 'خمپاره‌های تاکتیکی',
        categoryLabel: 'سلاح',
        newEffect: 'پرتاب گلوله خمپاره با حلقه‌های انفجار منطقه‌ای.',
        rankEffect: 'شعاع انفجار بزرگ‌تر و آسیب انفجاری سنگین‌تر.',
        shortNewEffect: 'انفجار منطقه‌ای خمپاره',
        shortRankEffect: '+شعاع و آسیب انفجار',
      },
      emp_pulse: {
        title: 'پالس شوک الکترومغناطیسی',
        categoryLabel: 'سلاح',
        newEffect: 'انتشار حلقه الکتریکی برای آسیب و گیج کردن دشمنان.',
        rankEffect: 'حلقه گسترده‌تر، زمان گیجی بیشتر و شارژ سریع‌تر.',
        shortNewEffect: 'حلقه گیج‌کننده برق',
        shortRankEffect: '+شعاع، گیجی و سرعت',
      },
      gauss_slug: {
        title: 'گلوله گاوس کمانه‌زن',
        categoryLabel: 'سلاح',
        newEffect: 'شلیک پرتابه‌های جنبشی پرسرعت با قابلیت کمانه بین اهداف.',
        rankEffect: '+۱ کمانه، سرعت بیشتر و ضربه سنگین‌تر.',
        shortNewEffect: 'گلوله کمانه‌زن سریع',
        shortRankEffect: '+۱ کمانه و قدرت بیشتر',
      },
      sentry_turret: {
        title: 'برجک خودکار قابل استقرار',
        categoryLabel: 'سلاح',
        newEffect: 'استقرار برجک‌های ردیاب با شلیک رگبارهای سریع.',
        rankEffect: 'برجک‌های فعال بیشتر، ماندگاری بالاتر و شلیک سریع‌تر.',
        shortNewEffect: 'برجک رگبار خودکار',
        shortRankEffect: '+تعداد، دوام و نرخ شلیک',
      },
      radar_magnet: {
        title: 'آهنربای راداری',
        categoryLabel: 'جانبی',
        newEffect: '+۲۵٪ شعاع جذب گوهرهای تجربه در هر رتبه.',
        rankEffect: '+۲۵٪ شعاع جذب گوهرهای تجربه.',
        shortNewEffect: '+۲۵٪ شعاع جذب',
        shortRankEffect: '+۲۵٪ شعاع جذب',
      },
      combat_boots: {
        title: 'پوتین‌های رزمی',
        categoryLabel: 'جانبی',
        newEffect: '+۱۲٪ سرعت حرکت در هر رتبه.',
        rankEffect: '+۱۲٪ سرعت حرکت.',
        shortNewEffect: '+۱۲٪ سرعت حرکت',
        shortRankEffect: '+۱۲٪ سرعت حرکت',
      },
      reactive_plating: {
        title: 'زره واکنشی',
        categoryLabel: 'جانبی',
        newEffect: '+۱۵ حداکثر جان و بازیابی ۲۰٪ جان هنگام دریافت.',
        rankEffect: '+۱۵ حداکثر جان و بازیابی ۲۰٪ جان.',
        shortNewEffect: '+۱۵ جان و +۲۰٪ درمان',
        shortRankEffect: '+۱۵ جان و +۲۰٪ درمان',
      },
      capacitor_coil: {
        title: 'سیم‌پیچ خازنی',
        categoryLabel: 'جانبی',
        newEffect: '+۷٪ سرعت شارژ و +۸٪ شعاع اثر سلاح در هر رتبه.',
        rankEffect: '+۷٪ سرعت شارژ و +۸٪ شعاع اثر سلاح.',
        shortNewEffect: '+۷٪ شارژ · +۸٪ شعاع',
        shortRankEffect: '+۷٪ شارژ · +۸٪ شعاع',
      },
      gyro_stabilizer: {
        title: 'پایدارکننده ژیروسکوپی',
        categoryLabel: 'جانبی',
        newEffect: '+۱۲٪ سرعت پرتابه و +۱ نفوذ/کمانه در هر رتبه.',
        rankEffect: '+۱۲٪ سرعت پرتابه و +۱ نفوذ/کمانه.',
        shortNewEffect: '+۱۲٪ سرعت · +۱ نفوذ',
        shortRankEffect: '+۱۲٪ سرعت · +۱ نفوذ',
      },
      targeting_optics: {
        title: 'اپتیک هدف‌گیری',
        categoryLabel: 'جانبی',
        newEffect: '+۷٪ شانس ضربه بحرانی (۱.۷۵x) و +۱۰٪ برد سلاح در هر رتبه.',
        rankEffect: '+۷٪ شانس ضربه بحرانی و +۱۰٪ برد سلاح.',
        shortNewEffect: '+۷٪ بحرانی · +۱۰٪ برد',
        shortRankEffect: '+۷٪ بحرانی · +۱۰٪ برد',
      },
      swarm_barrage: {
        title: 'طوفان موشکی طلایی',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! رگبار پیوسته مینی‌موشک‌های طلایی فوق‌سریع.',
        rankEffect: 'تکامل‌یافته! رگبار پیوسته مینی‌موشک‌های طلایی فوق‌سریع.',
        shortNewEffect: 'رگبار پیوسته موشک طلایی',
        shortRankEffect: 'رگبار پیوسته موشک طلایی',
      },
      plasma_sawblades: {
        title: 'اره‌های پلاسمایی',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! تیغه‌های انرژی پرسرعت و دائمی با مدار گسترده‌تر.',
        rankEffect: 'تکامل‌یافته! تیغه‌های انرژی پرسرعت و دائمی با مدار گسترده‌تر.',
        shortNewEffect: 'تیغه‌های پلاسمای دائمی',
        shortRankEffect: 'تیغه‌های پلاسمای دائمی',
      },
      carpet_bombing: {
        title: 'بمباران فرش‌گونه',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! ضربات خوشه‌ای سریع با مناطق آتش ماندگار.',
        rankEffect: 'تکامل‌یافته! ضربات خوشه‌ای سریع با مناطق آتش ماندگار.',
        shortNewEffect: 'بمباران خوشه‌ای آتشین',
        shortRankEffect: 'بمباران خوشه‌ای آتشین',
      },
      ion_storm: {
        title: 'مولد طوفان یونی',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! قوس‌های آذرخش پیوسته به همراه پالس گیج‌کننده ولتاژ بالا.',
        rankEffect: 'تکامل‌یافته! قوس‌های آذرخش پیوسته به همراه پالس گیج‌کننده ولتاژ بالا.',
        shortNewEffect: 'آذرخش زنجیره‌ای + گیجی',
        shortRankEffect: 'آذرخش زنجیره‌ای + گیجی',
      },
      railgun_lance: {
        title: 'نیزه ریل‌گان',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! پرتوهای نافذ با رد برق‌دار روی زمین و انشعاب در برخورد.',
        rankEffect: 'تکامل‌یافته! پرتوهای نافذ با رد برق‌دار روی زمین و انشعاب در برخورد.',
        shortNewEffect: 'پرتو نافذ + رد برقی',
        shortRankEffect: 'پرتو نافذ + رد برقی',
      },
      autonomous_bastion: {
        title: 'دژ خودکار سنگین',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! برجک‌های دولول بادوام با مینی‌راکت و پالس سپر.',
        rankEffect: 'تکامل‌یافته! برجک‌های دولول بادوام با مینی‌راکت و پالس سپر.',
        shortNewEffect: 'برجک دولول + راکت و سپر',
        shortRankEffect: 'برجک دولول + راکت و سپر',
      },
      spring_mortar: {
        title: 'خمپاره‌انداز فنری',
        categoryLabel: 'سلاح',
        newEffect: 'شلیک گلوله‌های فنری با قوس بلند از روی صخره‌ها به قلب دشمن.',
        rankEffect: 'گلوله‌های بیشتر، شعاع انفجار گسترده‌تر و آسیب بالاتر.',
        shortNewEffect: 'خمپاره فنری هوایی',
        shortRankEffect: '+تعداد و شعاع انفجار',
      },
      toy_minefield: {
        title: 'میدان مین جهنده',
        categoryLabel: 'سلاح',
        newEffect: 'مین‌های مجاورتی روی زمین قابل حرکت می‌گذارد که با نزدیک‌شدن دشمن منفجر می‌شوند.',
        rankEffect: 'مین‌های بیشتر با شعاع انفجار بزرگ‌تر و آسیب بیشتر.',
        shortNewEffect: 'کاشت مین مجاورتی',
        shortRankEffect: '+تعداد مین و انفجار',
      },
      static_coil: {
        title: 'سیم‌پیچ جرقه استاتیک',
        categoryLabel: 'سلاح',
        newEffect: 'رعدوبرق زنجیره‌ای شلیک می‌کند که از روی موانع و صخره‌ها عبور می‌کند.',
        rankEffect: 'جهش برق بیشتر، برد بالاتر و شارژ سریع‌تر.',
        shortNewEffect: 'جرقه زنجیره‌ای هوایی',
        shortRankEffect: '+جهش برق و برد',
      },
      ricochet_disc: {
        title: 'دیسک کمانه‌زن',
        categoryLabel: 'سلاح',
        newEffect: 'دیسک‌های چرخان پرتاب می‌کند که بین دشمنان قابل مشاهده کمانه می‌کنند.',
        rankEffect: 'دیسک بیشتر، کمانه بیشتر و سرعت بالاتر.',
        shortNewEffect: 'دیسک چرخان کمانه‌زن',
        shortRankEffect: '+دیسک و کمانه',
      },
      recon_drone: {
        title: 'پهپاد گیره کاغذی',
        categoryLabel: 'سلاح',
        newEffect: 'پهپاد هوایی از روی صخره‌ها شلیک می‌کند و سنگر دشمن را نادیده می‌گیرد.',
        rankEffect: 'پهپادهای کمکی بیشتر با آتش سریع‌تر و آسیب بالاتر.',
        shortNewEffect: 'پهپاد هوایی (بی‌اثر از مانع)',
        shortRankEffect: '+پهپاد و سرعت شلیک',
      },
      confetti_flak: {
        title: 'توپ ضدهوایی جعبه‌ای',
        categoryLabel: 'سلاح',
        newEffect: 'شلیک مخروطی فشنگ‌های برنجی با سرعت بالا به سمت دشمنان دیده‌شده.',
        rankEffect: 'تعداد ساچمه بیشتر، آسیب بالاتر و پرکردن سریع‌تر.',
        shortNewEffect: 'شلیک ساچمه‌ای مخروطی',
        shortRankEffect: '+ساچمه و آسیب',
      },
      ammo_crate: {
        title: 'کیف مهمات',
        categoryLabel: 'پشتیبان',
        newEffect: '+۱۰٪ آسیب سلاح و +۶٪ شعاع اثر در هر سطح.',
        rankEffect: '+۱۰٪ آسیب سلاح و +۶٪ شعاع اثر.',
        shortNewEffect: '+۱۰٪ آسیب · +۶٪ شعاع',
        shortRankEffect: '+۱۰٪ آسیب · +۶٪ شعاع',
      },
      blast_fuse: {
        title: 'چاشنی انفجار سریع',
        categoryLabel: 'پشتیبان',
        newEffect: '+۱۰٪ شعاع اثر و +۸٪ سرعت شارژ سلاح‌ها در هر سطح.',
        rankEffect: '+۱۰٪ شعاع اثر و +۸٪ سرعت شارژ سلاح‌ها.',
        shortNewEffect: '+۱۰٪ شعاع · +۸٪ شارژ',
        shortRankEffect: '+۱۰٪ شعاع · +۸٪ شارژ',
      },
      overclock_chip: {
        title: 'تراشه اورکلاک',
        categoryLabel: 'پشتیبان',
        newEffect: '+۶٪ شانس ضربه بحرانی و +۷٪ سرعت شارژ در هر سطح.',
        rankEffect: '+۶٪ شانس ضربه بحرانی و +۷٪ سرعت شارژ.',
        shortNewEffect: '+۶٪ کریت · +۷٪ شارژ',
        shortRankEffect: '+۶٪ کریت · +۷٪ شارژ',
      },
      rubber_bumper: {
        title: 'ضربه‌گیر لاستیکی',
        categoryLabel: 'پشتیبان',
        newEffect: '+۱۲٪ سرعت پرتابه و +۸٪ آسیب سلاح در هر سطح.',
        rankEffect: '+۱۲٪ سرعت پرتابه و +۸٪ آسیب سلاح.',
        shortNewEffect: '+۱۲٪ سرعت · +۸٪ آسیب',
        shortRankEffect: '+۱۲٪ سرعت · +۸٪ آسیب',
      },
      wing_battery: {
        title: 'باتری سلول هوایی',
        categoryLabel: 'پشتیبان',
        newEffect: '+۱۰٪ سرعت حرکت و +۱۰٪ برد سلاح در هر سطح.',
        rankEffect: '+۱۰٪ سرعت حرکت و +۱۰٪ برد سلاح.',
        shortNewEffect: '+۱۰٪ حرکت · +۱۰٪ برد',
        shortRankEffect: '+۱۰٪ حرکت · +۱۰٪ برد',
      },
      brass_powder: {
        title: 'بشکه باروت برنجی',
        categoryLabel: 'پشتیبان',
        newEffect: '+۱۰٪ آسیب سلاح و +۵٪ شانس ضربه بحرانی در هر سطح.',
        rankEffect: '+۱۰٪ آسیب سلاح و +۵٪ شانس ضربه بحرانی.',
        shortNewEffect: '+۱۰٪ آسیب · +۵٪ کریت',
        shortRankEffect: '+۱۰٪ آسیب · +۵٪ کریت',
      },
      cluster_jackbox: {
        title: 'باران جعبه‌فنری',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! خمپاره‌های فنری به بمب‌های خوشه‌ای تقسیم می‌شوند و آتش می‌گذارند.',
        rankEffect: 'تکامل‌یافته! خمپاره‌های فنری به بمب‌های خوشه‌ای تقسیم می‌شوند و آتش می‌گذارند.',
        shortNewEffect: 'خمپاره خوشه‌ای + آتش',
        shortRankEffect: 'خمپاره خوشه‌ای + آتش',
      },
      seismic_carpet: {
        title: 'حلقه مین لرزه‌ای',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! حلقه‌ای از مین‌های سنگین که زمین را می‌سوزانند.',
        rankEffect: 'تکامل‌یافته! حلقه‌ای از مین‌های سنگین که زمین را می‌سوزانند.',
        shortNewEffect: 'حلقه مین + زمین سوخته',
        shortRankEffect: 'حلقه مین + زمین سوخته',
      },
      tesla_overdrive: {
        title: 'تسلا اوردرایو',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! صاعقه‌های فوق‌سریع که از میان کل جوخه‌ها و دیوارها می‌گذرند.',
        rankEffect: 'تکامل‌یافته! صاعقه‌های فوق‌سریع که از میان کل جوخه‌ها و دیوارها می‌گذرند.',
        shortNewEffect: 'صاعقه زنجیره‌ای سریع',
        shortRankEffect: 'صاعقه زنجیره‌ای سریع',
      },
      hyper_spinner: {
        title: 'چاکرام جهش‌فوق',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! دو چاکرام طلایی که با سرعت بین دشمنان دیده‌شده کمانه می‌کنند.',
        rankEffect: 'تکامل‌یافته! دو چاکرام طلایی که با سرعت بین دشمنان دیده‌شده کمانه می‌کنند.',
        shortNewEffect: 'چاکرام دوتایی پرجهش',
        shortRankEffect: 'چاکرام دوتایی پرجهش',
      },
      sky_squadron: {
        title: 'اسکادران گیره کاغذی',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! سه پهپاد هوایی که بی‌تأثیر از صخره‌ها رگبار شلیک می‌کنند.',
        rankEffect: 'تکامل‌یافته! سه پهپاد هوایی که بی‌تأثیر از صخره‌ها رگبار شلیک می‌کنند.',
        shortNewEffect: '۳ پهپاد هوایی تندزن',
        shortRankEffect: '۳ پهپاد هوایی تندزن',
      },
      party_broadside: {
        title: 'آتشبار گسترده برنجی',
        categoryLabel: 'تکامل',
        newEffect: 'تکامل‌یافته! رگبار گسترده ساچمه‌های برنجی انفجاری با قدرت بالا.',
        rankEffect: 'تکامل‌یافته! رگبار گسترده ساچمه‌های برنجی انفجاری با قدرت بالا.',
        shortNewEffect: 'رگبار گسترده برنجی',
        shortRankEffect: 'رگبار گسترده برنجی',
      },
      supply_drop: {
        title: 'جیره اضطراری',
        categoryLabel: 'تدارکات',
        newEffect: 'تمام تجهیزات کامل است! بازیابی ۳۵٪ حداکثر جان.',
        rankEffect: 'تمام تجهیزات کامل است! بازیابی ۳۵٪ حداکثر جان.',
        shortNewEffect: 'بازیابی ۳۵٪ جان',
        shortRankEffect: 'بازیابی ۳۵٪ جان',
      },
      bonus_medals: {
        title: 'مدال‌های جایزه',
        categoryLabel: 'پاداش',
        newEffect: 'تمام تجهیزات کامل است! دریافت ۱۵ مدال تاکتیکی اضافه.',
        rankEffect: 'تمام تجهیزات کامل است! دریافت ۱۵ مدال تاکتیکی اضافه.',
        shortNewEffect: '+۱۵ مدال تاکتیکی',
        shortRankEffect: '+۱۵ مدال تاکتیکی',
      },
    },
    milestones: {
      first_deployment: {
        title: 'اولین اعزام',
        description: '۵ دقیقه در یک عملیات زنده بمانید.',
        shortDescription: 'بقا به مدت ۵ دقیقه',
        rewardLabel: '+۴۰ مدال تاکتیکی',
      },
      field_scavenger: {
        title: 'جمع‌آور میدان',
        description: '۵۰۰ واحد دشمن را در مجموع عملیات‌ها حذف کنید.',
        shortDescription: 'حذف ۵۰۰ دشمن',
        rewardLabel: '+۵۰ مدال تاکتیکی',
      },
      air_defense: {
        title: 'پدافند هوایی',
        description: '۳ باس را در مجموع عملیات‌ها شکست دهید.',
        shortDescription: 'شکست ۳ باس',
        rewardLabel: '+۶۵ مدال تاکتیکی',
      },
      master_tactician: {
        title: 'استاد تاکتیک',
        description: '۳ سلاح را در میدان نبرد تکامل دهید.',
        shortDescription: 'تکامل ۳ سلاح',
        rewardLabel: 'نقشه: میدان آزمایش جنگل',
      },
      blitz_victor: {
        title: 'فاتح حمله سریع',
        description: '۳ عملیات ۵ دقیقه‌ای حمله سریع را با پیروزی به پایان برسانید.',
        shortDescription: '۳ پیروزی در ۵ دقیقه',
        rewardLabel: '+۸۰ مدال تاکتیکی',
      },
      veteran_slayer: {
        title: 'شکارچی کهنه‌کار',
        description: '۳٬۵۰۰ واحد دشمن را در مجموع عملیات‌ها حذف کنید.',
        shortDescription: 'حذف ۳٬۵۰۰ دشمن',
        rewardLabel: 'سرباز: سروان ماشه‌چکان',
      },
      threat_escalation: {
        title: 'تشدید تهدید',
        description: 'یک عملیات را با حداقل ۲ عامل تشدید تهدید به پیروزی برسانید.',
        shortDescription: 'پیروزی با ۲+ تهدید',
        rewardLabel: '+۱۱۰ مدال تاکتیکی',
      },
      ace_interceptor: {
        title: 'رهگیر آس',
        description: '۱۵ باس را در مجموع عملیات‌ها شکست دهید.',
        shortDescription: 'شکست ۱۵ باس',
        rewardLabel: 'نقشه: دهانه آزمایش آتشفشانی',
      },
      iron_will: {
        title: 'اراده آهنین',
        description: '۲ عملیات ۱۵ دقیقه‌ای کامل را با پیروزی تمام کنید.',
        shortDescription: '۲ پیروزی در ۱۵ دقیقه',
        rewardLabel: 'سرباز: ستوان گلیچ‌بایت',
      },
      apex_commander: {
        title: 'فرمانده برتر',
        description: '۲ عملیات را با هر ۳ عامل تهدید فعال به پایان برسانید.',
        shortDescription: '۲ پیروزی با ۳ تهدید',
        rewardLabel: '+۲۰۰ مدال تاکتیکی',
      },
      marathon_veteran: {
        title: 'کهنه‌سرباز ماراتن',
        description: 'مجموعاً ۱ ساعت زمان نبرد را در تمام عملیات‌ها ثبت کنید.',
        shortDescription: '۱ ساعت زمان نبرد',
        rewardLabel: '+۱۰۰ مدال تاکتیکی',
      },
      ten_hour_legend: {
        title: 'اسطوره ۱۰ ساعته',
        description: 'مجموعاً ۱۰ ساعت زمان نبرد را در تمام عملیات‌ها ثبت کنید.',
        shortDescription: '۱۰ ساعت زمان نبرد',
        rewardLabel: '+۳۵۰ مدال تاکتیکی',
      },
      medal_hoarder: {
        title: 'خزانه تدارکات',
        description: 'در مجموع ۲٬۵۰۰ مدال تاکتیکی ذخیره کنید (شامل پاداش‌های ۵/۱۵ دقیقه و بی‌پایان).',
        shortDescription: 'ذخیره ۲٬۵۰۰ مدال',
        rewardLabel: '+۱۲۰ مدال تاکتیکی',
      },
      war_chest_magnate: {
        title: 'گنجینه طلایی نبرد',
        description: 'در مجموع ۱۰٬۰۰۰ مدال تاکتیکی در طول کل بازی ذخیره کنید.',
        shortDescription: 'ذخیره ۱۰٬۰۰۰ مدال',
        rewardLabel: '+۳۰۰ مدال تاکتیکی',
      },
      swarm_annihilator: {
        title: 'نابودگر انبوه',
        description: '۱۵٬۰۰۰ واحد دشمن را در مجموع عملیات‌ها حذف کنید.',
        shortDescription: 'حذف ۱۵٬۰۰۰ دشمن',
        rewardLabel: '+۲۲۰ مدال تاکتیکی',
      },
      boss_hunter_supreme: {
        title: 'شکارچی ارشد باس‌ها',
        description: '۵۰ باس را در مجموع عملیات‌ها شکست دهید.',
        shortDescription: 'شکست ۵۰ باس',
        rewardLabel: '+۲۶۰ مدال تاکتیکی',
      },
      full_evolution_master: {
        title: 'استاد تکامل کامل',
        description: 'در یک عملیات به ترکیب کامل ۶/۶ سلاح تکامل‌یافته برسید.',
        shortDescription: '۶/۶ سلاح تکامل‌یافته',
        rewardLabel: '+۲۵۰ مدال تاکتیکی',
      },
      theater_conqueror: {
        title: 'فاتح تمامی جبهه‌ها',
        description: 'در ۴ نقشه مختلف عملیات‌ها را با پیروزی تمام کنید.',
        shortDescription: 'پیروزی در ۴ نقشه',
        rewardLabel: '+۲۴۰ مدال تاکتیکی',
      },
      roster_marshal: {
        title: 'مارشال جوخه',
        description: 'با ۵ قهرمان مختلف عملیات‌ها را با پیروزی تمام کنید.',
        shortDescription: 'پیروزی با ۵ قهرمان',
        rewardLabel: '+۲۴۰ مدال تاکتیکی',
      },
    },
  },
  en: {
    common: {
      gameTitleTop: 'Gridline:',
      gameTitleBottom: 'بازی اکشن بقا',
      gameTitleFull: 'Gridline: بازی اکشن بقا',
      close: 'Close',
      back: 'Back',
      medals: 'Tactical Medals',
      medalsShort: 'Medals',
      rank: 'Rank',
      max: 'MAX',
      lv: 'Lv',
      defeated: 'Defeated',
      active: 'Active',
      inactive: 'Inactive',
      locked: 'Locked',
      ready: 'Ready',
      secondsShort: 's',
      metersShort: 'm',
      multiplierSuffix: 'x',
      creatorsLabel: 'Creators',
      creatorNames: 'Farshad Beigi & Mohammad Eskandari',
      createdByLine: 'Created by Farshad Beigi & Mohammad Eskandari',
      versionPrefix: 'v',
      on: 'ON',
      off: 'OFF',
    },
    attract: {
      badge: 'Satirical Toy-Soldier Arena',
      subtitle: 'Survive relentless waves, stack auto-firing weapons, and evolve your loadout.',
      pressAnything: 'Tap or Press Any Key to Start',
      controlsHint: 'Floating virtual joystick · Auto-firing arsenal · Landscape mobile-first',
    },
    hub: {
      commandHub: 'Command Hub',
      tacticalArena: 'Tactical Survival Sector',
      headline: 'Deploy toy-soldier squads, upgrade permanent gear, and outlast escalating air wings.',
      newGame: 'New Game',
      newGameSub: 'Select Operative, Zone, Mode & Doctrine',
      armory: 'Tactical Armory',
      armorySub: 'Permanent upgrades with Tactical Medals',
      armoryTagReady: 'Upgrade Ready',
      armoryTagRank: 'Rank',
      armoryTagNone: 'No Upgrades',
      records: 'Battle Records',
      recordsSub: 'Run history & Endless survival bests',
      recordsTagEmpty: 'Empty',
      recordsTagSaved: 'Saved',
      unlocks: 'Unlocks & Milestones',
      unlocksSub: 'Complete challenges for medals & unlocks',
      unlocksTagClaim: 'Claim Ready',
      codex: 'Arsenal Codex',
      codexSub: 'Weapons, Passives, Evolutions & Threats',
      settings: 'Settings',
      settingsSub: 'Language, Audio, Haptics, Zoom & FPS',
      installTitle: 'Install Offline App',
      startBtn: 'Start',
      quickStartBtn: 'Quick Start',
      extrasBtn: 'Extras',
    },
    setup: {
      missionSetup: 'Mission Setup',
      deployBtn: 'Deploy Squad',
      playBtn: 'Play',
      modifiersBtn: 'Modifiers',
      selectOperative: 'Select Operative',
      selectZone: 'Select Battle Zone',
      selectMode: 'Session Mode',
      selectDoctrine: 'Tactical Doctrine',
      selectThreats: 'Threat Modifiers',
      bonusMedals: 'Medal Bonus',
      unlocksAtMedals: 'Unlocks at {n} total medals',
      unlocksViaMilestone: 'Unlock via Unlocks checklist',
      clearsSummary: 'Threat Clears',
      specialUltTag: 'Ultimate',
      threatTotalBonus: 'Total Threat Bonus: +{n}% Medals',
      doctrineNote: 'Tactical Doctrines trade off starting stats without any unlock cost.',
    },
    settings: {
      title: 'System Settings',
      subtitle: 'Configure language, audio, camera zoom, and performance',
      languageTitle: 'Language / زبان',
      languageDesc: 'Switch all menus, HUD & canvas labels immediately (Default: Persian)',
      languageFa: 'فارسی (پیش‌فرض)',
      languageEn: 'English',
      compactDescriptionsTitle: 'Less Descriptions',
      compactDescriptionsDesc: 'Shorten weapon, ability, upgrade, and codex descriptions',
      compactDescriptionsShort: 'Less info',
      masterVolume: 'Master Volume',
      sfxVolume: 'SFX Volume',
      musicVolume: 'Music Volume',
      muteAudio: 'Mute All Audio',
      haptics: 'Touch Haptics',
      hapticsDesc: 'Subtle vibration feedback on hits, upgrades, and ultimates',
      cameraZoom: 'Camera Zoom',
      cameraZoomDesc: 'Adjust battlefield view distance on screen',
      performanceGovernor: 'Performance Governor',
      performanceDesc: 'Automatically scales particles during heavy swarms for 60 FPS mobile play',
      perfAuto: 'Auto',
      perfQuality: 'High Quality',
      perfSaver: 'Battery / FPS',
      saveManagement: 'Local Save Data',
      resetProgress: 'Reset All Progress',
      resetConfirmTitle: 'Erase all saved progress?',
      resetConfirmDesc: 'All medals, Armory upgrades, battle records, and milestones will be cleared. Your language preference stays saved.',
      confirmReset: 'Confirm Reset',
      cancel: 'Cancel',
      creditsHeading: 'Credits',
      creditsSub: 'Built to run 100% offline with local assets',
    },
    zoomLabels: {
      0.55: 'Far',
      0.65: 'Med',
      0.85: 'Close',
    },
    armory: {
      title: 'Tactical Armory',
      subtitle: 'Permanent stat upgrades purchased with Tactical Medals',
      availableMedals: 'Available Medals',
      upgradeBtn: 'Upgrade',
      maxedBtn: 'Maxed',
      insufficientBtn: 'Need Medals',
      footerNote: 'All Armory bonuses apply automatically at deployment and persist locally.',
    },
    armoryItems: {
      maxHp: {
        title: 'Reinforced Hull',
        perRankLabel: '+5% Max HP',
        shortPerRankLabel: '+5% HP',
      },
      damage: {
        title: 'Ordnance Calibrator',
        perRankLabel: '+5% Damage',
        shortPerRankLabel: '+5% DMG',
      },
      moveSpeed: {
        title: 'Servo Thrusters',
        perRankLabel: '+5% Move Speed',
        shortPerRankLabel: '+5% SPD',
      },
      medalGain: {
        title: 'Bounty Scrambler',
        perRankLabel: '+10% Medal Gain',
        shortPerRankLabel: '+10% Medals',
      },
      rerollTokens: {
        title: 'Tactical Reroll',
        perRankLabel: '+1 Start Reroll',
        shortPerRankLabel: '+1 Reroll',
      },
      banishTokens: {
        title: 'Arsenal Banish',
        perRankLabel: '+1 Start Banish',
        shortPerRankLabel: '+1 Banish',
      },
      emergencySupply: {
        title: 'Emergency Supply Drop',
        perRankLabel: '+1 Reroll & Banish / Boss',
        shortPerRankLabel: '+1/Boss',
      },
    },
    records: {
      title: 'Battle Records',
      subtitle: 'Top deployments & logged survival statistics',
      emptyTitle: 'No deployments logged yet',
      emptyDesc: 'Complete or survive a mission to record your best builds and times here.',
      endlessBest: 'Endless Best',
      victory: 'Victory',
      defeat: 'Defeated',
      evolvedTag: 'Evolved',
      clearHistory: 'Clear History',
      confirmClear: 'Confirm Clear',
      bossBountiesTitle: 'Boss Bounties Defeated',
    },
    unlocks: {
      title: 'Unlocks & Milestones',
      subtitle: 'Complete combat objectives to claim Tactical Medals, maps & operatives',
      completedCount: 'Completed',
      claimBtn: 'Claim Reward',
      claimedBadge: 'Claimed',
      inProgressBadge: 'In Progress',
      rewardPrefix: 'Reward:',
    },
    codex: {
      title: 'Arsenal Codex',
      subtitle: 'Complete reference of weapons, passives, evolutions & field threats',
      tabWeapons: 'Weapons',
      tabPassives: 'Passives',
      tabEvolutions: 'Evolutions',
      tabThreats: 'Threats, Elites & Bosses',
      pairsWith: 'Pairs with:',
      evolvesInto: 'Evolves into:',
      maxRankReq: 'Requires Weapon Rank 5 + paired Passive owned',
      activeThreatMod: 'Active Threat Modifier',
      fieldElite: 'Field Elite Archetype',
      fieldBoss: 'Field Boss',
      aerialTag: 'Aerial',
      groundTag: 'Ground',
      bossesHeading: 'Boss Roster',
      medalBonus: '+{n}% Medals',
    },
    banner: {
      unlockedTitle: 'Milestone Unlocked!',
      claimInUnlocks: 'Claim your reward in Unlocks',
    },
    pwa: {
      installBtn: 'Install App',
      installGuideTitle: 'Offline Install Guide',
      iosStep1: '1. Tap the Share button in Safari.',
      iosStep2: '2. Choose "Add to Home Screen" for full offline play.',
      androidStep1: '1. Open the browser menu (three dots).',
      androidStep2: '2. Tap "Install App" or "Add to Home Screen".',
      gotIt: 'Got It',
    },
    dev: {
      title: 'Dev Test Panel',
      close: 'Close',
      medalsLabel: 'Test Medals',
      addMedals: '+500 Medals',
      unlockAllBtn: 'Unlock All',
      resetProgressBtn: 'Reset Progress',
      godMode: 'God Mode',
      forceBoss: 'Force Boss Spawn',
      grantLevel: 'Grant Level Up',
      grantEvolution: 'Random Evolution',
      statusReady: 'Debug tools ready',
    },
    hud: {
      hp: 'HP',
      waveDefeated: 'Defeated',
      endlessTag: 'Endless',
      speedToggleTitle: 'Toggle Simulation Speed',
      zoomToggleTitle: 'Cycle Camera Zoom',
      fullscreenTitle: 'Toggle Fullscreen',
      muteTitle: 'Toggle Mute',
      pauseTitle: 'Pause Game',
      loadoutBtn: 'Loadout',
      ultimateReady: 'READY! Tap',
      ultimateCharging: 'Charging',
      overclockActive: 'Overclock',
      buildDrawerTitle: 'Active Loadout',
      weaponsSection: 'Weapons',
      passivesSection: 'Passives',
      noWeapons: 'No weapons equipped',
      noPassives: 'No passives equipped',
      evolvedBadge: 'Evolved',
      surgeWarning: 'HEAVY SWARM SURGE INBOUND!',
    },
    levelUp: {
      title: 'LEVEL UP!',
      subtitle: 'Choose an upgrade to strengthen your operative',
      newBadge: 'NEW',
      evoBadge: 'EVOLUTION',
      supplyBadge: 'SUPPLY',
      rerollBtn: 'Reroll',
      banishBtn: 'Banish',
      banishSelectPrompt: 'Tap an upgrade card to banish it for the rest of this run',
      banishCancel: 'Cancel Banish',
      banishedToast: 'Banished',
      evoRequires: 'Pairs with:',
      evoReadyHint: 'Evolution prerequisites ready!',
      fallbackTitle: 'ALL GEAR MAXED!',
      fallbackSubtitle: 'Choose a bonus fallback reward for this level',
      setAsDefaultRun: 'Set as default for rest of run',
      fallbackLockedNote: 'Reroll & Banish disabled for fallback rewards',
    },
    pause: {
      title: 'Mission Paused',
      subtitle: 'Simulation suspended',
      resume: 'Resume Combat',
      settings: 'Settings',
      abort: 'End Run & Return to Hub',
      fallbackDefaultLabel: 'Max-Gear Auto-Reward',
      fallbackPromptEach: 'Ask',
      fallbackMedals: 'Medals',
      fallbackHealth: 'Health',
    },
    endScreen: {
      victoryTitle: 'SECTOR CLEARED!',
      defeatTitle: 'OPERATIVE DOWN',
      victorySub: 'All hostile waves repelled. Area secured.',
      defeatSub: 'Swarm overwhelmed your position. Regroup at Command Hub.',
      timeSurvived: 'Time Survived',
      enemiesDefeated: 'Defeated',
      topGear: 'Top Weapon',
      medalsEarned: 'Medals Earned',
      baseMedals: 'Survival & Defeat Base',
      armoryBonus: 'Armory Bonus',
      threatBonus: 'Threat Bonus',
      crateBonus: 'Supply Crates',
      victoryMultiplier: 'Victory Multiplier',
      baseAcquired: 'Base Acquired',
      modeClearBonus: 'Mode Clear Bonus',
      noClearBonusEndless: 'No clear bonus (Endless)',
      totalBanked: 'Total Banked',
      pickupsIncluded: 'incl. crates/bonus',
      multipliersLabel: 'Multipliers',
      playAgain: 'Deploy Again',
      returnHub: 'Command Hub',
      shareResult: 'Copy Result',
      copiedToast: 'Copied!',
      sharedToast: 'Shared!',
    },
    portrait: {
      title: 'Rotate Device to Landscape',
      desc: '\u2066Gridline: بازی اکشن بقا\u2069 is built for two-thumb horizontal tactical control.',
      fullscreenHint: 'Tap anywhere to enter fullscreen landscape mode.',
    },
    energy: {
      title: 'Energy',
      nextRechargeIn: 'Next recharge in',
      squadNeedsRest: 'Squad needs rest',
      squadNeedsRestDesc: 'Daily energy is depleted. Wait for the free daily recharge or refill now.',
      refillBtn: 'Refill Energy',
      storePreviewTitle: 'Store Preview',
      storePreviewSubtitle: 'Full Energy Refill Pack (3/3) — no real charge',
      packTitle: 'Toy Battery Pack ×3',
      pricePreview: '$0.99 — Preview',
      simulatePurchaseBtn: 'Simulate Purchase (Test)',
      purchaseSuccess: 'Energy refilled to 3/3! (Test)',
      fullLabel: 'Full',
      dailyCostNote: 'Each run costs 1 Energy',
      mockDisclaimer: 'Offline preview mode: no real billing or external store connection.',
      testRefillTitle: 'Daily Energy (Test)',
      testRefillDesc: 'Instantly refill energy to 3/3 for testing',
      testRefillBtn: 'Reset/Refill Energy (Test)',
      testRefillDone: 'Refilled!',
      backToTimer: 'Back',
      unlimitedLabel: 'Unlimited',
    },
    shop: {
      title: 'Toy Shop',
      visualOnlyBadge: 'Visual Only (No Pay-to-Win)',
      unlimitedTitle: 'Unlimited Play',
      unlimitedDesc: 'Bypass the 3/3 daily energy cap for nonstop runs',
      unlimitedActiveNote: 'Active — daily energy limit bypassed',
      colorsSection: 'Plastic Soldier Color',
      owned: 'Owned',
      equip: 'Equip',
      equipped: 'Equipped',
      confirmTitle: 'Test Purchase Confirmation',
      confirmSubtitle: 'Offline store preview — no real charge',
      purchaseSuccess: 'Test purchase complete!',
      resetTestBtn: 'Reset Test Purchases',
      resetTestDone: 'Reset!',
      themes: {
        classic_green: {
          name: 'Classic Green',
          desc: 'Standard toy-soldier plastic',
        },
        desert_tan: {
          name: 'Desert Tan',
          desc: 'Warm sand-tinted hero card',
        },
        retro_blue: {
          name: 'Retro Blue',
          desc: 'Vintage blue collector tint',
        },
        golden_collector: {
          name: 'Golden Collector',
          desc: 'Shiny gold edition card badge',
        },
      },
    },
    parentGate: {
      title: 'Parent Gate',
      subtitle: 'Ask a parent to solve this quick sum before previewing purchase',
      prompt: 'What is the answer?',
      verifyBtn: 'Verify',
      clearBtn: 'Clear',
      wrongAnswer: 'Not quite! Try the new question.',
    },
    events: {
      signal_relay: {
        label: 'Signal Relay Capture',
        capturing: 'Capturing {n}%',
        relay: 'Relay {n}%',
        armor: '',
        blastZone: '',
      },
      supply_convoy: {
        label: 'Rogue Supply Convoy',
        capturing: '',
        relay: '',
        armor: 'Armor {n}%',
        blastZone: '',
      },
      danger_airstrike: {
        label: 'Danger Zone Airstrike',
        capturing: '',
        relay: '',
        armor: '',
        blastZone: 'Blast Zone Active',
      },
    },
    canvas: {
      sandGustInbound: 'SAND GUST INBOUND',
      sandGustActive: 'SAND GUST',
      deckRollInbound: 'DECK ROLL INBOUND',
      deckRollActive: 'DECK ROLL',
      metersSuffix: 'm',
    },
    characters: {
      supreme_leader: {
        name: 'Generalissimo Plastic',
        weaponName: 'Homing Micro-Missiles',
        statSummary: 'High Max HP · +20% XP Magnet',
        shortStatSummary: 'High HP · +20% Mag',
      },
      field_marshal: {
        name: 'Sgt. Tinplate',
        weaponName: 'Tactical Mortar Shells',
        statSummary: '+15% Armor · +15% Proj. Speed',
        shortStatSummary: '+15% Armor/Vel',
      },
      nuclear_scientist: {
        name: 'Prof. Sparkplug',
        weaponName: 'Orbiting Isotope Orbs',
        statSummary: '+20% Move Speed · +15% Cooldown',
        shortStatSummary: '+20% SPD · +15% CD',
      },
      admiral: {
        name: 'Commodore Tubboat',
        weaponName: 'EMP Shockwave Pulse',
        statSummary: '+25% Area of Effect Radius',
        shortStatSummary: '+25% Area',
      },
      logistics_chief: {
        name: 'Quartermaster Crate',
        weaponName: 'Spring-Loaded Mortar',
        statSummary: '+30% XP Gain · +1 Level Choice',
        shortStatSummary: '+30% XP · +1 Card',
      },
      artillery_ace: {
        name: 'Capt. Triggerfinger',
        weaponName: 'Pop-Up Minefield',
        statSummary: '+20% Area · +15% Cooldown',
        shortStatSummary: '+20% Area · +15% CD',
      },
      cyber_commando: {
        name: 'Lt. Glitchbyte',
        weaponName: 'Static Arc Coil',
        statSummary: '+15% Speed · +15% Armor · +15% CD',
        shortStatSummary: '+15% SPD/ARM/CD',
      },
      ballistics_engineer: {
        name: 'Eng. Ricochet',
        weaponName: 'Ricochet Gauss Slug',
        statSummary: '+1 Pierce/Bounce · +20% Proj. Speed',
        shortStatSummary: '+1 Bounce · +20% Vel',
        ultimateName: 'Overcharged Rail-Salvo',
        ultimateDesc: 'Fires a piercing fan of hyper-velocity rail slugs',
      },
      fortification_officer: {
        name: 'Corp. Sandbag',
        weaponName: 'Deployable Sentry Turret',
        statSummary: '+25% Turret Uptime · +20% Turret Rate',
        shortStatSummary: '+25% Dur · +20% Rate',
        ultimateName: 'Perimeter Bastion Drop',
        ultimateDesc: 'Deploys a ring of 4 auto-turrets + protective shockwave',
      },
    },
    themes: {
      desert: {
        name: 'Desert Proving Ground',
        subtitle: 'Directional sand gusts & slow sand dunes',
      },
      arctic: {
        name: 'Arctic Test Range',
        subtitle: 'Slick ice sheets & erupting thermal vents',
      },
      naval: {
        name: 'Naval Carrier Deck',
        subtitle: 'Crosswind roll waves & crisp runway markings',
      },
      urban: {
        name: 'Urban Proving Ground',
        subtitle: 'Toy-block cover lanes & hazard markers',
      },
      jungle: {
        name: 'Jungle Proving Ground',
        subtitle: 'Mossy canopy clearings & tactical mud grid',
      },
      volcanic: {
        name: 'Volcanic Test Crater',
        subtitle: 'Charred basalt grid & glowing magma fissures',
      },
    },
    modes: {
      blitz: {
        label: '5 Min (Blitz)',
        shortLabel: '5m Blitz',
        description: 'Fast XP curve · Bosses at 2:30 & 4:30 · 1.0x Medals',
        shortDescription: 'Boss 2:30/4:30 · 1x',
      },
      operation: {
        label: '15 Min (Full Operation)',
        shortLabel: '15m Operation',
        description: '1.6x XP pacing · 3 Phases + Double Boss · 2.0x Victory Medals',
        shortDescription: '3 Phases · 2x Medals',
      },
      endless: {
        label: 'Endless',
        shortLabel: 'Endless',
        description: 'Timer counts up · Boss every 4:00 · Scales every minute',
        shortDescription: 'Boss / 4:00 · Infinite',
      },
    },
    doctrines: {
      standard: {
        name: 'Standard',
        shortLabel: 'Standard',
        effectSummary: 'Balanced baseline stats',
        shortEffectSummary: 'Balanced',
      },
      vanguard_tempo: {
        name: 'Vanguard Tempo',
        shortLabel: 'Vanguard',
        effectSummary: '+15% Speed & Cooldown · -15% Max HP',
        shortEffectSummary: '+15% SPD/CD · -15% HP',
      },
      bastion_logistics: {
        name: 'Bastion Logistics',
        shortLabel: 'Bastion',
        effectSummary: '+25% Max HP & Pickup · -12% Move Speed',
        shortEffectSummary: '+25% HP/Mag · -12% SPD',
      },
      high_stakes: {
        name: 'High-Stakes Field',
        shortLabel: 'High-Stakes',
        effectSummary: '+20% Medals · +15% Damage · +15% Damage Taken',
        shortEffectSummary: '+20% Medals · +15% DMG',
      },
    },
    threats: {
      double_swarm: {
        name: 'Double Swarm',
        shortLabel: 'Swarm',
        effectSummary: '+40% enemy spawns · -15% enemy HP',
        shortEffectSummary: '+40% spawns',
      },
      hyper_speed: {
        name: 'Hyper Speed',
        shortLabel: 'Speed',
        effectSummary: 'Enemies +25% faster · +15% XP gain',
        shortEffectSummary: '+25% foe SPD',
      },
      twin_air_wing: {
        name: 'Twin Air Wing',
        shortLabel: 'Twin Jets',
        effectSummary: '2 Fighter Jets per boss wave',
        shortEffectSummary: '2 Jet bosses',
      },
    },
    elites: {
      shield_bearer: {
        name: 'Vanguard Shield-Bearer',
        shortLabel: 'Shield',
        roleSummary: 'Frontal armor arc · High XP drop',
        shortRoleSummary: 'Front shield · High XP',
      },
      flanker_raider: {
        name: 'Flanker Raider',
        shortLabel: 'Flanker',
        roleSummary: 'Telegraphed lateral dash · Anti-camp',
        shortRoleSummary: 'Side dasher',
      },
    },
    bosses: {
      windup_titan: {
        name: 'Col. Wind-Up Titan',
        subtitle: 'Shockwave Walker',
        telegraphNote: 'Dodge ring, punish overheat',
      },
      baron_brickwall: {
        name: 'Baron Brickwall',
        subtitle: 'Armored Charger',
        telegraphNote: 'Bait charge into cliffs to stun',
      },
      marshal_paperclip: {
        name: 'Air Marshal Paperclip',
        subtitle: 'Airstrike Flyer',
        telegraphNote: 'Bypasses cliffs · dodge red lanes',
      },
      mortar_crate: {
        name: 'Quartermaster Mortar-Crate',
        subtitle: 'Siege Artillery',
        telegraphNote: 'Lobs shells onto open ground',
      },
      overclock_commander: {
        name: 'Overclocked Toybox Commander',
        subtitle: '3-Phase Finale',
        telegraphNote: 'Shockwave, charge & escort',
      },
    },
    upgrades: {
      homing_missiles: {
        title: 'Homing Micro-Missiles',
        categoryLabel: 'Weapon',
        newEffect: 'Fires mini rockets with smoke trails at nearest enemies.',
        rankEffect: '+1 missile per volley and faster reload speed.',
        shortNewEffect: 'Auto-homing rockets',
        shortRankEffect: '+1 missile, faster CD',
      },
      isotope_orbs: {
        title: 'Orbiting Isotope Orbs',
        categoryLabel: 'Weapon',
        newEffect: 'Glowing green spheres orbit you and knock back foes.',
        rankEffect: '+1 orbiting sphere and faster rotation speed.',
        shortNewEffect: 'Orbiting knockback orbs',
        shortRankEffect: '+1 orb, faster spin',
      },
      mortar_shells: {
        title: 'Tactical Mortar Shells',
        categoryLabel: 'Weapon',
        newEffect: 'Lobs shells to nearby spots creating AoE blast rings.',
        rankEffect: 'Larger blast radius and heavier explosion damage.',
        shortNewEffect: 'AoE mortar blasts',
        shortRankEffect: '+Blast size & DMG',
      },
      emp_pulse: {
        title: 'EMP Shockwave Pulse',
        categoryLabel: 'Weapon',
        newEffect: 'Emits an electric ring that damages and stuns foes.',
        rankEffect: 'Wider shockwave ring, longer stun, faster recharge.',
        shortNewEffect: 'Electric stun ring',
        shortRankEffect: '+Area, stun & CD',
      },
      gauss_slug: {
        title: 'Ricochet Gauss Slug',
        categoryLabel: 'Weapon',
        newEffect: 'Fires high-velocity kinetic darts that bounce between targets.',
        rankEffect: '+1 bounce/dart scaling, faster velocity & heavier kinetic hit.',
        shortNewEffect: 'Bouncing kinetic dart',
        shortRankEffect: '+1 bounce & DMG',
      },
      sentry_turret: {
        title: 'Deployable Sentry Turret',
        categoryLabel: 'Weapon',
        newEffect: 'Drops self-targeting auto-turrets firing rapid kinetic bursts.',
        rankEffect: 'More active turrets, longer uptime, and faster burst fire.',
        shortNewEffect: 'Auto-firing turrets',
        shortRankEffect: '+Count, uptime & rate',
      },
      radar_magnet: {
        title: 'Radar Magnet',
        categoryLabel: 'Passive',
        newEffect: '+25% XP gem pickup radius per rank.',
        rankEffect: '+25% XP gem pickup radius.',
        shortNewEffect: '+25% Pickup Range',
        shortRankEffect: '+25% Pickup Range',
      },
      combat_boots: {
        title: 'Combat Boots',
        categoryLabel: 'Passive',
        newEffect: '+12% movement speed per rank.',
        rankEffect: '+12% movement speed.',
        shortNewEffect: '+12% Move Speed',
        shortRankEffect: '+12% Move Speed',
      },
      reactive_plating: {
        title: 'Reactive Plating',
        categoryLabel: 'Passive',
        newEffect: '+15 Max HP and restores 20% HP on pickup.',
        rankEffect: '+15 Max HP and restores 20% HP.',
        shortNewEffect: '+15 HP, +20% Heal',
        shortRankEffect: '+15 HP, +20% Heal',
      },
      capacitor_coil: {
        title: 'Capacitor Coil',
        categoryLabel: 'Passive',
        newEffect: '+7% Cooldown Speed & +8% Weapon Area per rank.',
        rankEffect: '+7% Cooldown Speed & +8% Weapon Area.',
        shortNewEffect: '+7% CD · +8% Area',
        shortRankEffect: '+7% CD · +8% Area',
      },
      gyro_stabilizer: {
        title: 'Gyro Stabilizer',
        categoryLabel: 'Passive',
        newEffect: '+12% Projectile Speed & +1 Pierce/Bounce per rank.',
        rankEffect: '+12% Projectile Speed & +1 Pierce/Bounce.',
        shortNewEffect: '+12% Vel · +1 Pierce',
        shortRankEffect: '+12% Vel · +1 Pierce',
      },
      targeting_optics: {
        title: 'Targeting Optics',
        categoryLabel: 'Passive',
        newEffect: '+7% Crit Chance (1.75x DMG) & +10% Weapon Range per rank.',
        rankEffect: '+7% Crit Chance & +10% Weapon Range.',
        shortNewEffect: '+7% Crit · +10% Range',
        shortRankEffect: '+7% Crit · +10% Range',
      },
      swarm_barrage: {
        title: 'Swarm Barrage',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Fires continuous streams of high-speed golden micro-missiles.',
        rankEffect: 'Evolved! Fires continuous streams of high-speed golden micro-missiles.',
        shortNewEffect: 'Golden missile stream',
        shortRankEffect: 'Golden missile stream',
      },
      plasma_sawblades: {
        title: 'Plasma Sawblades',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Permanent fast-spinning energy blades with wider orbit radius.',
        rankEffect: 'Evolved! Permanent fast-spinning energy blades with wider orbit radius.',
        shortNewEffect: 'Permanent energy blades',
        shortRankEffect: 'Permanent energy blades',
      },
      carpet_bombing: {
        title: 'Carpet Bombing',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Rapid multi-shell cluster strikes leaving lingering fire zones.',
        rankEffect: 'Evolved! Rapid multi-shell cluster strikes leaving lingering fire zones.',
        shortNewEffect: 'Cluster fire strikes',
        shortRankEffect: 'Cluster fire strikes',
      },
      ion_storm: {
        title: 'Ion Storm Generator',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Continuous chain-lightning arcs plus wider high-voltage stun pulses.',
        rankEffect: 'Evolved! Continuous chain-lightning arcs plus wider high-voltage stun pulses.',
        shortNewEffect: 'Chain lightning + stun',
        shortRankEffect: 'Chain lightning + stun',
      },
      railgun_lance: {
        title: 'Railgun Lance',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Piercing beam-slugs leave electrified ground trails and split on impact.',
        rankEffect: 'Evolved! Piercing beam-slugs leave electrified ground trails and split on impact.',
        shortNewEffect: 'Piercing shock beams',
        shortRankEffect: 'Piercing shock beams',
      },
      autonomous_bastion: {
        title: 'Autonomous Bastion',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Long-lived twin-barrel heavy turrets with micro-rockets & shield pulses.',
        rankEffect: 'Evolved! Long-lived twin-barrel heavy turrets with micro-rockets & shield pulses.',
        shortNewEffect: 'Twin turrets + rockets',
        shortRankEffect: 'Twin turrets + rockets',
      },
      spring_mortar: {
        title: 'Spring-Loaded Mortar',
        categoryLabel: 'Weapon',
        newEffect: 'Lobs high-arc spring shells over cliffs into enemy clusters.',
        rankEffect: 'More shells, wider blast radius, and stronger spring blast.',
        shortNewEffect: 'High-arc spring shells',
        shortRankEffect: '+Shells & blast radius',
      },
      toy_minefield: {
        title: 'Pop-Up Minefield',
        categoryLabel: 'Weapon',
        newEffect: 'Deploys proximity mines on walkable ground that blast pursuing foes.',
        rankEffect: 'Drops more mines with larger blast zones and higher damage.',
        shortNewEffect: 'Ground proximity mines',
        shortRankEffect: '+Mines & blast radius',
      },
      static_coil: {
        title: 'Static Arc Coil',
        categoryLabel: 'Weapon',
        newEffect: 'Zaps nearby enemies with chain lightning that arcs over cliffs.',
        rankEffect: 'More lightning jumps, longer range, and faster zaps.',
        shortNewEffect: 'Cliff-skipping arc zap',
        shortRankEffect: '+Chain jumps & range',
      },
      ricochet_disc: {
        title: 'Ricochet Toy Disc',
        categoryLabel: 'Weapon',
        newEffect: 'Hurls spinning toy discs that bounce between visible enemies.',
        rankEffect: 'Extra discs, more bounces, and faster return speed.',
        shortNewEffect: 'Bouncing spinning disc',
        shortRankEffect: '+Discs & bounces',
      },
      recon_drone: {
        title: 'Paperclip Recon Drone',
        categoryLabel: 'Weapon',
        newEffect: 'Airborne paperclip drone fires darts over cliffs and ignores cover.',
        rankEffect: 'Adds wingman drones with faster fire rate and heavier darts.',
        shortNewEffect: 'Air drone (ignores cliffs)',
        shortRankEffect: '+Drones & fire rate',
      },
      confetti_flak: {
        title: 'Toy-Box Flak Cannon',
        categoryLabel: 'Weapon',
        newEffect: 'Blasts a tight cone of whistling brass flak pellets at visible foes.',
        rankEffect: 'More pellets per blast, higher damage, and faster reload.',
        shortNewEffect: 'Cone brass flak blast',
        shortRankEffect: '+Pellets & damage',
      },
      ammo_crate: {
        title: 'Supply Satchel',
        categoryLabel: 'Passive',
        newEffect: '+10% Weapon Damage & +6% Weapon Area per rank.',
        rankEffect: '+10% Weapon Damage & +6% Weapon Area.',
        shortNewEffect: '+10% DMG · +6% Area',
        shortRankEffect: '+10% DMG · +6% Area',
      },
      blast_fuse: {
        title: 'Quick-Fuse Primer',
        categoryLabel: 'Passive',
        newEffect: '+10% Weapon Area & +8% Cooldown Speed per rank.',
        rankEffect: '+10% Weapon Area & +8% Cooldown Speed.',
        shortNewEffect: '+10% Area · +8% CD',
        shortRankEffect: '+10% Area · +8% CD',
      },
      overclock_chip: {
        title: 'Overclock Chip',
        categoryLabel: 'Passive',
        newEffect: '+6% Crit Chance & +7% Cooldown Speed per rank.',
        rankEffect: '+6% Crit Chance & +7% Cooldown Speed.',
        shortNewEffect: '+6% Crit · +7% CD',
        shortRankEffect: '+6% Crit · +7% CD',
      },
      rubber_bumper: {
        title: 'Rubber Bumper',
        categoryLabel: 'Passive',
        newEffect: '+12% Projectile Speed & +8% Weapon Damage per rank.',
        rankEffect: '+12% Projectile Speed & +8% Weapon Damage.',
        shortNewEffect: '+12% Vel · +8% DMG',
        shortRankEffect: '+12% Vel · +8% DMG',
      },
      wing_battery: {
        title: 'Air-Cell Battery',
        categoryLabel: 'Passive',
        newEffect: '+10% Move Speed & +10% Weapon Range per rank.',
        rankEffect: '+10% Move Speed & +10% Weapon Range.',
        shortNewEffect: '+10% Spd · +10% Range',
        shortRankEffect: '+10% Spd · +10% Range',
      },
      brass_powder: {
        title: 'Brass Powder Keg',
        categoryLabel: 'Passive',
        newEffect: '+10% Weapon Damage & +5% Crit Chance per rank.',
        rankEffect: '+10% Weapon Damage & +5% Crit Chance.',
        shortNewEffect: '+10% DMG · +5% Crit',
        shortRankEffect: '+10% DMG · +5% Crit',
      },
      cluster_jackbox: {
        title: 'Jack-in-the-Box Barrage',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Bouncing spring-shells burst into mini cluster bombs and burn zones.',
        rankEffect: 'Evolved! Bouncing spring-shells burst into mini cluster bombs and burn zones.',
        shortNewEffect: 'Cluster bombs + fire',
        shortRankEffect: 'Cluster bombs + fire',
      },
      seismic_carpet: {
        title: 'Seismic Mine Ring',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Deploys a perimeter ring of high-yield mines leaving scorched ground.',
        rankEffect: 'Evolved! Deploys a perimeter ring of high-yield mines leaving scorched ground.',
        shortNewEffect: 'Mine ring + burn zones',
        shortRankEffect: 'Mine ring + burn zones',
      },
      tesla_overdrive: {
        title: 'Tesla Overdrive',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Rapid hyper-voltage arcs leap through whole squads ignoring walls.',
        rankEffect: 'Evolved! Rapid hyper-voltage arcs leap through whole squads ignoring walls.',
        shortNewEffect: 'Hyper chain lightning',
        shortRankEffect: 'Hyper chain lightning',
      },
      hyper_spinner: {
        title: 'Hyper-Bounce Chakram',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Fires blazing twin chakrams that ricochet rapidly between visible foes.',
        rankEffect: 'Evolved! Fires blazing twin chakrams that ricochet rapidly between visible foes.',
        shortNewEffect: 'Twin bouncing chakrams',
        shortRankEffect: 'Twin bouncing chakrams',
      },
      sky_squadron: {
        title: 'Ace Paperclip Wing',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Three orbiting air drones unleash rapid darts bypassing all cliffs.',
        rankEffect: 'Evolved! Three orbiting air drones unleash rapid darts bypassing all cliffs.',
        shortNewEffect: '3 cliff-skipping drones',
        shortRankEffect: '3 cliff-skipping drones',
      },
      party_broadside: {
        title: 'Grand Broadside',
        categoryLabel: 'Evolution',
        newEffect: 'Evolved! Wide roaring broadside volley of explosive brass flak pellets.',
        rankEffect: 'Evolved! Wide roaring broadside volley of explosive brass flak pellets.',
        shortNewEffect: 'Wide brass flak volley',
        shortRankEffect: 'Wide brass flak volley',
      },
      supply_drop: {
        title: 'Emergency Ration',
        categoryLabel: 'Supply',
        newEffect: 'All gear maxed! Restores 35% Max HP.',
        rankEffect: 'All gear maxed! Restores 35% Max HP.',
        shortNewEffect: 'Heal 35% Max HP',
        shortRankEffect: 'Heal 35% Max HP',
      },
      bonus_medals: {
        title: 'Bonus Medals',
        categoryLabel: 'Supply',
        newEffect: 'All gear maxed! Grants +15 Bonus Tactical Medals.',
        rankEffect: 'All gear maxed! Grants +15 Bonus Tactical Medals.',
        shortNewEffect: '+15 Bonus Medals',
        shortRankEffect: '+15 Bonus Medals',
      },
    },
    milestones: {
      first_deployment: {
        title: 'First Deployment',
        description: 'Survive 5 minutes in a single deployment.',
        shortDescription: 'Survive 5 min',
        rewardLabel: '+40 Tactical Medals',
      },
      field_scavenger: {
        title: 'Field Scavenger',
        description: 'Defeat 500 enemy units across all deployments.',
        shortDescription: '500 total kills',
        rewardLabel: '+50 Tactical Medals',
      },
      air_defense: {
        title: 'Air Defense',
        description: 'Defeat 3 bosses across all deployments.',
        shortDescription: 'Defeat 3 bosses',
        rewardLabel: '+65 Tactical Medals',
      },
      master_tactician: {
        title: 'Master Tactician',
        description: 'Evolve 3 weapons in combat across all deployments.',
        shortDescription: 'Evolve 3 weapons',
        rewardLabel: 'Map: Jungle Proving Ground',
      },
      blitz_victor: {
        title: 'Blitz Victor',
        description: 'Clear 3 five-minute Blitz operations.',
        shortDescription: '3× 5m Blitz clears',
        rewardLabel: '+80 Tactical Medals',
      },
      veteran_slayer: {
        title: 'Veteran Slayer',
        description: 'Defeat 3,500 enemy units across all deployments.',
        shortDescription: '3,500 total kills',
        rewardLabel: 'Operative: Capt. Triggerfinger',
      },
      threat_escalation: {
        title: 'Threat Escalation',
        description: 'Clear any operation with 2+ Threat Modifiers active.',
        shortDescription: 'Clear w/ 2+ Threats',
        rewardLabel: '+110 Tactical Medals',
      },
      ace_interceptor: {
        title: 'Ace Interceptor',
        description: 'Defeat 15 bosses across all deployments.',
        shortDescription: 'Defeat 15 bosses',
        rewardLabel: 'Map: Volcanic Test Crater',
      },
      iron_will: {
        title: 'Iron Will',
        description: 'Clear 2 fifteen-minute Full Operations.',
        shortDescription: '2× 15m Op clears',
        rewardLabel: 'Operative: Lt. Glitchbyte',
      },
      apex_commander: {
        title: 'Apex Commander',
        description: 'Clear 2 operations with all 3 Threat Modifiers active.',
        shortDescription: '2× 3-Threat clears',
        rewardLabel: '+200 Tactical Medals',
      },
      marathon_veteran: {
        title: 'Marathon Combatant',
        description: 'Log 1 hour of cumulative combat time across all runs.',
        shortDescription: '1h total playtime',
        rewardLabel: '+100 Tactical Medals',
      },
      ten_hour_legend: {
        title: 'Ten-Hour Legend',
        description: 'Log 10 hours of cumulative combat time across all runs.',
        shortDescription: '10h total playtime',
        rewardLabel: '+350 Tactical Medals',
      },
      medal_hoarder: {
        title: 'Quartermaster Vault',
        description: 'Bank 2,500 lifetime Tactical Medals including bonuses & Endless.',
        shortDescription: '2,500 banked medals',
        rewardLabel: '+120 Tactical Medals',
      },
      war_chest_magnate: {
        title: 'Golden War Chest',
        description: 'Bank 10,000 lifetime Tactical Medals across all deployments.',
        shortDescription: '10,000 banked medals',
        rewardLabel: '+300 Tactical Medals',
      },
      swarm_annihilator: {
        title: 'Swarm Annihilator',
        description: 'Defeat 15,000 enemy units across all deployments.',
        shortDescription: '15,000 total kills',
        rewardLabel: '+220 Tactical Medals',
      },
      boss_hunter_supreme: {
        title: 'Boss Hunter Supreme',
        description: 'Defeat 50 bosses across all deployments.',
        shortDescription: '50 boss kills',
        rewardLabel: '+260 Tactical Medals',
      },
      full_evolution_master: {
        title: 'Arsenal Ascendant',
        description: 'Reach a full 6/6 evolved weapon loadout in a single run.',
        shortDescription: '6/6 evolved loadout',
        rewardLabel: '+250 Tactical Medals',
      },
      theater_conqueror: {
        title: 'Theater Conqueror',
        description: 'Clear operations on 4 different map themes.',
        shortDescription: '4 map clears',
        rewardLabel: '+240 Tactical Medals',
      },
      roster_marshal: {
        title: 'Squadron Marshal',
        description: 'Clear operations with 5 different heroes.',
        shortDescription: '5 hero clears',
        rewardLabel: '+240 Tactical Medals',
      },
    },
  },
};

const WEAPON_TITLE_TO_ID: Record<string, UpgradeId> = {
  'Homing Micro-Missiles': 'homing_missiles',
  'Orbiting Isotope Orbs': 'isotope_orbs',
  'Tactical Mortar Shells': 'mortar_shells',
  'EMP Shockwave Pulse': 'emp_pulse',
  'Ricochet Gauss Slug': 'gauss_slug',
  'Deployable Sentry Turret': 'sentry_turret',
  'Spring-Loaded Mortar': 'spring_mortar',
  'Pop-Up Minefield': 'toy_minefield',
  'Static Arc Coil': 'static_coil',
  'Ricochet Toy Disc': 'ricochet_disc',
  'Paperclip Recon Drone': 'recon_drone',
  'Toy-Box Flak Cannon': 'confetti_flak',
  'Swarm Barrage': 'swarm_barrage',
  'Plasma Sawblades': 'plasma_sawblades',
  'Carpet Bombing': 'carpet_bombing',
  'Ion Storm Generator': 'ion_storm',
  'Railgun Lance': 'railgun_lance',
  'Autonomous Bastion': 'autonomous_bastion',
  'Jack-in-the-Box Barrage': 'cluster_jackbox',
  'Seismic Mine Ring': 'seismic_carpet',
  'Tesla Overdrive': 'tesla_overdrive',
  'Hyper-Bounce Chakram': 'hyper_spinner',
  'Ace Paperclip Wing': 'sky_squadron',
  'Grand Broadside': 'party_broadside',
  'Emergency Ration': 'supply_drop',
  'Bonus Medals': 'bonus_medals',
};

export function getTranslations(lang: LanguageCode) {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.fa;
}

export function getLocalizedUpgradeNameByEnglishTitle(
  englishTitle: string,
  lang: LanguageCode
): string {
  const id = WEAPON_TITLE_TO_ID[englishTitle];
  if (!id) return englishTitle;
  return getTranslations(lang).upgrades[id]?.title ?? englishTitle;
}

export function getLocalizedUpgradeOption(
  opt: UpgradeOption,
  lang: LanguageCode,
  compact = false
): {
  title: string;
  effect: string;
  categoryLabel: string;
  evolutionTitle?: string;
  partnerTitle?: string;
} {
  const tr = getTranslations(lang);
  const up = tr.upgrades[opt.id];
  const title = up ? up.title : opt.title;
  const effect = up
    ? opt.currentRank === 0
      ? compact
        ? (up.shortNewEffect ?? up.newEffect)
        : up.newEffect
      : compact
        ? (up.shortRankEffect ?? up.rankEffect)
        : up.rankEffect
    : opt.effect;
  const categoryLabel = up ? up.categoryLabel : opt.category;

  let evolutionTitle = opt.evolutionHint?.evolutionTitle;
  let partnerTitle = opt.evolutionHint?.partnerTitle;
  if (opt.evolutionHint) {
    evolutionTitle = tr.upgrades[opt.evolutionHint.evolutionId]?.title ?? evolutionTitle;
    partnerTitle = tr.upgrades[opt.evolutionHint.partnerId]?.title ?? partnerTitle;
  }

  return {
    title,
    effect,
    categoryLabel,
    evolutionTitle,
    partnerTitle,
  };
}

export function getLocalizedEventText(
  ev: { type: MapEventType; detail: string },
  lang: LanguageCode
): { label: string; detail: string } {
  const tr = getTranslations(lang).events[ev.type];
  if (!tr) {
    return { label: '', detail: ev.detail };
  }
  const match = ev.detail.match(/(\d+)/);
  const numStr = match ? match[1] : '0';
  if (ev.type === 'signal_relay') {
    const isCapturing = ev.detail.startsWith('Capturing');
    const template = isCapturing ? tr.capturing : tr.relay;
    return { label: tr.label, detail: template.replace('{n}', numStr) };
  }
  if (ev.type === 'supply_convoy') {
    return { label: tr.label, detail: tr.armor.replace('{n}', numStr) };
  }
  return { label: tr.label, detail: tr.blastZone };
}

export function formatLoc(template: string, value: string | number): string {
  return template.replace('{n}', String(value));
}
