'use client';
import { useState, useEffect } from 'react';
import { BottomNav, type Tab } from './BottomNav';
import { GlassCard } from './GlassCard';
import { ThemeToggle } from './ThemeToggle';
import { LanguageSwitch } from './LanguageSwitch';
import { t, type Lang } from '@/lib/i18n';
import { delLS } from '@/lib/storage';
import { api, getApiBase, setApiBase } from '@/lib/api';

interface User {
  userId: string;
  phone: string;
  firstName: string;
  lastName: string;
}

export function HomeShell({ lang, setLang, user, onLogout }: {
  lang: Lang;
  setLang: (l: Lang) => void;
  user: User;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<Tab>('chats');

  return (
    <div className="min-h-screen pb-24">
      {/* Top bar */}
      <header className="sticky top-0 z-40 glass-nav safe-top">
        <div className="max-w-xl mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🔷</span>
            <span className="font-bold">{t(lang, 'appName')}</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle lang={lang} />
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-4">
        {tab === 'chats' && <ChatsTab lang={lang} />}
        {tab === 'contacts' && <SimpleTab lang={lang} icon="👥" textKey="noContacts" />}
        {tab === 'calls' && <SimpleTab lang={lang} icon="📞" textKey="noCalls" />}
        {tab === 'updates' && <SimpleTab lang={lang} icon="🔔" textKey="noUpdates" />}
        {tab === 'profile' && (
          <ProfileTab lang={lang} setLang={setLang} user={user} onLogout={onLogout} />
        )}
      </main>

      <BottomNav lang={lang} active={tab} onChange={setTab} />
    </div>
  );
}

function ServerCard({ lang }: { lang: Lang }) {
  const [url, setUrl] = useState(getApiBase() || '');
  const [status, setStatus] = useState<'unknown' | 'ok' | 'err'>('unknown');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!url) { setStatus('err'); return; }
    test();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function test() {
    setChecking(true); setStatus('unknown');
    try {
      const r = await api.health();
      setStatus(r.status === 'ok' ? 'ok' : 'err');
    } catch {
      setStatus('err');
    } finally { setChecking(false); }
  }

  function save() {
    setApiBase(url);
    test();
  }

  return (
    <GlassCard>
      <div className="flex items-center justify-between mb-3">
        <span className="font-medium">🔌 {t(lang, 'serverSettings')}</span>
        {status === 'ok' && <span className="text-xs text-green-300">{t(lang, 'serverConnected')}</span>}
        {status === 'err' && <span className="text-xs text-red-300">{t(lang, 'serverDisconnected')}</span>}
      </div>
      <p className="text-xs opacity-70 mb-2">{t(lang, 'serverHint')}</p>
      <input
        dir="ltr"
        className="glass-input w-full rounded-xl px-4 py-2 text-sm mb-2"
        placeholder="http://192.168.1.10:3000"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />
      <div className="flex gap-2">
        <button className="btn-ghost flex-1" onClick={test} disabled={checking}>
          {checking ? '…' : t(lang, 'testConnection')}
        </button>
        <button className="btn-primary flex-1 !py-2 !px-3" onClick={save}>
          {t(lang, 'save')}
        </button>
      </div>
    </GlassCard>
  );
}

function ChatsTab({ lang }: { lang: Lang }) {
  return (
    <div className="space-y-3">
      <div className="glass rounded-2xl px-4 py-3 flex items-center gap-3">
        <span className="opacity-60">🔍</span>
        <div className="skeleton h-5 w-3/4"></div>
      </div>
      <GlassCard className="!p-4 flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gblue-400 to-navy-700 flex items-center justify-center text-xl">
          👋
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold">{t(lang, 'appName')}</div>
          <div className="text-xs opacity-70 truncate">{t(lang, 'phaseNote')}</div>
        </div>
        <div className="text-xs opacity-50">now</div>
      </GlassCard>
      {[0, 1, 2].map((i) => (
        <GlassCard key={i} className="!p-4 flex items-center gap-3 opacity-70">
          <div className="skeleton w-12 h-12 rounded-full"></div>
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-1/3"></div>
            <div className="skeleton h-3 w-2/3"></div>
          </div>
        </GlassCard>
      ))}
      <p className="text-center text-xs opacity-60 pt-4">{t(lang, 'noChats')}</p>
    </div>
  );
}

function SimpleTab({ lang, icon, textKey }: { lang: Lang; icon: string; textKey: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-6xl mb-4 opacity-50 animate-pulse-soft">{icon}</div>
      <p className="text-sm opacity-70">{t(lang, textKey)}</p>
    </div>
  );
}

function ProfileTab({ lang, setLang, user, onLogout }: {
  lang: Lang;
  setLang: (l: Lang) => void;
  user: User;
  onLogout: () => void;
}) {
  return (
    <div className="space-y-4">
      <GlassCard className="text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-gblue-400 to-navy-700 flex items-center justify-center text-3xl mb-3 shadow-glass">
          👤
        </div>
        <h2 className="text-lg font-bold">
          {t(lang, 'profileGreeting')} {user.firstName} {user.lastName}
        </h2>
        <p className="text-sm opacity-70 dir-ltr inline-block" dir="ltr">{user.phone}</p>
      </GlassCard>

      <GlassCard>
        <div className="flex items-center justify-between mb-3">
          <span className="font-medium">{t(lang, 'language')}</span>
        </div>
        <LanguageSwitch lang={lang} onChange={setLang} />
      </GlassCard>

      <GlassCard>
        <div className="flex items-center justify-between">
          <div>
            <div className="font-medium flex items-center gap-2">
              🛡️ <span>{t(lang, 'safeNode')}</span>
            </div>
            <div className="text-xs opacity-70 mt-1">{t(lang, 'safeNodeDesc')}</div>
          </div>
          <span className="text-xs px-2 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30">
            {t(lang, 'safeNodeOff')}
          </span>
        </div>
      </GlassCard>

      <ServerCard lang={lang} />

      <GlassCard>
        <div className="flex items-center justify-between text-sm opacity-70">
          <span>{t(lang, 'version')}</span>
          <span dir="ltr">0.1.0 (phase-3-4)</span>
        </div>
      </GlassCard>

      <button className="btn-ghost w-full text-red-300" onClick={() => { delLS('g95-session'); onLogout(); }}>
        {t(lang, 'logout')}
      </button>
    </div>
  );
}
