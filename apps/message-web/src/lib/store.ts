'use client';
/**
 * In-app mock backend. When the embedded (mock) mode is active, all chats,
 * messages, calls, and contacts are stored in-memory + localStorage so the
 * APK works fully offline without any server. This is for demo/preview only.
 */
import type { Lang } from './i18n';

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
export type MessageKind = 'text' | 'photo' | 'voice' | 'video' | 'file' | 'sticker';

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  kind: MessageKind;
  text?: string;
  mediaUrl?: string; // dataURL for demo / blob url
  duration?: number; // voice/video seconds
  size?: string;
  fileName?: string;
  createdAt: number;
  status: MessageStatus;
  reactions?: Record<string, string>; // emoji -> userId
}

export interface User {
  id: string;
  name: string;
  phone?: string;
  color: string;
  online: boolean;
  lastSeen?: number;
  avatar?: string; // emoji or url
}

export interface Chat {
  id: string;
  userId: string; // other participant / group id
  isGroup?: boolean;
  title: string;
  avatar?: string;
  color: string;
  muted?: boolean;
  pinned?: boolean;
  unread: number;
  typing?: boolean;
  lastPreview?: string;
  lastAt?: number;
  members?: string[];
}

export interface CallState {
  id: string;
  chatId: string;
  userId: string;
  kind: 'voice' | 'video';
  direction: 'incoming' | 'outgoing';
  status: 'ringing' | 'connected' | 'ended' | 'missed';
  startedAt: number;
  duration?: number;
}

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const now = () => Date.now();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#ef4444'];
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

function seedContacts(): User[] {
  return [
    { id: 'u-g95', name: 'G95 Messenger', color: '#3b82f6', online: true, avatar: '🔷' },
    { id: 'u-1',   name: 'علی رضایی',       color: '#8b5cf6', online: true,  avatar: 'ع' },
    { id: 'u-2',   name: 'مریم احمدی',      color: '#ec4899', online: false, lastSeen: now() - 12*MIN, avatar: 'م' },
    { id: 'u-3',   name: 'رضا کریمی',       color: '#f59e0b', online: true,  avatar: 'ر' },
    { id: 'u-4',   name: 'سارا محمدی',      color: '#10b981', online: false, lastSeen: now() - 2*HOUR, avatar: 'س' },
    { id: 'u-5',   name: 'گروه کاری G95',   color: '#06b6d4', online: true,  avatar: '👥' },
    { id: 'u-6',   name: 'حسین نوری',       color: '#ef4444', online: true,  avatar: 'ح' },
    { id: 'u-7',   name: 'Family',           color: '#3b82f6', online: false, avatar: '👨‍👩‍👧' },
    { id: 'u-8',   name: 'نازنین صفایی',    color: '#ec4899', online: false, lastSeen: now() - 30*MIN, avatar: 'ن' },
  ];
}

function seedChats(contacts: User[]): Chat[] {
  return [
    { id: 'c-g95', userId: 'u-g95', title: 'G95 Messenger', color: '#3b82f6', unread: 1, pinned: true, avatar: '🔷', lastPreview: 'به G95 خوش آمدید! این نسخه دمو است.', lastAt: now() - 2*MIN },
    { id: 'c-1', userId: 'u-1', title: contacts[1].name, color: contacts[1].color, unread: 2, avatar: contacts[1].avatar, lastPreview: 'فردا ساعت چند میای؟', lastAt: now() - 5*MIN },
    { id: 'c-2', userId: 'u-2', title: contacts[2].name, color: contacts[2].color, unread: 0, avatar: contacts[2].avatar, lastPreview: 'مرسی عالی بود ❤️', lastAt: now() - 1*HOUR },
    { id: 'c-3', userId: 'u-3', title: contacts[3].name, color: contacts[3].color, unread: 0, typing: true, avatar: contacts[3].avatar, lastPreview: 'در حال نوشتن…', lastAt: now() - 30*1000 },
    { id: 'c-5', userId: 'u-5', title: contacts[5].name, color: contacts[5].color, unread: 5, isGroup: true, members: ['u-1','u-2','u-3','me'], avatar: contacts[5].avatar, lastPreview: 'رضا: بیلد جدید آماده شد', lastAt: now() - 15*MIN },
    { id: 'c-4', userId: 'u-4', title: contacts[4].name, color: contacts[4].color, unread: 0, avatar: contacts[4].avatar, lastPreview: '📷 عکس', lastAt: now() - 3*HOUR },
    { id: 'c-6', userId: 'u-6', title: contacts[6].name, color: contacts[6].color, unread: 0, avatar: contacts[6].avatar, lastPreview: '🎤 ۰:۲۳', lastAt: now() - 5*HOUR },
    { id: 'c-7', userId: 'u-7', title: contacts[7].name, color: contacts[7].color, unread: 0, isGroup: true, avatar: contacts[7].avatar, lastPreview: 'مامان: شام خوردی؟', lastAt: now() - 8*HOUR },
    { id: 'c-8', userId: 'u-8', title: contacts[8].name, color: contacts[8].color, unread: 0, avatar: contacts[8].avatar, lastPreview: 'شبت خوش', lastAt: now() - 24*HOUR },
  ];
}

function seedMessages(): Message[] {
  const t = now();
  const m = (chatId: string, senderId: string, kind: MessageKind, text?: string, extra?: Partial<Message>, offsetMs = 0): Message => ({
    id: uid(), chatId, senderId, kind, text,
    createdAt: t - offsetMs, status: senderId === 'me' ? 'read' : 'delivered',
    ...extra,
  });
  return [
    // Welcome bot
    m('c-g95','u-g95','text','سلام! 👋 به G95 MESSAGE خوش آمدید.', {status:'delivered'}, 3*MIN),
    m('c-g95','u-g95','text','این یک نسخه پیش‌نمایش (Phase 3–4) است. چت‌ها، پیام‌ها، تماس صوتی/تصویری، ارسال عکس/صدا همه در این دمو به صورت درون‌برنامه‌ای کار می‌کنند.', {status:'delivered'}, 2*MIN+5000),
    m('c-g95','u-g95','text','دکمه + را بزنید تا عکس/ویدیو/صدا ارسال کنید. روی دکمه تماس بزنید تا صفحه تماس با انیمیشن باز شود.', {status:'read'}, 1*MIN),

    // Ali
    m('c-1','u-1','text','سلام چطوری؟', {}, 2*HOUR),
    m('c-1','me','text','سلام ممنون خودت چطوری؟', {}, 1*HOUR+55*MIN),
    m('c-1','u-1','text','خوبم، جلسه امروز چطور بود؟', {}, 1*HOUR+30*MIN),
    m('c-1','me','text','عالی بود، طرح فنی تصویب شد 🎉', {}, 1*HOUR+25*MIN),
    m('c-1','u-1','text','ایول! فردا ساعت چند میای؟', {status:'delivered'}, 5*MIN),

    // Maryam
    m('c-2','u-2','text','عکس هفته پیش رو فرستادم ببین', {}, 2*HOUR+15*MIN),
    m('c-2','me','photo','📷 عکس', {mediaUrl:'', fileName:'photo.jpg'}, 2*HOUR+5*MIN),
    m('c-2','u-2','text','مرسی عالی بود ❤️', {}, 1*HOUR),

    // Reza (typing)
    m('c-3','u-3','text','سایت رو چک کردی؟', {}, 45*MIN),
    m('c-3','me','text','آره، درسته. کمی روی انیمیشن‌ها کار می‌کنم.', {}, 30*MIN),

    // Group
    m('c-5','u-1','text','بچه‌ها جلسه کی هست؟', {}, 1*HOUR),
    m('c-5','u-2','text','فکر کنم ۳', {}, 58*MIN),
    m('c-5','u-3','text','بیلد جدید آماده شد 🚀', {status:'delivered'}, 15*MIN),

    // Sara
    m('c-4','me','photo','📷 عکس', {}, 4*HOUR),
    m('c-4','u-4','text','چه عکس قشنگی!', {}, 3*HOUR),

    // Hossein voice
    m('c-6','u-6','voice','', {duration:23}, 5*HOUR),
    m('c-6','me','text','شنیدم، ممنون 👍', {}, 4*HOUR+50*MIN),

    // Family
    m('c-7','u-7','text','مامان: شام خوردی؟', {}, 9*HOUR),
    m('c-7','me','text','بله مامان مرسی ❤️', {}, 8*HOUR),

    // Nazanin
    m('c-8','u-8','text','شبت خوش', {}, 25*HOUR),
  ];
}

interface Listener { (): void; }

class Store {
  me: User = { id: 'me', name: 'شما', color: '#3b82f6', online: true, avatar: '👤' };
  contacts: User[] = seedContacts();
  chats: Chat[] = seedChats(this.contacts);
  messages: Message[] = seedMessages();
  activeChatId: string | null = null;
  call: CallState | null = null;
  listeners = new Set<Listener>();
  lang: Lang = 'fa';

  constructor() {
    // Restore from storage
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem('g95-mock-state');
        if (saved) {
          const s = JSON.parse(saved);
          if (s.me) this.me = s.me;
          if (s.messages) this.messages = s.messages;
        }
      } catch { /* ignore */ }
    }
  }

  subscribe(fn: Listener) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  private emit() {
    this.persist();
    this.listeners.forEach((l) => l());
  }
  private persist() {
    if (typeof window === 'undefined') return;
    try { window.localStorage.setItem('g95-mock-state', JSON.stringify({ me: this.me, messages: this.messages })); } catch {}
  }

  getUser(id: string): User {
    if (id === 'me') return this.me;
    return this.contacts.find((c) => c.id === id) ?? { id, name: id, color: '#3b82f6', online: false, avatar: '?' };
  }

  getChatMessages(chatId: string): Message[] {
    return this.messages.filter((m) => m.chatId === chatId).sort((a, b) => a.createdAt - b.createdAt);
  }

  openChat(chatId: string) {
    this.activeChatId = chatId;
    const chat = this.chats.find((c) => c.id === chatId);
    if (chat) chat.unread = 0;
    // Mark messages as read
    this.messages.forEach((m) => { if (m.chatId === chatId && m.senderId !== 'me' && m.status !== 'read') m.status = 'read'; });
    chat && (chat.typing = false);
    this.emit();
  }

  closeChat() {
    this.activeChatId = null;
    this.emit();
  }

  sendMessage(chatId: string, kind: MessageKind, text?: string, extra: Partial<Message> = {}) {
    const msg: Message = {
      id: uid(), chatId, senderId: 'me', kind, text,
      createdAt: now(), status: 'sending', ...extra,
    };
    this.messages.push(msg);
    const chat = this.chats.find((c) => c.id === chatId);
    if (chat) {
      chat.lastPreview = kind === 'text' ? text : kind === 'voice' ? '🎤 پیام صوتی' : kind === 'photo' ? '📷 عکس' : kind === 'video' ? '🎥 ویدیو' : '📎 فایل';
      chat.lastAt = msg.createdAt;
    }
    this.emit();

    // Simulate send -> delivered -> read
    setTimeout(() => { msg.status = 'sent'; this.emit(); }, 250);
    setTimeout(() => { msg.status = 'delivered'; this.emit(); }, 900);

    // Simulated reply after a delay (except from self)
    if (Math.random() > 0.3) {
      setTimeout(() => {
        if (chat) chat.typing = true;
        this.emit();
        setTimeout(() => {
          if (chat) chat.typing = false;
          const replies = ['آره', 'عالیه 👍', 'فهمیدم', 'حتما', 'مرسی ❤️', 'بذار ببینم', 'باشه بعدا حرف می‌زنیم', '😂', 'چه خوب', 'الان میام'];
          const reply: Message = {
            id: uid(), chatId, senderId: chat!.userId, kind: 'text',
            text: pick(replies), createdAt: now(), status: 'delivered',
          };
          this.messages.push(reply);
          chat!.lastPreview = reply.text!;
          chat!.lastAt = reply.createdAt;
          msg.status = 'read';
          this.emit();
        }, 1400 + Math.random() * 1200);
      }, 1200 + Math.random() * 800);
    }
  }

  startCall(chatId: string, kind: 'voice' | 'video') {
    const chat = this.chats.find((c) => c.id === chatId);
    if (!chat) return;
    this.call = {
      id: uid(), chatId, userId: chat.userId, kind, direction: 'outgoing',
      status: 'ringing', startedAt: now(),
    };
    this.emit();
    // Auto-"answer" after 3s in demo
    setTimeout(() => {
      if (this.call && this.call.status === 'ringing') {
        this.call.status = 'connected';
        this.call.startedAt = now();
        this.emit();
      }
    }, 3000);
  }

  endCall() {
    if (!this.call) return;
    this.call.status = 'ended';
    this.call.duration = Math.floor((now() - this.call.startedAt) / 1000);
    const ended = this.call;
    this.call = null;
    this.emit();
    return ended;
  }

  setMe(name: string) { this.me.name = name; this.emit(); }
}

export const store = new Store();
