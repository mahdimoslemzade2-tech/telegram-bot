'use client';
import { LANGS, t, type Lang } from '@/lib/i18n';

export function LanguageSwitch({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div className="flex flex-wrap gap-2 justify-center">
      {LANGS.map((l) => (
        <button
          key={l.code}
          onClick={() => onChange(l.code)}
          className={
            'btn-ghost flex items-center gap-2 ' +
            (lang === l.code ? 'ring-2 ring-gblue-400' : '')
          }
        >
          <span className="text-lg">{l.flag}</span>
          <span className="text-sm font-medium">{l.label}</span>
        </button>
      ))}
    </div>
  );
}

export function LanguageLabel({ lang }: { lang: Lang }) {
  return <span>{t(lang, 'language')}</span>;
}
