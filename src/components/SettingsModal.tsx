import { useState } from 'react';
import {
  Check,
  FileText,
  Gauge,
  Globe,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Volume2,
  VolumeX,
  Zap,
  ZoomOut,
} from 'lucide-react';
import {
  CAMERA_ZOOM_LEVELS,
  GameSettings,
  getCameraZoomLabel,
  PerformanceMode,
} from '../game/meta';
import { CameraZoomLevel } from '../game/types';
import { formatNumber } from '../i18n/format';
import { getTranslations, LanguageCode } from '../i18n/translations';
import { BatteryEnergyCells } from './EnergyIndicator';

interface SettingsModalProps {
  settings: GameSettings;
  inActiveRun?: boolean;
  energy?: number;
  maxEnergy?: number;
  unlimitedEnergy?: boolean;
  onRefillEnergyTest?: () => void;
  onResetTestPurchases?: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetSaveData: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  inActiveRun = false,
  energy = 3,
  maxEnergy = 3,
  unlimitedEnergy = false,
  onRefillEnergyTest,
  onResetTestPurchases,
  onUpdateSettings,
  onResetSaveData,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [energyRefilledDone, setEnergyRefilledDone] = useState(false);
  const [shopResetDone, setShopResetDone] = useState(false);

  const lang = settings.language;
  const tr = getTranslations(lang);
  const s = tr.settings;
  const pctSign = lang === 'fa' ? '٪' : '%';
  const zoomMult = lang === 'fa' ? '×' : 'x';

  const perfOptions: Array<{
    id: PerformanceMode;
    shortLabel: string;
    label: string;
    detail: string;
  }> = [
    {
      id: 'auto',
      shortLabel: s.perfAuto,
      label: lang === 'fa' ? `${s.perfAuto} (<۴۵ FPS)` : 'Auto (<45 FPS)',
      detail:
        lang === 'fa'
          ? 'کاهش خودکار ذرات و دود هنگام افت نرخ فریم زیر ۴۵ روی موبایل'
          : 'Dynamically throttles extra sparks & smoke below 45 FPS',
    },
    {
      id: 'quality',
      shortLabel: s.perfQuality,
      label: s.perfQuality,
      detail:
        lang === 'fa'
          ? 'نمایش کامل تمام ذرات، اعداد آسیب و رد دود'
          : 'Always render full particles, damage numbers & smoke trails',
    },
    {
      id: 'saver',
      shortLabel: s.perfSaver,
      label: s.perfSaver,
      detail:
        lang === 'fa'
          ? 'افکت‌های سبک‌تر برای بیشترین نرمی ۶۰ فریم و مصرف باتری کمتر'
          : 'Keep reduced FX active for maximum framerate & battery life',
    },
  ];

  const activePerf = perfOptions.find((opt) => opt.id === settings.performanceMode);

  const handleConfirmReset = () => {
    if (inActiveRun) return;
    onResetSaveData();
    setConfirmReset(false);
    setResetDone(true);
  };

  const handleRefillEnergyClick = () => {
    if (!onRefillEnergyTest) return;
    onRefillEnergyTest();
    setEnergyRefilledDone(true);
    window.setTimeout(() => setEnergyRefilledDone(false), 1800);
  };

  const handleResetShopClick = () => {
    if (!onResetTestPurchases) return;
    onResetTestPurchases();
    setShopResetDone(true);
    window.setTimeout(() => setShopResetDone(false), 1800);
  };

  return (
    <div
      className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3.5 bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-heading"
    >
      <section className="w-full max-w-2xl max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 border-slate-700 p-2.5 sm:p-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="settings-heading"
                className="text-lg sm:text-xl font-bold text-slate-50 leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {s.title}
              </h2>
              {!settings.compactDescriptions && (
                <p className="text-[11px] text-slate-400">{s.subtitle}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs sm:text-sm border border-slate-600 active:scale-95 transition-transform duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {tr.common.close}
          </button>
        </div>

        {/* Language Toggle Card */}
        <div className="mt-2.5 rounded-xl bg-slate-950/80 border border-sky-500/40 p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h3
                className="text-xs font-bold text-slate-100"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {s.languageTitle}
              </h3>
              <p className="text-[10px] text-slate-400 leading-snug">{s.languageDesc}</p>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 shrink-0"
            role="radiogroup"
            aria-label={s.languageTitle}
          >
            {(
              [
                { code: 'fa' as LanguageCode, label: s.languageFa },
                { code: 'en' as LanguageCode, label: s.languageEn },
              ] as const
            ).map((opt) => {
              const active = settings.language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdateSettings({ language: opt.code })}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-bold transition-colors duration-150 whitespace-nowrap ${
                    active
                      ? 'bg-sky-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Less Descriptions / Compact Mode Checkbox */}
        <label className="mt-2 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-sky-500/40 p-2.5 sm:px-3 sm:py-2 flex items-center justify-between gap-2.5 cursor-pointer transition-colors">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div
                className="text-xs font-bold text-slate-100"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {s.compactDescriptionsTitle}
              </div>
              {!settings.compactDescriptions && (
                <p className="text-[10px] text-slate-400 leading-snug">
                  {s.compactDescriptionsDesc}
                </p>
              )}
            </div>
          </div>

          <input
            type="checkbox"
            checked={settings.compactDescriptions}
            onChange={(e) => onUpdateSettings({ compactDescriptions: e.target.checked })}
            aria-label={s.compactDescriptionsTitle}
            className="w-5 h-5 rounded accent-sky-400 cursor-pointer shrink-0"
          />
        </label>

        <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {/* Audio & Haptics */}
          <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3
                className="text-xs font-bold uppercase tracking-wider text-slate-200"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {lang === 'fa' ? 'صدا و بازخورد' : 'Audio & Feedback'}
              </h3>
              <button
                type="button"
                onClick={() => onUpdateSettings({ muted: !settings.muted })}
                aria-pressed={!settings.muted}
                className={`min-h-[34px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                  !settings.muted
                    ? 'bg-slate-800 border-sky-400/70 text-slate-100 hover:bg-slate-700'
                    : 'bg-slate-900 border-rose-500/60 text-rose-300 hover:bg-slate-800'
                }`}
              >
                {settings.muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {settings.muted
                    ? lang === 'fa'
                      ? 'بی‌صدا'
                      : 'Muted'
                    : lang === 'fa'
                      ? 'صدا روشن'
                      : 'Audio On'}
                </span>
              </button>
            </div>

            {/* Master Volume */}
            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">{s.masterVolume}</span>
                <span className="font-mono font-bold tabular-nums text-sky-300" dir="ltr">
                  {settings.muted
                    ? `0${pctSign}`
                    : `${Math.round(settings.masterVolume * 100)}${pctSign}`}
                </span>
              </div>
              <input
                type="range"
                dir="ltr"
                min={0}
                max={100}
                step={5}
                value={Math.round(settings.masterVolume * 100)}
                disabled={settings.muted}
                onChange={(e) =>
                  onUpdateSettings({ masterVolume: Number(e.target.value) / 100 })
                }
                aria-label={s.masterVolume}
                className="w-full h-2 accent-sky-400 cursor-pointer disabled:opacity-45"
              />
            </label>

            {/* SFX Volume */}
            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">{s.sfxVolume}</span>
                <span className="font-mono font-bold tabular-nums text-sky-300" dir="ltr">
                  {settings.muted
                    ? `0${pctSign}`
                    : `${Math.round(settings.sfxVolume * 100)}${pctSign}`}
                </span>
              </div>
              <input
                type="range"
                dir="ltr"
                min={0}
                max={100}
                step={5}
                value={Math.round(settings.sfxVolume * 100)}
                disabled={settings.muted}
                onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
                aria-label={s.sfxVolume}
                className="w-full h-2 accent-sky-400 cursor-pointer disabled:opacity-45"
              />
            </label>

            {/* Music Volume */}
            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">{s.musicVolume}</span>
                <span className="font-mono font-bold tabular-nums text-sky-300" dir="ltr">
                  {settings.muted
                    ? `0${pctSign}`
                    : `${Math.round(settings.musicVolume * 100)}${pctSign}`}
                </span>
              </div>
              <input
                type="range"
                dir="ltr"
                min={0}
                max={100}
                step={5}
                value={Math.round(settings.musicVolume * 100)}
                disabled={settings.muted}
                onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
                aria-label={s.musicVolume}
                className="w-full h-2 accent-sky-400 cursor-pointer disabled:opacity-45"
              />
            </label>

            {/* Haptics Toggle */}
            <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Smartphone
                  className={`w-4 h-4 shrink-0 ${
                    settings.hapticsEnabled ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-200">{s.haptics}</div>
                  <div className="text-[10px] text-slate-400 truncate">{s.hapticsDesc}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
                aria-pressed={settings.hapticsEnabled}
                className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-bold transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  settings.hapticsEnabled
                    ? 'bg-emerald-950/80 border-emerald-400/75 text-emerald-200 hover:bg-emerald-900/70'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {settings.hapticsEnabled ? tr.common.on : tr.common.off}
              </button>
            </div>
          </div>

          {/* Display & Performance */}
          <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 flex flex-col gap-2.5">
            {/* Camera Zoom */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5">
                  <ZoomOut className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                  <h3
                    className="text-xs font-bold uppercase tracking-wider text-slate-200"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {s.cameraZoom}
                  </h3>
                </div>
                <span className="font-mono text-[11px] font-bold tabular-nums text-sky-400">
                  {settings.cameraZoom}
                  {zoomMult} · {getCameraZoomLabel(settings.cameraZoom, lang)}
                </span>
              </div>

              <div
                className="grid grid-cols-3 gap-1.5"
                role="radiogroup"
                aria-label={s.cameraZoom}
              >
                {CAMERA_ZOOM_LEVELS.map((z: CameraZoomLevel) => {
                  const active = settings.cameraZoom === z;
                  return (
                    <button
                      key={z}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onUpdateSettings({ cameraZoom: z })}
                      className={`min-h-[38px] px-2 py-1 rounded-lg font-mono text-xs font-bold tabular-nums border transition-colors duration-150 whitespace-nowrap ${
                        active
                          ? 'bg-sky-400 text-slate-950 border-slate-950 shadow-sm'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {z}
                      {zoomMult} {getCameraZoomLabel(z, lang)}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[10px] text-slate-400 leading-snug">{s.cameraZoomDesc}</p>
            </div>

            {/* Performance / FPS Governor */}
            <div className="pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                  <h3
                    className="text-xs font-bold uppercase tracking-wider text-slate-200"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {s.performanceGovernor}
                  </h3>
                </div>
                <span className="font-mono text-[10px] font-bold text-amber-300">
                  {activePerf?.label}
                </span>
              </div>

              <div
                className="grid grid-cols-3 gap-1.5"
                role="radiogroup"
                aria-label={s.performanceGovernor}
              >
                {perfOptions.map((opt) => {
                  const active = settings.performanceMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onUpdateSettings({ performanceMode: opt.id })}
                      className={`min-h-[38px] px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors duration-150 whitespace-nowrap ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-slate-950 shadow-sm'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>

              <p className="mt-1.5 text-[10px] text-slate-400 leading-snug">
                {activePerf?.detail}
              </p>
            </div>
          </div>
        </div>

        {/* Daily Energy Test Refill */}
        {onRefillEnergyTest && (
          <div className="mt-2.5 rounded-xl bg-slate-950/75 border border-emerald-500/30 p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <BatteryEnergyCells energy={energy} maxEnergy={maxEnergy} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3
                    className="text-xs font-bold uppercase tracking-wider text-slate-200"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tr.energy.testRefillTitle}
                  </h3>
                  <span
                    dir="ltr"
                    className={`font-mono text-[11px] font-bold tabular-nums ${
                      unlimitedEnergy ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {unlimitedEnergy
                      ? `∞ ${tr.energy.unlimitedLabel}`
                      : `${formatNumber(energy, lang)}/${formatNumber(maxEnergy, lang)}`}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">{tr.energy.testRefillDesc}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {onResetTestPurchases && (
                <button
                  type="button"
                  onClick={handleResetShopClick}
                  className={`min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors duration-150 whitespace-nowrap active:scale-95 ${
                    shopResetDone
                      ? 'bg-emerald-950/80 border-emerald-400/75 text-emerald-200'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  {shopResetDone ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                      <span>{tr.shop.resetTestDone}</span>
                    </>
                  ) : (
                    <span>{tr.shop.resetTestBtn}</span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleRefillEnergyClick}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors duration-150 whitespace-nowrap active:scale-95 ${
                  energyRefilledDone
                    ? 'bg-emerald-950/80 border-emerald-400/75 text-emerald-200'
                    : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-400/60'
                }`}
              >
                {energyRefilledDone ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>{tr.energy.testRefillDone}</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                    <span>{tr.energy.testRefillBtn}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Save Data Management */}
        <div className="mt-2.5 rounded-xl bg-slate-950/75 border border-slate-800 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3
                className="text-xs font-bold uppercase tracking-wider text-slate-200"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {s.saveManagement}
              </h3>
              <p className="text-[11px] text-slate-400">
                {inActiveRun
                  ? lang === 'fa'
                    ? 'برای پاک‌سازی ذخیره ابتدا به مرکز فرماندهی برگردید.'
                    : 'Return to the Main Hub before erasing progression data.'
                  : resetDone
                    ? lang === 'fa'
                      ? 'اطلاعات پیشرفت پاک شد. تنظیمات صدا و زبان حفظ گردید.'
                      : 'Progression save data cleared. Audio, display & language settings kept.'
                    : s.resetConfirmDesc}
              </p>
            </div>

            {resetDone ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 text-xs font-semibold whitespace-nowrap">
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{lang === 'fa' ? 'بازنشانی انجام شد' : 'Save Reset Complete'}</span>
              </span>
            ) : !confirmReset ? (
              <button
                type="button"
                disabled={inActiveRun}
                onClick={() => setConfirmReset(true)}
                className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-bold transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  inActiveRun
                    ? 'bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed'
                    : 'bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border-rose-500/60'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{s.resetProgress}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-600 whitespace-nowrap"
                >
                  {s.cancel}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 text-xs font-bold border border-slate-950 whitespace-nowrap"
                >
                  {s.confirmReset}
                </button>
              </div>
            )}
          </div>
        </div>

        {!inActiveRun && (
          <footer className="mt-2.5 pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-1.5 text-[10px] sm:text-[11px] text-slate-400">
            <span className="font-mono uppercase tracking-wider text-slate-500">
              {s.creditsHeading}
            </span>
            <span>
              <strong className="font-semibold text-slate-200">{tr.common.createdByLine}</strong>
              <span className="mx-1.5 text-slate-600">·</span>
              <span>{s.creditsSub}</span>
            </span>
          </footer>
        )}
      </section>
    </div>
  );
}
