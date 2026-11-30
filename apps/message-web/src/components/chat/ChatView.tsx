'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Avatar } from '../Avatar';
import { TypingIndicator } from '../TypingIndicator';
import { MessageBubble } from './MessageBubble';
import { useStore, useActiveChat } from '@/lib/hooks';
import { haptic, pickPhotoFromGallery, recordVoice } from '@/lib/permissions';
import { t, type Lang } from '@/lib/i18n';

export function ChatView({ lang, onBack, onCall }: { lang: Lang; onBack: () => void; onCall: (kind: 'voice' | 'video') => void }) {
  const s = useStore();
  const { chat, messages } = useActiveChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, chat?.id]);

  if (!chat) return null;
  const c = chat; // non-null narrowed
  const chatId: string = c.id;
  const other = s.getUser(c.userId);

  function send() {
    const v = text.trim();
    if (!v) return;
    s.sendMessage(chatId, 'text', v);
    setText('');
    haptic(10);
  }
  async function sendPhoto() {
    haptic();
    const url = await pickPhotoFromGallery();
    if (url) s.sendMessage(chatId, 'photo', '📷', { mediaUrl: url });
  }
  async function sendVoice() {
    if (recording) return;
    setRecording(true);
    haptic(15);
    const r = await recordVoice();
    setRecording(false);
    if (r) s.sendMessage(chatId, 'voice', '', { mediaUrl: r.dataUrl, duration: r.duration });
  }
  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 30 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 flex flex-col z-30"
    >
      {/* Header */}
      <div className="glass-header safe-top flex items-center gap-3 px-3 py-2.5">
        <button className="btn-icon !w-10 !h-10" onClick={onBack}>‹</button>
        <Avatar name={c.title} color={c.color} avatar={c.avatar} size="sm" online={other.online} />
        <div className="flex-1 min-w-0">
          <div className="font-semibold truncate">{c.title}</div>
          <div className="text-[11px] opacity-70">
            {c.typing ? <TypingIndicator /> : other.online
              ? (lang === 'fa' ? 'آنلاین' : 'online')
              : other.lastSeen
                ? `${lang === 'fa' ? 'آخرین بازدید' : 'last seen'} ${new Date(other.lastSeen).toLocaleTimeString()}`
                : (lang === 'fa' ? 'اخیراً فعال' : 'recently')}
          </div>
        </div>
        <button className="btn-icon !w-10 !h-10" onClick={() => { haptic(); onCall('voice'); }}>📞</button>
        <button className="btn-icon !w-10 !h-10" onClick={() => { haptic(); onCall('video'); }}>📹</button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto chat-scroll py-3 page-enter">
        <div className="text-center text-[11px] opacity-50 mb-4">
          {lang === 'fa' ? 'پیام‌ها در این دمو روی دستگاه ذخیره می‌شوند' : 'Messages are stored locally in this demo'}
        </div>
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <MessageBubble key={m.id} msg={m} isMine={m.senderId === 'me'} />
          ))}
        </AnimatePresence>
        {c.typing && (
          <div className="flex px-3 mb-1 fade-in">
            <div className="bubble bubble-other">
              <TypingIndicator />
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="glass-nav safe-bottom px-3 py-2 flex items-end gap-2">
        <button className="btn-icon" onClick={sendPhoto} title={lang === 'fa' ? 'ارسال عکس/فایل' : 'Attach'}>📎</button>
        <div className="composer flex-1">
          <textarea
            rows={1}
            placeholder={lang === 'fa' ? 'پیام…' : 'Message…'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            style={{ height: Math.min(120, Math.max(36, (text.split('\n').length * 22) + 8)) }}
          />
          {!text && (
            <button className="btn-icon !w-9 !h-9" onClick={sendVoice} style={recording ? { background: '#ef4444', color:'white' } : {}}>
              {recording ? '●' : '🎤'}
            </button>
          )}
        </div>
        {text ? (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={send}
            className="btn-primary !p-0 !w-11 !h-11 rounded-full flex items-center justify-center"
          >
            ➤
          </motion.button>
        ) : (
          <button className="btn-icon" title={lang === 'fa' ? 'ایموجی' : 'Emoji'}>😊</button>
        )}
      </div>
    </motion.div>
  );
}
