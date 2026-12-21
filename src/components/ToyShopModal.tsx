import { Check, Infinity as InfinityIcon, ShieldCheck, ShoppingBag, Sparkles, X, Zap } from 'lucide-react';
import type { CharacterId } from '../config/characters';
import { MAX_DAILY_ENERGY } from '../game/energy';
import {
  getSoldierThemeConfig,
  getSoldierThemePrice,
  ShopState,
  SOLDIER_THEMES,
  SoldierThemeId,
  UNLIMITED_PLAY_PRICE_EN,
  UNLIMITED_PLAY_PRICE_FA,
} from '../game/shop';
import { formatNumber } from '../i18n/format';
import { getTranslations, LanguageCode } from '../i18n/translations';
import { CharacterIcon } from './CharacterIcon';
import { BatteryEnergyCells } from './EnergyIndicator';

export type PendingPurchaseAction =
  | { kind: 'energy_refill' }
  | { kind: 'unlimited_play' }
  | { kind: 'soldier_theme'; themeId: SoldierThemeId };

interface ToyShopModalProps {
  shopState: ShopState;
  selectedCharacter: CharacterId;
  language: LanguageCode;
  onEquipTheme: (themeId: SoldierThemeId) => void;
  onRequestPurchase: (action: PendingPurchaseAction) => void;
  onClose: () => void;
}

export function ToyShopModal({
  shopState,
  selectedCharacter,
  language,
  onEquipTheme,
  onRequestPurchase,
  onClose,
}: ToyShopModalProps) {
  const tr = getTranslations(language);
  const sh = tr.shop;
  const unlimitedPrice = language === 'fa' ? UNLIMITED_PLAY_PRICE_FA : UNLIMITED_PLAY_PRICE_EN;

  return (
    <div
      className="setup-modal-safe absolute inset-0 z-40 flex items-center justify-center bg-slate-950/78"
      role="dialog"
      aria-modal="true"
      aria-labelledby="toy-shop-heading"
    >
      <section className="setup-modal-panel w-full max-w-3xl overflow-hidden rounded-2xl bg-slate-900 border-2 border-slate-700 px-3 py-2.5 sm:px-4 sm:py-3 shadow-2xl flex flex-col gap-2">
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/50 shrink-0">
              <ShoppingBag className="w-4 h-4 text-amber-300" aria-hidden="true" />
            </span>
            <h2
              id="toy-shop-heading"
              className="text-base sm:text-lg font-bold text-slate-50 leading-tight truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {sh.title}
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-[10px] font-bold whitespace-nowrap shrink-0">
              <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{sh.visualOnlyBadge}</span>
            </span>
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
          {/* One-Time Unlimited Play Unlock Card */}
          <div
            className={`rounded-xl border-2 p-2.5 sm:px-3.5 sm:py-2.5 flex flex-wrap items-center justify-between gap-2.5 ${
              shopState.unlimitedEnergy
                ? 'bg-gradient-to-r from-emerald-950/60 to-slate-950/90 border-emerald-400/70'
                : 'bg-gradient-to-r from-amber-950/50 via-slate-950/90 to-slate-950/90 border-amber-400/75'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`flex items-center justify-center w-10 h-10 rounded-xl border shrink-0 ${
                  shopState.unlimitedEnergy
                    ? 'bg-emerald-400/20 border-emerald-400/60 text-emerald-300'
                    : 'bg-amber-400/20 border-amber-400/65 text-amber-300'
                }`}
              >
                <InfinityIcon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div
                  className="text-sm font-bold text-slate-50 leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {sh.unlimitedTitle}
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  {shopState.unlimitedEnergy ? sh.unlimitedActiveNote : sh.unlimitedDesc}
                </p>
              </div>
            </div>

            {shopState.unlimitedEnergy ? (
              <span className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs font-bold whitespace-nowrap shrink-0">
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{sh.owned}</span>
              </span>
            ) : (
              <button
                type="button"
                dir="ltr"
                onClick={() => onRequestPurchase({ kind: 'unlimited_play' })}
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-mono text-xs font-bold border-2 border-slate-950 shadow-[0_3px_0_#090D16] active:translate-y-0.5 active:shadow-none transition-all whitespace-nowrap shrink-0"
              >
                <Zap className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>{unlimitedPrice}</span>
              </button>
            )}
          </div>

          {/* Cosmetic Plastic Soldier Themes */}
          <div>
            <div className="flex items-center gap-1.5 mb-1.5 px-0.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <h3
                className="text-xs font-bold text-slate-200"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {sh.colorsSection}
              </h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SOLDIER_THEMES.map((theme) => {
                const isOwned = shopState.ownedThemes.includes(theme.id);
                const isEquipped = shopState.equippedTheme === theme.id;
                const themeLoc = sh.themes[theme.id];
                const priceLabel = getSoldierThemePrice(theme.id, language);

                return (
                  <div
                    key={theme.id}
                    className={`rounded-xl bg-gradient-to-b ${theme.cardGradientClass} border-2 ${
                      isEquipped ? 'border-sky-400 shadow-[0_0_0_1px_rgba(56,189,248,0.45)]' : theme.cardBorderClass
                    } p-2 flex flex-col justify-between gap-2`}
                  >
                    <div className="flex flex-col items-center text-center gap-1">
                      <div className="relative flex items-center justify-center w-full py-1.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
                        <div style={{ filter: theme.iconFilter }}>
                          <CharacterIcon id={selectedCharacter} className="w-10 h-10" />
                        </div>
                        <span
                          className="absolute top-1 end-1 w-3.5 h-3.5 rounded-full border border-slate-950 shadow-sm"
                          style={{
                            background: `linear-gradient(135deg, ${theme.swatchHex} 50%, ${theme.swatchSecondaryHex} 50%)`,
                          }}
                          aria-hidden="true"
                        />
                      </div>

                      <div
                        className="text-xs font-bold text-slate-100 leading-tight"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {themeLoc.name}
                      </div>
                      <p className="text-[10px] text-slate-400 leading-tight">{themeLoc.desc}</p>
                    </div>

                    {isEquipped ? (
                      <span className="min-h-[32px] w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-200 text-[11px] font-bold">
                        <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{sh.equipped}</span>
                      </span>
                    ) : isOwned ? (
                      <button
                        type="button"
                        onClick={() => onEquipTheme(theme.id)}
                        className="min-h-[32px] w-full rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-bold border border-slate-600 active:scale-95 transition-all"
                      >
                        {sh.equip}
                      </button>
                    ) : (
                      <button
                        type="button"
                        dir="ltr"
                        onClick={() =>
                          onRequestPurchase({ kind: 'soldier_theme', themeId: theme.id })
                        }
                        className="min-h-[32px] w-full rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-mono text-[10px] font-bold border border-slate-950 shadow-[0_2px_0_#090D16] active:translate-y-0.5 active:shadow-none transition-all whitespace-nowrap px-1"
                      >
                        {priceLabel}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Offline Preview Notice */}
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 px-0.5">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span>{tr.energy.mockDisclaimer}</span>
          </div>
        </div>
      </section>
    </div>
  );
}

interface MockPurchaseConfirmModalProps {
  action: PendingPurchaseAction;
  selectedCharacter: CharacterId;
  language: LanguageCode;
  onSimulatePurchase: (action: PendingPurchaseAction) => void;
  onClose: () => void;
}

export function MockPurchaseConfirmModal({
  action,
  selectedCharacter,
  language,
  onSimulatePurchase,
  onClose,
}: MockPurchaseConfirmModalProps) {
  const tr = getTranslations(language);
  const sh = tr.shop;
  const e = tr.energy;

  let title = e.packTitle;
  let subtitle = e.storePreviewSubtitle;
  let priceLabel = e.pricePreview;
  let isVisualOnly = false;
  let themeCfg = null;

  if (action.kind === 'unlimited_play') {
    title = sh.unlimitedTitle;
    subtitle = sh.unlimitedDesc;
    priceLabel = language === 'fa' ? UNLIMITED_PLAY_PRICE_FA : UNLIMITED_PLAY_PRICE_EN;
  } else if (action.kind === 'soldier_theme') {
    themeCfg = getSoldierThemeConfig(action.themeId);
    title = sh.themes[action.themeId].name;
    subtitle = sh.themes[action.themeId].desc;
    priceLabel = getSoldierThemePrice(action.themeId, language);
    isVisualOnly = true;
  }

  return (
    <div
      className="setup-modal-safe absolute inset-0 z-50 flex items-center justify-center bg-slate-950/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mock-purchase-heading"
    >
      <section className="setup-modal-panel w-full max-w-sm overflow-hidden rounded-2xl bg-slate-900 border-2 border-amber-400/80 p-3.5 shadow-2xl flex flex-col gap-3">
        <div className="shrink-0 flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
          <div className="min-w-0">
            <h2
              id="mock-purchase-heading"
              className="text-base font-bold text-amber-300 leading-tight truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {sh.confirmTitle}
            </h2>
            <p className="text-[10px] text-slate-400 truncate">{sh.confirmSubtitle}</p>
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

        <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3 flex flex-col items-center text-center gap-2">
          {action.kind === 'energy_refill' ? (
            <>
              <BatteryEnergyCells energy={MAX_DAILY_ENERGY} maxEnergy={MAX_DAILY_ENERGY} size="lg" />
              <span dir="ltr" className="font-mono text-xs font-bold text-emerald-300">
                {formatNumber(MAX_DAILY_ENERGY, language)}/{formatNumber(MAX_DAILY_ENERGY, language)} ·{' '}
                {e.fullLabel}
              </span>
            </>
          ) : action.kind === 'unlimited_play' ? (
            <span className="flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-400/20 border-2 border-amber-400/70 text-amber-300">
              <InfinityIcon className="w-7 h-7" aria-hidden="true" />
            </span>
          ) : themeCfg ? (
            <div
              className={`flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-b ${themeCfg.cardGradientClass} border-2 ${themeCfg.cardBorderClass}`}
            >
              <div style={{ filter: themeCfg.iconFilter }}>
                <CharacterIcon id={selectedCharacter} className="w-12 h-12" />
              </div>
            </div>
          ) : null}

          <div>
            <div
              className="text-sm font-bold text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {title}
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span
              dir="ltr"
              className="px-2.5 py-0.5 rounded-lg bg-slate-900 border border-amber-400/60 font-mono text-xs font-bold text-amber-300"
            >
              {priceLabel}
            </span>
            {isVisualOnly && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-[10px] font-bold">
                {sh.visualOnlyBadge}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-start gap-1.5 text-[10px] text-slate-400 leading-snug">
          <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{e.mockDisclaimer}</span>
        </div>

        <button
          type="button"
          onClick={() => onSimulatePurchase(action)}
          className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#090D16] active:translate-y-0.5 active:shadow-none transition-all focus-visible:outline-2 focus-visible:outline-emerald-300"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <Zap className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
          <span>{e.simulatePurchaseBtn}</span>
        </button>
      </section>
    </div>
  );
}
