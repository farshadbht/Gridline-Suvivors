import type { LanguageCode } from '../i18n/translations';

export const SHOP_STORAGE_KEY = 'gridline_survivor_shop_v1';

export type SoldierThemeId =
  | 'classic_green'
  | 'desert_tan'
  | 'retro_blue'
  | 'golden_collector';

export interface SoldierThemeConfig {
  id: SoldierThemeId;
  isDefault: boolean;
  priceFa: string;
  priceEn: string;
  swatchHex: string;
  swatchSecondaryHex: string;
  cardBorderClass: string;
  cardGradientClass: string;
  badgeClass: string;
  iconFilter: string;
}

export const SOLDIER_THEMES: readonly SoldierThemeConfig[] = [
  {
    id: 'classic_green',
    isDefault: true,
    priceFa: 'رایگان',
    priceEn: 'Free',
    swatchHex: '#4ADE80',
    swatchSecondaryHex: '#15803D',
    cardBorderClass: 'border-slate-800',
    cardGradientClass: 'from-emerald-950/25 to-slate-950/80',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/45',
    iconFilter: 'none',
  },
  {
    id: 'desert_tan',
    isDefault: false,
    priceFa: '$0.99 — پیش‌نمایش',
    priceEn: '$0.99 — Preview',
    swatchHex: '#E0B97A',
    swatchSecondaryHex: '#92652E',
    cardBorderClass: 'border-amber-300/65',
    cardGradientClass: 'from-amber-950/45 to-stone-950/85',
    badgeClass: 'bg-amber-400/15 text-amber-200 border-amber-300/50',
    iconFilter: 'sepia(0.42) saturate(1.15) brightness(1.03)',
  },
  {
    id: 'retro_blue',
    isDefault: false,
    priceFa: '$0.99 — پیش‌نمایش',
    priceEn: '$0.99 — Preview',
    swatchHex: '#38BDF8',
    swatchSecondaryHex: '#1D4ED8',
    cardBorderClass: 'border-sky-400/70',
    cardGradientClass: 'from-sky-950/50 to-slate-950/85',
    badgeClass: 'bg-sky-400/15 text-sky-200 border-sky-400/50',
    iconFilter: 'hue-rotate(155deg) saturate(1.08)',
  },
  {
    id: 'golden_collector',
    isDefault: false,
    priceFa: '$1.49 — پیش‌نمایش',
    priceEn: '$1.49 — Preview',
    swatchHex: '#FACC15',
    swatchSecondaryHex: '#B45309',
    cardBorderClass: 'border-yellow-400/80',
    cardGradientClass: 'from-yellow-950/50 to-slate-950/85',
    badgeClass: 'bg-yellow-400/20 text-yellow-200 border-yellow-400/65',
    iconFilter: 'sepia(0.75) saturate(1.85) hue-rotate(6deg) brightness(1.08)',
  },
];

export const UNLIMITED_PLAY_PRICE_FA = '$1.99 — پیش‌نمایش';
export const UNLIMITED_PLAY_PRICE_EN = '$1.99 — Preview';

export function getSoldierThemeConfig(id: SoldierThemeId): SoldierThemeConfig {
  return SOLDIER_THEMES.find((t) => t.id === id) ?? SOLDIER_THEMES[0];
}

export function getSoldierThemePrice(id: SoldierThemeId, lang: LanguageCode): string {
  const cfg = getSoldierThemeConfig(id);
  return lang === 'fa' ? cfg.priceFa : cfg.priceEn;
}

export interface ShopState {
  ownedThemes: SoldierThemeId[];
  equippedTheme: SoldierThemeId;
  unlimitedEnergy: boolean;
}

const VALID_THEME_IDS = new Set<string>(SOLDIER_THEMES.map((t) => t.id));

export function createDefaultShopState(): ShopState {
  return {
    ownedThemes: ['classic_green'],
    equippedTheme: 'classic_green',
    unlimitedEnergy: false,
  };
}

export function saveShopState(state: ShopState): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors gracefully in restricted WebViews
  }
}

export function loadShopState(): ShopState {
  const fallback = createDefaultShopState();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(SHOP_STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<ShopState> | null;
    if (!parsed || typeof parsed !== 'object') {
      return fallback;
    }
    const ownedSet = new Set<SoldierThemeId>(['classic_green']);
    if (Array.isArray(parsed.ownedThemes)) {
      for (const item of parsed.ownedThemes) {
        if (typeof item === 'string' && VALID_THEME_IDS.has(item)) {
          ownedSet.add(item as SoldierThemeId);
        }
      }
    }
    const rawEquipped =
      typeof parsed.equippedTheme === 'string' && VALID_THEME_IDS.has(parsed.equippedTheme)
        ? (parsed.equippedTheme as SoldierThemeId)
        : 'classic_green';
    const equippedTheme: SoldierThemeId = ownedSet.has(rawEquipped)
      ? rawEquipped
      : 'classic_green';
    return {
      ownedThemes: Array.from(ownedSet),
      equippedTheme,
      unlimitedEnergy: Boolean(parsed.unlimitedEnergy),
    };
  } catch {
    return fallback;
  }
}

export function purchaseSoldierTheme(state: ShopState, themeId: SoldierThemeId): ShopState {
  const ownedSet = new Set<SoldierThemeId>(state.ownedThemes);
  ownedSet.add('classic_green');
  ownedSet.add(themeId);
  const next: ShopState = {
    ownedThemes: Array.from(ownedSet),
    equippedTheme: themeId,
    unlimitedEnergy: state.unlimitedEnergy,
  };
  saveShopState(next);
  return next;
}

export function equipSoldierTheme(state: ShopState, themeId: SoldierThemeId): ShopState {
  if (!state.ownedThemes.includes(themeId)) {
    return state;
  }
  const next: ShopState = {
    ownedThemes: [...state.ownedThemes],
    equippedTheme: themeId,
    unlimitedEnergy: state.unlimitedEnergy,
  };
  saveShopState(next);
  return next;
}

export function unlockUnlimitedPlay(state: ShopState): ShopState {
  const next: ShopState = {
    ownedThemes: [...state.ownedThemes],
    equippedTheme: state.equippedTheme,
    unlimitedEnergy: true,
  };
  saveShopState(next);
  return next;
}

export function resetShopStateForTest(): ShopState {
  const next = createDefaultShopState();
  saveShopState(next);
  return next;
}
