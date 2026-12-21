import {
  Check,
  Clock,
  Infinity as InfinityIcon,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { formatCountdownHMS, MAX_DAILY_ENERGY } from '../game/energy';
import { formatNumber } from '../i18n/format';
import { getTranslations, LanguageCode } from '../i18n/translations';

interface BatteryEnergyCellsProps {
  energy: number;
  maxEnergy?: number;
  size?: 'sm' | 'lg';
}

export function BatteryEnergyCells({
  energy,
  maxEnergy = MAX_DAILY_ENERGY,
  size = 'sm',
}: BatteryEnergyCellsProps) {
  const isLg = size === 'lg';
  const cellW = isLg ? 32 : 11;
  const cellH = isLg ? 42 : 16;
  const fillClass =
    energy <= 0
      ? 'bg-rose-500'
      : energy === 1
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  return (
    <span className={`inline-flex items-center ${isLg ? 'gap-2.5' : 'gap-0.5'}`} aria-hidden="true">
      {Array.from({ length: maxEnergy }).map((_, idx) => {
        const charged = idx < energy;
        return (
          <span
            key={idx}
            className="inline-flex flex-col items-center"
            style={{ width: cellW }}
          >
            {/* Battery positive terminal cap */}
            <span
              className={`rounded-t-[2px] border border-slate-950 ${
                charged ? fillClass : 'bg-slate-700'
              }`}
              style={{
                width: isLg ? 12 : 5,
                height: isLg ? 5 : 2.5,
              }}
            />
            {/* Battery body */}
            <span
              className={`relative w-full overflow-hidden rounded-[3px] border ${
                isLg ? 'border-2 rounded-md shadow-[0_3px_0_#090D16]' : 'border-[1.5px]'
              } ${
                charged
                  ? 'bg-slate-950 border-slate-950'
                  : 'bg-slate-950/90 border-slate-700/80'
              }`}
              style={{ height: cellH }}
            >
              {charged ? (
                <>
                  <span className={`block w-full h-full ${fillClass}`} />
                  <span
                    className={`absolute inset-x-0.5 top-0.5 rounded-sm bg-white/35 ${
                      isLg ? 'h-1.5' : 'h-[2px]'
                    }`}
                  />
                  {isLg && (
                    <Zap
                      className="w-4 h-4 text-slate-950/80 fill-current absolute inset-0 m-auto"
                      aria-hidden="true"
                    />
                  )}
                </>
              ) : (
                <span className="block w-full h-full bg-slate-900/80" />
              )}
            </span>
          </span>
        );
      })}
    </span>
  );
}

interface EnergyBadgeProps {
  energy: number;
  maxEnergy?: number;
  msUntilReset: number;
  language: LanguageCode;
  unlimitedEnergy?: boolean;
  showCountdown?: boolean;
  compactOnNarrow?: boolean;
  onClick?: () => void;
}

export function EnergyBadge({
  energy,
  maxEnergy = MAX_DAILY_ENERGY,
  msUntilReset,
  language,
  unlimitedEnergy = false,
  showCountdown = true,
  compactOnNarrow = false,
  onClick,
}: EnergyBadgeProps) {
  const tr = getTranslations(language);

  if (unlimitedEnergy) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${tr.energy.title}: ${tr.energy.unlimitedLabel}`}
        title={tr.shop.unlimitedTitle}
        className="min-h-[34px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-amber-400/75 bg-gradient-to-r from-amber-950/75 to-emerald-950/70 text-amber-200 hover:brightness-110 text-xs font-bold transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
      >
        <InfinityIcon className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
        <span className="text-[11px] font-bold leading-none">{tr.energy.unlimitedLabel}</span>
      </button>
    );
  }

  const isEmpty = energy <= 0;
  const isLow = energy === 1;
  const countText = `${formatNumber(energy, language)}/${formatNumber(maxEnergy, language)}`;
  const countdownText = formatCountdownHMS(msUntilReset, language);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${tr.energy.title}: ${countText}${
        energy < maxEnergy ? ` · ${tr.energy.nextRechargeIn} ${countdownText}` : ''
      }`}
      title={`${tr.energy.title} (${countText})`}
      className={`min-h-[34px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-xl border text-xs font-bold transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400 ${
        isEmpty
          ? 'bg-rose-950/75 border-rose-500/80 text-rose-200 hover:bg-rose-900/75'
          : isLow
            ? 'bg-amber-950/65 border-amber-400/75 text-amber-200 hover:bg-amber-900/65'
            : 'bg-slate-900/90 border-slate-700 text-emerald-300 hover:bg-slate-800'
      }`}
    >
      <BatteryEnergyCells energy={energy} maxEnergy={maxEnergy} size="sm" />
      <span dir="ltr" className="font-mono text-[11px] sm:text-xs font-bold tabular-nums leading-none">
        {countText}
      </span>
      {showCountdown && energy < maxEnergy && (
        <span
          dir="ltr"
          className={`${
            compactOnNarrow ? 'hidden min-[600px]:inline-flex' : 'inline-flex'
          } items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-slate-950/80 border border-slate-800 font-mono text-[9.5px] sm:text-[10px] font-semibold tabular-nums text-slate-300 leading-none`}
        >
          <Clock className="w-2.5 h-2.5 text-sky-400 shrink-0" aria-hidden="true" />
          <span>{countdownText}</span>
        </span>
      )}
    </button>
  );
}

interface OutOfEnergyModalProps {
  energy: number;
  maxEnergy?: number;
  msUntilReset: number;
  mockPurchasesCount: number;
  unlimitedEnergy?: boolean;
  language: LanguageCode;
  onRequestRefillPurchase: () => void;
  onClose: () => void;
}

export function OutOfEnergyModal({
  energy,
  maxEnergy = MAX_DAILY_ENERGY,
  msUntilReset,
  mockPurchasesCount,
  unlimitedEnergy = false,
  language,
  onRequestRefillPurchase,
  onClose,
}: OutOfEnergyModalProps) {
  const tr = getTranslations(language);
  const e = tr.energy;
  const isRtl = language === 'fa';
  const isDepleted = !unlimitedEnergy && energy <= 0;
  const isFull = unlimitedEnergy || energy >= maxEnergy;
  const countdownText = formatCountdownHMS(msUntilReset, language);
  const countText = `${formatNumber(energy, language)}/${formatNumber(maxEnergy, language)}`;

  return (
    <div
      className="setup-modal-safe absolute inset-0 z-40 flex items-center justify-center bg-slate-950/78"
      role="dialog"
      aria-modal="true"
      aria-labelledby="energy-modal-heading"
    >
      <section className="setup-modal-panel w-full max-w-md overflow-hidden rounded-2xl bg-slate-900 border-2 border-slate-700 p-3 sm:p-4 shadow-2xl flex flex-col gap-2.5">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="min-w-0">
            <h2
              id="energy-modal-heading"
              className={`text-base sm:text-lg font-bold leading-tight truncate ${
                unlimitedEnergy
                  ? 'text-amber-300'
                  : isDepleted
                    ? 'text-rose-300'
                    : 'text-emerald-300'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {unlimitedEnergy
                ? tr.shop.unlimitedTitle
                : isDepleted
                  ? e.squadNeedsRest
                  : e.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr.common.close}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95 transition-transform shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5">
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 flex flex-col items-center text-center gap-2">
            {unlimitedEnergy ? (
              <>
                <span className="flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400/20 border-2 border-amber-400/70 text-amber-300">
                  <InfinityIcon className="w-8 h-8" aria-hidden="true" />
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-xs font-bold">
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{tr.shop.owned}</span>
                </span>
                <p className="text-[11px] sm:text-xs text-slate-300 leading-snug max-w-xs">
                  {tr.shop.unlimitedActiveNote}
                </p>
              </>
            ) : (
              <>
                <BatteryEnergyCells energy={energy} maxEnergy={maxEnergy} size="lg" />
                <div className="flex items-center gap-2">
                  <span
                    dir="ltr"
                    className={`font-mono text-lg font-bold tabular-nums leading-none ${
                      isDepleted
                        ? 'text-rose-400'
                        : energy === 1
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                    }`}
                  >
                    {countText}
                  </span>
                  {isFull && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold">
                      {e.fullLabel}
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-slate-300 leading-snug max-w-xs">
                  {isDepleted ? e.squadNeedsRestDesc : e.dailyCostNote}
                </p>
              </>
            )}
          </div>

          {!isFull && (
            <div className="rounded-xl bg-slate-950/85 border border-sky-500/35 px-3 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Clock className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>{e.nextRechargeIn}</span>
              </div>
              <span
                dir="ltr"
                className="font-mono text-sm sm:text-base font-bold tabular-nums text-sky-300"
              >
                {countdownText}
              </span>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {!isFull && (
              <button
                type="button"
                onClick={onRequestRefillPurchase}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#090D16] active:translate-y-0.5 active:shadow-none transition-all duration-150 focus-visible:outline-2 focus-visible:outline-amber-300"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <Zap className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                <span>{e.refillBtn}</span>
                <span
                  dir="ltr"
                  className="px-1.5 py-0.5 rounded bg-slate-950/15 font-mono text-[10px] font-bold"
                >
                  {e.pricePreview}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] w-full rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 active:scale-[0.98] transition-transform"
            >
              {tr.common.close}
            </button>
          </div>

          <div className="flex items-start gap-1.5 text-[10px] text-slate-400 leading-snug">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {e.mockDisclaimer}
              {mockPurchasesCount > 0 && (
                <span className="ms-1 text-slate-500 font-mono tabular-nums">
                  ({isRtl ? 'تست‌ها' : 'Tests'}: {formatNumber(mockPurchasesCount, language)})
                </span>
              )}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
