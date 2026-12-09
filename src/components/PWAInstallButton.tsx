import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { InstallBrowserHint, usePWAInstall } from '../hooks/usePWAInstall';

function getInstallGuideCopy(browserHint: InstallBrowserHint): { title: string; steps: string } {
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
        title: 'Install Gridline Survivor',
        steps: 'Open your browser menu (⋮) and tap "Install app" or "Add to Home screen".',
      };
  }
}

export function PWAInstallButton() {
  const { isInstallable, isInstalled, browserHint, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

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

  const guide = getInstallGuideCopy(browserHint);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleClick}
        aria-expanded={!isInstallable ? showGuide : undefined}
        className="min-h-[36px] flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold text-xs border border-slate-700 hover:border-sky-400/60 active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>

      {showGuide && !isInstallable && (
        <div
          role="tooltip"
          className="absolute bottom-full left-0 sm:right-0 sm:left-auto mb-2 z-40 w-64 max-w-[calc(100vw-2rem)] rounded-xl bg-slate-950 border border-slate-700 p-3 text-left shadow-2xl"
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
              aria-label="Close install instructions"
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
