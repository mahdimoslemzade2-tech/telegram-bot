'use client';
import { useSyncExternalStore } from 'react';
import { store } from './store';

export function useStore() {
  return useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => store,
    () => store,
  );
}

export function useActiveChat() {
  const s = useStore();
  const chat = s.chats.find((c) => c.id === s.activeChatId) ?? null;
  const messages = chat ? s.getChatMessages(chat.id) : [];
  return { chat, messages };
}
