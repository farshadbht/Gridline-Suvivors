import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallBrowserHint = 'huawei' | 'ios' | 'samsung' | 'chromium';

export function isPackagedNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as { Capacitor?: unknown; cordova?: unknown };
  const proto = window.location?.protocol ?? '';
  const ua = window.navigator.userAgent.toLowerCase();
  const isAndroidWebView = /; wv\)/.test(ua) && /android/.test(ua);
  return (
    Boolean(win.Capacitor || win.cordova) ||
    proto === 'file:' ||
    proto === 'capacitor:' ||
    proto === 'app:' ||
    document.referrer.startsWith('android-app://') ||
    isAndroidWebView
  );
}

function detectInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    isPackagedNativeApp() ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function detectBrowserHint(): InstallBrowserHint {
  if (typeof window === 'undefined') return 'chromium';
  const ua = window.navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/huaweibrowser|hmscore|petalbrowser/.test(ua)) return 'huawei';
  if (/samsungbrowser/.test(ua)) return 'samsung';
  return 'chromium';
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(detectInstalled);
  const [browserHint, setBrowserHint] = useState<InstallBrowserHint>(detectBrowserHint);

  useEffect(() => {
    setIsInstalled(detectInstalled());
    setBrowserHint(detectBrowserHint());

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const fullscreenQuery = window.matchMedia('(display-mode: fullscreen)');
    const handleDisplayChange = () => {
      setIsInstalled(detectInstalled());
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    if (typeof standaloneQuery.addEventListener === 'function') {
      standaloneQuery.addEventListener('change', handleDisplayChange);
      fullscreenQuery.addEventListener('change', handleDisplayChange);
    } else {
      standaloneQuery.addListener(handleDisplayChange);
      fullscreenQuery.addListener(handleDisplayChange);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      if (typeof standaloneQuery.removeEventListener === 'function') {
        standaloneQuery.removeEventListener('change', handleDisplayChange);
        fullscreenQuery.removeEventListener('change', handleDisplayChange);
      } else {
        standaloneQuery.removeListener(handleDisplayChange);
        fullscreenQuery.removeListener(handleDisplayChange);
      }
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    browserHint,
    install,
  };
}
