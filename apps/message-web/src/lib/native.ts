'use client';
/**
 * Native-Android helpers via Capacitor's global bridge.
 * These are no-ops in a browser/PWA (when window.Capacitor is absent).
 * We access plugins through window.Capacitor.Plugins so webpack does not need
 * to bundle native-only modules into the static export.
 */

let registered = false;

type CapPlugin = {
  addListener?: (event: string, cb: (...a: unknown[]) => void) => { remove: () => void };
  exitApp?: () => void;
  setStyle?: (opts: { style: string }) => void | Promise<void>;
  setBackgroundColor?: (opts: { color: string }) => void | Promise<void>;
  setOverlaysWebView?: (opts: { overlay: boolean }) => void | Promise<void>;
  hide?: (opts?: { fadeOutDuration?: number }) => void | Promise<void>;
};

function getPlugin(name: string): CapPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as any).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap.Plugins?.[name] ?? null;
}

export function setupNativeBridge() {
  if (registered) return;
  if (typeof window === 'undefined') return;
  const cap = (window as any).Capacitor;
  if (!cap?.isNativePlatform?.()) return;
  registered = true;

  // Hardware back button
  const App = getPlugin('App');
  if (App?.addListener && App.exitApp) {
    App.addListener('backButton', () => {
      try {
        if (!window.history.length || window.history.length <= 1) {
          App.exitApp?.();
        } else {
          window.history.back();
        }
      } catch { /* ignore */ }
    });
  }

  // Status bar
  const StatusBar = getPlugin('StatusBar');
  if (StatusBar?.setStyle) {
    Promise.resolve()
      .then(() => StatusBar.setStyle!({ style: 'DARK' })) // light icons on dark bg
      .then(() => StatusBar.setBackgroundColor!({ color: '#0a0f2c' }))
      .then(() => StatusBar.setOverlaysWebView!({ overlay: false }))
      .catch(() => { /* ignore */ });
  }

  // Splash screen
  const SplashScreen = getPlugin('SplashScreen');
  if (SplashScreen?.hide) {
    window.addEventListener('load', () => {
      setTimeout(() => {
        try { SplashScreen.hide!({ fadeOutDuration: 300 }); } catch { /* ignore */ }
      }, 400);
    });
  }
}
