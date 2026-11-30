'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { Avatar } from '../Avatar';
import { TypingIndicator } from '../TypingIndicator';
import { useStore } from '@/lib/hooks';
import { formatRelative, haptic } from '@/lib/permissions';
import { t, type Lang } from '@/lib/i18n';
import type { Chat, Message } from '@/lib/store';

export function ChatList({ lang }: { lang: Lang }) {
  const s = useStore();
  const sorted = [...s.chats].sort((a, b) => (b.lastAt ?? 0) - (a.lastAt ?? 0));

  return (
    <div className="h-full overflow-y-auto no-scrollbar px-2 pt-2 pb-24">
      {/* Search */}
      <div className="sticky top-0 z-10 mb-2 px-2">
        <div className="glass rounded-2xl px-4 py-2 flex items-center gap-2">
          <span className="opacity-50">🔍</span>
          <input
            className="flex-1 bg-transparent outline-none text-sm"
            placeholder={lang === 'fa' ? 'جستجو…' : 'Search…'}
          />
        </div>
      </div>

      <AnimatePresence>
        {sorted.map((chat, i) => (
          <motion.div
            key={chat.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03, duration: 0.25 }}
            onClick={() => { haptic(5); s.openChat(chat.id); }}
            className="chat-row"
          >
            <Avatar name={chat.title} color={chat.color} avatar={chat.avatar} online={chat.userId === 'u-g95' ? true : s.getUser(chat.userId).online} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold truncate">{chat.title}</span>
                <span className="text-[11px] opacity-60 shrink-0">
                  {chat.lastAt ? formatRelative(chat.lastAt, lang) : ''}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <span className="text-sm opacity-70 truncate">
                  {chat.typing ? <TypingIndicator /> : chat.lastPreview}
                </span>
                {chat.unread > 0 && <span className="badge">{chat.unread}</span>}
                {chat.pinned && !chat.unread && <span className="text-xs opacity-50">📌</span>}
                {chat.muted && <span className="text-xs opacity-40">🔕</span>}
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
