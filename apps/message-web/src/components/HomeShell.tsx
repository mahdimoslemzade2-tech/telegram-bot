'use client';
import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BottomNav, type Tab } from './BottomNav';
import { GlassCard } from './GlassCard';
import { ThemeToggle } from './ThemeToggle';
import { LanguageSwitch } from './LanguageSwitch';
import { ChatList } from './chat/ChatList';
import { ChatView } from './chat/ChatView';
import { CallScreen } from './calls/CallScreen';
import { Avatar } from './Avatar';
import { TypingIndicator } from './TypingIndicator';
import { t, type Lang } from '@/lib/i18n';
import { delLS } from '@/lib/storage';
import { api, getApiBase, setApiBase } from '@/lib/api';
import { useStore } from '@/lib/hooks';
import { haptic } from '@/lib/permissions';

interface User { userId: string; phone: string; firstName: string; lastName: string; }

export function HomeShell({ lang, setLang, user, onLogout }: {
  lang: Lang;
  setLang: (l: Lang) => void;
  user: User;
  onLogout: () => void;
}) {
  const s = useStore();
  const [tab, setTab] = useState<Tab>('chats');
  const [callOpen, setCallOpen] = useState(false);

  // Set me in store from auth result
  useEffect(() => { s.setMe(`${user.firstName} ${user.lastName}`); /* eslint-disable-next-line */ }, []);

  function startCall(kind: 'voice' | 'video') {
    if (!s.activeChatId) return;
    s.startCall(s.activeChatId, kind);
    setCallOpen(true);
    haptic(20);
  }
  function endCall() { setCallOpen(false); }

  return (
    <div className="min-h-screen pb-24">
      {/* Top header for current tab */}
      {!s.activeChatId && (
        <header className="sticky top-0 z-20 glass-header safe-top">
          <div className="max-w-xl mx-auto flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🔷</span>
              <div>
                <div className="font-bold text-base leading-tight">{t(lang, 'appName')}</div>
                <div className="text-[10px] opacity-60 leading-tight">{t(lang, 'tagline')}</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button className="btn-icon !w-10 !h-10" aria-label="search">🔍</button>
              <ThemeToggle lang={lang} />
            </div>
          </div>
        </header>
      )}

      <main className="max-w-xl mx-auto">
        {tab === 'chats' && !s.activeChatId && <ChatList lang={lang} />}
        {tab === 'contacts' && <ContactsTab lang={lang} />}
        {tab === 'calls' && <CallsTab lang={lang} onCall={startCall} />}
        {tab === 'updates' && <UpdatesTab lang={lang} />}
        {tab === 'profile' && (
          <ProfileTab lang={lang} setLang={setLang} user={user} onLogout={onLogout} />
        )}
      </main>

      {/* Chat view overlays everything */}
      <AnimatePresence>
        {s.activeChatId && !callOpen && (
          <ChatView
            lang={lang}
            onBack={() => s.closeChat()}
            onCall={(kind) => startCall(kind)}
          />
        )}
        {callOpen && <CallScreen lang={lang} onEnd={endCall} />}
      </AnimatePresence>

      {!s.activeChatId && (
        <BottomNav lang={lang} active={tab} onChange={(t) => { haptic(5); setTab(t); }} />
      )}
    </div>
  );
}

/* ---------- Contacts ---------- */
function ContactsTab({ lang }: { lang: Lang }) {
  const s = useStore();
  const list = s.contacts.filter((c) => c.id !== 'u-g95');
  return (
    <div className="p-4 space-y-2 pb-4 fade-in">
      <GlassCard className="!p-3 flex items-center gap-2">
        <span className="opacity-50">🔍</span>
        <input className="flex-1 bg-transparent outline-none text-sm" placeholder={lang === 'fa' ? 'جستجوی مخاطب…' : 'Search contacts…'} />
      </GlassCard>
      {list.map((c) => (
        <div key={c.id} className="glass rounded-2xl p-3 flex items-center gap-3 fade-in">
          <Avatar name={c.name} color={c.color} avatar={c.avatar} online={c.online} />
          <div className="flex-1 min-w-0">
            <div className="font-semibold truncate">{c.name}</div>
            <div className="text-xs opacity-70">{c.online ? (lang==='fa'?'آنلاین':'online') : c.phone ?? '+989…'}</div>
          </div>
          <button className="btn-icon !w-10 !h-10">💬</button>
          <button className="btn-icon !w-10 !h-10">📞</button>
        </div>
      ))}
    </div>
  );
}

/* ---------- Calls ---------- */
function CallsTab({ lang, onCall }: { lang: Lang; onCall: (k: 'voice' | 'video') => void }) {
  const calls = [
    { id: 1, name: 'علی رضایی',   kind: 'video', dir: 'in',  missed: false, at: Date.now()-2*3600*1000, dur: '12:34' },
    { id: 2, name: 'مریم احمدی',  kind: 'voice', dir: 'out', missed: false, at: Date.now()-5*3600*1000, dur: '2:15' },
    { id: 3, name: 'گروه کاری G95', kind: 'voice', dir: 'in', missed: true, at: Date.now()-8*3600*1000 },
    { id: 4, name: 'رضا کریمی',   kind: 'voice', dir: 'out', missed: false, at: Date.now()-24*3600*1000, dur: '0:45' },
  ];
  return (
    <div className="p-4 space-y-2 pb-4 fade-in">
      {calls.map((c, i) => (
        <motion.div
          key={c.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i*0.05 }}
          className="glass rounded-2xl p-3 flex items-center gap-3"
        >
          <Avatar name={c.name} color="#8b5cf6" avatar={c.name.charAt(0)} />
          <div className="flex-1 min-w-0">
            <div className={`font-semibold truncate ${c.missed ? 'text-red-400' : ''}`}>{c.name}</div>
            <div className="text-xs opacity-70 flex items-center gap-1">
              <span>{c.dir === 'in' ? (c.missed ? '❌' : '📥') : '📤'}</span>
              <span>{new Date(c.at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span>
              {c.dur && <>· <span>{c.dur}</span></>}
            </div>
          </div>
          <button className="btn-icon !w-10 !h-10" onClick={() => onCall(c.kind as 'voice'|'video')}>
            {c.kind === 'video' ? '📹' : '📞'}
          </button>
        </motion.div>
      ))}
    </div>
  );
}

/* ---------- Updates (channels / status) ---------- */
function UpdatesTab({ lang }: { lang: Lang }) {
  return (
    <div className="p-4 space-y-3 pb-4 fade-in">
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
        {['من', 'علی', 'مریم', 'رضا', 'سارا', 'حسین'].map((n, i) => (
          <div key={i} className="flex flex-col items-center gap-1 shrink-0">
            <div className="w-16 h-16 rounded-full p-0.5" style={{ background: i===0?'linear-gradient(135deg,#3b82f6,#1b2b7a)':'linear-gradient(135deg,#ec4899,#f59e0b)' }}>
              <div className="w-full h-full rounded-full bg-navy-800 flex items-center justify-center text-lg" style={{border:'2px solid #0a0f2c'}}>
                {n.charAt(0)}
              </div>
            </div>
            <span className="text-[10px] opacity-70">{n}</span>
          </div>
        ))}
      </div>
      <GlassCard>
        <div className="flex items-center gap-3">
          <Avatar name="G95" color="#3b82f6" avatar="🔷" />
          <div className="flex-1 min-w-0">
            <div className="font-semibold">G95 Messenger</div>
            <div className="text-xs opacity-70">{lang==='fa' ? 'به‌روزرسانی جدید در راه است' : 'New update coming soon'}</div>
          </div>
        </div>
      </GlassCard>
      <GlassCard>
        <div className="text-center py-6 text-sm opacity-60">
          {lang==='fa'
            ? 'این بخش در نسخه‌های بعدی کامل می‌شود. اینجا استوری‌ها، کانال‌ها و اعلان‌ها نمایش داده می‌شوند.'
            : 'Stories, channels and updates will appear here in future phases.'}
        </div>
      </GlassCard>
    </div>
  );
}

/* ---------- Profile ---------- */
function ProfileTab({ lang, setLang, user, onLogout }: {
  lang: Lang; setLang: (l: Lang) => void; user: User; onLogout: () => void;
}) {
  const [url, setUrl] = useState(getApiBase() || '');
  const [status, setStatus] = useState<'unknown'|'ok'|'err'>(url ? 'ok' : 'err');
  const [checking, setChecking] = useState(false);

  async function test() {
    setChecking(true); setStatus('unknown');
    try { await api.health(); setStatus('ok'); }
    catch { setStatus('err'); } finally { setChecking(false); }
  }
  function save() { setApiBase(url); test(); }

  return (
    <div className="p-4 space-y-3 fade-in">
      <GlassCard className="text-center">
        <Avatar name={`${user.firstName} ${user.lastName}`} color="#3b82f6" avatar={user.firstName.charAt(0)} size="lg" online />
        <h2 className="text-lg font-bold mt-3">{user.firstName} {user.lastName}</h2>
        <p className="text-sm opacity-70 dir-ltr inline-block" dir="ltr">{user.phone}</p>
      </GlassCard>

      <GlassCard>
        <div className="flex items-center justify-between mb-3">
          <span className="font-medium">{t(lang,'language')}</span>
        </div>
        <LanguageSwitch lang={lang} onChange={setLang} />
      </GlassCard>

      <GlassCard>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            🛡️ <span className="font-medium">{t(lang,'safeNode')}</span>
          </div>
          <span className="text-xs px-2 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30">{t(lang,'safeNodeOff')}</span>
        </div>
        <p className="text-xs opacity-70 mt-2">{t(lang,'safeNodeDesc')}</p>
      </GlassCard>

      <GlassCard>
        <div className="flex items-center justify-between mb-3">
          <span className="font-medium">🔌 {t(lang,'serverSettings')}</span>
          {status === 'ok' && <span className="text-xs text-green-300">{t(lang,'serverConnected')}</span>}
          {status === 'err' && <span className="text-xs text-red-300">{t(lang,'serverDisconnected')}</span>}
        </div>
        <p className="text-xs opacity-70 mb-2">{t(lang,'serverHint')}</p>
        <input dir="ltr" className="glass-input w-full px-3 py-2 text-sm mb-2" placeholder="http://192.168.1.10:3000" value={url} onChange={(e) => setUrl(e.target.value)} />
        <div className="flex gap-2">
          <button className="btn-ghost flex-1" onClick={test} disabled={checking}>{checking ? '…' : t(lang,'testConnection')}</button>
          <button className="btn-primary flex-1 !py-2 !px-3" onClick={save}>{t(lang,'save')}</button>
        </div>
      </GlassCard>

      <GlassCard>
        <div className="flex items-center justify-between text-sm opacity-70">
          <span>{t(lang,'version')}</span>
          <span dir="ltr">0.2.0 (demo)</span>
        </div>
      </GlassCard>

      <button className="btn-ghost w-full text-red-300" onClick={() => { delLS('g95-session'); onLogout(); }}>
        {t(lang,'logout')}
      </button>
    </div>
  );
}
