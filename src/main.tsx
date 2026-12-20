import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import App from './App.tsx';
import { ensureGameFontsLoaded } from './i18n/format';
import './index.css';

function isPackagedNativeContext(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as { Capacitor?: unknown; cordova?: unknown };
  const proto = window.location?.protocol ?? '';
  return (
    Boolean(win.Capacitor || win.cordova) ||
    proto === 'file:' ||
    proto === 'capacitor:' ||
    proto === 'app:' ||
    document.referrer.startsWith('android-app://')
  );
}

if ('serviceWorker' in navigator && !isPackagedNativeContext()) {
  registerSW({immediate: true});
}

void ensureGameFontsLoaded();

createRoot(document.getElementById('root')!).render(<App />);
