'use client';
import { useTheme } from '@/lib/theme';
import { t } from '@/lib/i18n';
import type { Lang } from '@/lib/i18n';

export function ThemeToggle({ lang }: { lang: Lang }) {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button
      onClick={toggle}
      aria-label={t(lang, 'theme')}
      className="btn-ghost !p-2 !rounded-full"
      style={{ minWidth: 40, minHeight: 40 }}
    >
      {isDark ? '☀️' : '🌙'}
    </button>
  );
}
