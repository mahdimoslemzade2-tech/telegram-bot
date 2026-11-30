'use client';
import { GlassCard } from './GlassCard';
import { LanguageSwitch } from './LanguageSwitch';
import { t, type Lang } from '@/lib/i18n';

export function SplashScreen({ lang, setLang, onContinue, onDemo }: {
  lang: Lang;
  setLang: (l: Lang) => void;
  onContinue: () => void;
  onDemo?: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 safe-top safe-bottom">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-block mb-4 animate-pulse-soft">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-gblue-400 via-gblue-500 to-navy-700 flex items-center justify-center text-5xl shadow-glass">
              🔷
            </div>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t(lang, 'appName')}</h1>
          <p className="text-sm opacity-75 mt-2">{t(lang, 'tagline')}</p>
        </div>

        <GlassCard>
          <p className="text-center text-sm font-medium mb-4">{t(lang, 'chooseLang')}</p>
          <LanguageSwitch lang={lang} onChange={setLang} />
          <button className="btn-primary w-full mt-5" onClick={onContinue}>
            {t(lang, 'continue')} →
          </button>
          {onDemo && (
            <button
              className="btn-ghost w-full mt-2 text-sm flex items-center justify-center gap-2"
              onClick={onDemo}
            >
              🎮 <span>Demo mode (no server needed)</span>
            </button>
          )}
        </GlassCard>

        <p className="text-center text-xs opacity-50 mt-6 px-4">{t(lang, 'phaseNote')}</p>
      </div>
    </div>
  );
}
