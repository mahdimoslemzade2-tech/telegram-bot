'use client';
import { useEffect, useState } from 'react';
import { SplashScreen } from '@/components/SplashScreen';
import { AuthFlow } from '@/components/AuthFlow';
import { HomeShell } from '@/components/HomeShell';
import { ServerSetup } from '@/components/ServerSetup';
import { useTheme, useLang } from '@/lib/theme';
import { getLS, setLS, delLS } from '@/lib/storage';
import { getApiBase } from '@/lib/api';
import { registerSW } from './register-sw';
import { setupNativeBridge } from '@/lib/native';
import type { Lang } from '@/lib/i18n';

type View = 'server' | 'splash' | 'auth' | 'home';

interface SavedUser {
  userId: string;
  phone: string;
  firstName: string;
  lastName: string;
}

function isCapacitor(): boolean {
  if (typeof window === 'undefined') return false;
  // Only treat as Capacitor/native when the runtime explicitly says so.
  // capacitor:// is the Android scheme; https:// with capacitor bridge present = native.
  return !!(
    (window as any).Capacitor?.isNativePlatform?.() ||
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'ionic:'
  );
}

export default function Page() {
  useTheme();
  const [lang, setLang] = useLang();

  const [view, setView] = useState<View>('splash');
  const [user, setUser] = useState<SavedUser | null>(null);

  useEffect(() => {
    registerSW();
    setupNativeBridge();
    const sawSplash = getLS<boolean>('g95-saw-splash', false);
    const saved = getLS<SavedUser | null>('g95-session', null);
    const inCapacitor = isCapacitor();
    const apiBase = getApiBase();

    // Native APK: require server URL first unless already configured and reachable.
    if (inCapacitor && !apiBase) {
      setView('server');
      return;
    }

    if (saved) {
      setUser(saved);
      setView('home');
    } else if (sawSplash) {
      setView('auth');
    } else {
      setView('splash');
    }
  }, []);

  function handleServerConnected() {
    const sawSplash = getLS<boolean>('g95-saw-splash', false);
    setView(sawSplash ? 'auth' : 'splash');
  }

  function handleSplashContinue() {
    setLS('g95-saw-splash', true);
    setView('auth');
  }

  function handleApproved(u: SavedUser) {
    setLS('g95-session', u);
    setUser(u);
    setView('home');
  }

  function handleLogout() {
    delLS('g95-session');
    setUser(null);
    setView('auth');
  }

  if (view === 'server') {
    return <ServerSetup lang={lang as Lang} onConnected={handleServerConnected} />;
  }
  if (view === 'splash') {
    return <SplashScreen lang={lang as Lang} setLang={setLang} onContinue={handleSplashContinue} />;
  }
  if (view === 'auth') {
    return (
      <div className="min-h-screen flex flex-col safe-top safe-bottom">
        <div className="flex justify-end p-3 gap-2">
          <button
            onClick={() => setView('server')}
            className="btn-ghost !py-1 !px-2 text-xs"
            title="Server URL"
          >🔌</button>
          <LangQuick lang={lang as Lang} setLang={setLang} />
        </div>
        <div className="flex-1 flex items-center">
          <AuthFlow lang={lang as Lang} onApproved={handleApproved} />
        </div>
      </div>
    );
  }
  return <HomeShell lang={lang as Lang} setLang={setLang} user={user!} onLogout={handleLogout} />;
}

function LangQuick({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const langs: { code: Lang; label: string }[] = [
    { code: 'fa', label: 'FA' }, { code: 'en', label: 'EN' },
    { code: 'es', label: 'ES' }, { code: 'ar', label: 'AR' },
  ];
  return (
    <div className="flex gap-1">
      {langs.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code)}
          className={
            'px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ' +
            (lang === l.code
              ? 'bg-gblue-500 text-white shadow'
              : 'glass text-inherit opacity-70 hover:opacity-100')
          }
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
