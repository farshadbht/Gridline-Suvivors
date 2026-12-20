import type { LanguageCode } from './translations';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const;

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatNumber(value: string | number, lang: LanguageCode): string {
  return lang === 'fa' ? toPersianDigits(value) : String(value);
}

export function formatClock(totalSeconds: number, lang: LanguageCode): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return lang === 'fa' ? toPersianDigits(formatted) : formatted;
}

let fontsLoadPromise: Promise<void> | null = null;
let fontsReadyState = false;

export function areGameFontsReady(): boolean {
  return fontsReadyState;
}

/**
 * Explicitly loads bundled offline Lalezar & Vazirmatn faces and awaits document.fonts.ready
 * with safe guards and a timeout so older Android WebViews never stall.
 */
export function ensureGameFontsLoaded(): Promise<void> {
  if (fontsLoadPromise) return fontsLoadPromise;

  if (typeof document === 'undefined' || !('fonts' in document) || !document.fonts) {
    fontsReadyState = true;
    fontsLoadPromise = Promise.resolve();
    return fontsLoadPromise;
  }

  fontsLoadPromise = (async () => {
    const timeoutPromise = new Promise<void>((resolve) => {
      if (typeof window !== 'undefined') {
        window.setTimeout(resolve, 1500);
      } else {
        resolve();
      }
    });

    try {
      const loads = [
        document.fonts.load('400 24px "Lalezar"', 'Gridline شروع عملیات ۱'),
        document.fonts.load('400 14px "Vazirmatn"', 'متن ۱۲۳'),
        document.fonts.load('500 14px "Vazirmatn"', 'متن ۱۲۳'),
        document.fonts.load('700 14px "Vazirmatn"', 'متن ۱۲۳'),
      ];
      await Promise.race([
        Promise.allSettled(loads).then(() => document.fonts.ready),
        timeoutPromise,
      ]);
    } catch {
      // Fallback gracefully if FontFaceSet.load is restricted in WebView
    } finally {
      fontsReadyState = true;
    }
  })();

  return fontsLoadPromise;
}
