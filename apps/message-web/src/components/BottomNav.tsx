'use client';
import { t, type Lang } from '@/lib/i18n';

export type Tab = 'chats' | 'contacts' | 'calls' | 'updates' | 'profile';

const tabs: { id: Tab; icon: string; key: string }[] = [
  { id: 'chats',    icon: '💬', key: 'tabChats' },
  { id: 'contacts', icon: '👥', key: 'tabContacts' },
  { id: 'calls',    icon: '📞', key: 'tabCalls' },
  { id: 'updates',  icon: '🔔', key: 'tabUpdates' },
  { id: 'profile',  icon: '👤', key: 'tabProfile' },
];

export function BottomNav({ lang, active, onChange }: { lang: Lang; active: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="glass-nav fixed bottom-0 left-0 right-0 z-50 safe-bottom">
      <div className="flex justify-around items-center px-2 pt-2 pb-2 max-w-xl mx-auto">
        {tabs.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={
                'flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ' +
                (isActive
                  ? 'text-white bg-gblue-500/80 shadow-lg shadow-gblue-500/30 scale-105'
                  : 'text-inherit opacity-70 hover:opacity-100')
              }
              style={{ minWidth: 56 }}
            >
              <span className="text-xl leading-none">{tab.icon}</span>
              <span className="text-[10px] font-medium leading-tight">{t(lang, tab.key)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
