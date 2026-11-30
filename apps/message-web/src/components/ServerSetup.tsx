'use client';
import { useState } from 'react';
import { GlassCard } from './GlassCard';
import { api, setApiBase, getApiBase } from '@/lib/api';
import { t, type Lang } from '@/lib/i18n';

/**
 * First-run screen shown only when the app is running as a native APK
 * (Capacitor) with no API base URL configured, OR when the server is
 * unreachable. The user must enter the URL of a running G95 API.
 */
export function ServerSetup({ lang, onConnected }: { lang: Lang; onConnected: () => void }) {
  const [url, setUrl] = useState(getApiBase() || '');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  async function tryConnect() {
    if (!url.trim()) { setError(t(lang, 'invalidPhone')); return; }
    setChecking(true); setError('');
    setApiBase(url);
    // small delay to ensure storage commit
    await new Promise((r) => setTimeout(r, 50));
    try {
      const r = await api.health();
      if (r.status === 'ok') { onConnected(); return; }
      setError(t(lang, 'networkError'));
    } catch {
      setError(t(lang, 'networkError'));
    } finally { setChecking(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 safe-top safe-bottom">
      <div className="max-w-md w-full">
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">🔌</div>
          <h1 className="text-xl font-bold">{t(lang, 'appName')}</h1>
          <p className="text-sm opacity-70 mt-1" dir={lang === 'fa' || lang === 'ar' ? 'rtl' : 'ltr'}>
            {lang === 'fa' && 'آدرس سرور G95 API را وارد کنید'}
            {lang === 'en' && 'Enter the G95 API server URL'}
            {lang === 'es' && 'Introduce la URL del servidor G95 API'}
            {lang === 'ar' && 'أدخل عنوان خادم G95 API'}
          </p>
        </div>

        <GlassCard>
          <label className="block text-sm font-medium mb-2">
            {lang === 'fa' ? 'آدرس سرور' : lang === 'en' ? 'Server URL' : lang === 'es' ? 'URL del servidor' : 'عنوان الخادم'}
          </label>
          <input
            autoFocus
            dir="ltr"
            className="glass-input w-full rounded-xl px-4 py-3 text-base"
            placeholder="https://api.example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && tryConnect()}
          />
          <button
            className="btn-primary w-full mt-4"
            onClick={tryConnect}
            disabled={checking || !url.trim()}
          >
            {checking ? '…' : (lang === 'fa' ? 'اتصال' : lang === 'en' ? 'Connect' : lang === 'es' ? 'Conectar' : 'اتصال')}
          </button>
          {error && (
            <div className="mt-3 text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg p-2 animate-fade-in">
              ⚠️ {error}
            </div>
          )}
          <p className="mt-4 text-xs opacity-60 leading-relaxed">
            {lang === 'fa' && 'در حالت توسعه، سرور را روی کامپیوتر یا Codespaces اجرا کنید و آدرس اینترنتی آن را وارد کنید. بدون سرور فعال، بخش ثبت‌نام کار نخواهد کرد.'}
            {lang === 'en' && 'In development, run the API on your computer/Codespaces and enter its public URL. Without a running server, registration will not work.'}
            {lang === 'es' && 'En desarrollo, ejecuta la API en tu ordenador/Codespaces e introduce su URL pública. Sin servidor, el registro no funcionará.'}
            {lang === 'ar' && 'في وضع التطوير، قم بتشغيل الـAPI وأدخل عنوانها. بدون خادم يعمل، لن يعمل التسجيل.'}
          </p>
        </GlassCard>
      </div>
    </div>
  );
}
