import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { InstallBrowserHint, usePWAInstall } from '../hooks/usePWAInstall';
import { DEFAULT_LANGUAGE, getTranslations, LanguageCode } from '../i18n/translations';

interface PWAInstallButtonProps {
  language?: LanguageCode;
}

function getInstallGuideCopy(
  browserHint: InstallBrowserHint,
  lang: LanguageCode
): { title: string; steps: string } {
  const tr = getTranslations(lang);
  if (lang === 'fa') {
    switch (browserHint) {
      case 'huawei':
        return {
          title: 'نصب در مرورگر هواوی',
          steps: 'منوی مرورگر (⋮) را باز کنید و گزینه «Add to Home screen» را برای اجرای تمام‌صفحه آفلاین بزنید.',
        };
      case 'ios':
        return {
          title: 'نصب در آیفون و آیپد',
          steps: `${tr.pwa.iosStep1} ${tr.pwa.iosStep2}`,
        };
      case 'samsung':
        return {
          title: 'نصب در مرورگر سامسونگ',
          steps: 'آیکون نصب در نوار آدرس را بزنید یا از منوی (≡) گزینه «Add page to» ← «Home screen» را انتخاب کنید.',
        };
      default:
        return {
          title: tr.pwa.installGuideTitle,
          steps: `${tr.pwa.androidStep1} ${tr.pwa.androidStep2}`,
        };
    }
  }

  switch (browserHint) {
    case 'huawei':
      return {
        title: 'Install in Huawei Browser',
        steps: 'Tap Menu (⋮) and choose "Add to Home screen" for fullscreen offline play.',
      };
    case 'ios':
      return {
        title: 'Install on iPhone / iPad',
        steps: 'Tap Share in Safari, then select "Add to Home Screen".',
      };
    case 'samsung':
      return {
        title: 'Install in Samsung Internet',
        steps: 'Tap the install icon in the address bar or Menu (≡) → "Add page to" → "Home screen".',
      };
    default:
      return {
        title: 'Install Gridline: بازی اکشن بقا',
        steps: 'Open your browser menu (⋮) and tap "Install app" or "Add to Home screen".',
      };
  }
}

export function PWAInstallButton({ language = DEFAULT_LANGUAGE }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, browserHint, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tr = getTranslations(language);

  useEffect(() => {
    if (!showGuide) return;
    const handleOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowGuide(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [showGuide]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      setShowGuide(false);
      return;
    }
    setShowGuide((prev) => !prev);
  };

  const guide = getInstallGuideCopy(browserHint, language);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleClick}
        aria-expanded={!isInstallable ? showGuide : undefined}
        className="min-h-[36px] flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold text-xs border border-slate-700 hover:border-sky-400/60 active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{tr.pwa.installBtn}</span>
      </button>

      {showGuide && !isInstallable && (
        <div
          role="tooltip"
          className="absolute bottom-full start-0 sm:end-0 sm:start-auto mb-2 z-40 w-64 max-w-[calc(100vw-2rem)] rounded-xl bg-slate-950 border border-slate-700 p-3 text-start shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div
              className="text-xs font-bold text-slate-100 leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {guide.title}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label={tr.common.close}
              className="text-slate-400 hover:text-slate-100 p-0.5 -m-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-300 leading-snug">{guide.steps}</p>
        </div>
      )}
    </div>
  );
}
