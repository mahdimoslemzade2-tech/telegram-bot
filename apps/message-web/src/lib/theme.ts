'use client';
import { useEffect, useState, useCallback } from 'react';
import { getLS, setLS } from './storage';
import type { Lang, } from './i18n';

export type Theme = 'light' | 'dark';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => getLS<Theme>('g95-theme', 'dark'));
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark'); else root.classList.remove('dark');
    setLS('g95-theme', theme);
  }, [theme]);
  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  return { theme, setTheme, toggle };
}

export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLangState] = useState<Lang>(() => getLS<Lang>('g95-lang', 'fa'));
  useEffect(() => {
    setLS('g95-lang', lang);
    const el = document.documentElement;
    el.lang = lang;
    el.dir = lang === 'fa' || lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  return [lang, setLangState];
}
