'use client';
import { useState } from 'react';
import { GlassCard } from './GlassCard';
import { api, ApiError } from '@/lib/api';
import { t, type Lang } from '@/lib/i18n';

type Step = 'access' | 'phone' | 'otp' | 'name' | 'status';

interface Props {
  lang: Lang;
  onApproved: (user: { userId: string; phone: string; firstName: string; lastName: string }) => void;
}

export function AuthFlow({ lang, onApproved }: Props) {
  const [step, setStep] = useState<Step>('access');
  const [accessCode, setAccessCode] = useState('');
  const [phone, setPhone] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [userId, setUserId] = useState('');
  const [regStatus, setRegStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const mapErr = (e: unknown): string => {
    if (e instanceof ApiError) {
      const msg = e.body?.message;
      if (typeof msg === 'string') {
        if (msg.includes('Invalid access')) return t(lang, 'invalidAccessCode');
        if (msg.includes('OTP expired') || msg.includes('Invalid OTP')) return t(lang, 'invalidOtp');
        if (msg.includes('Validation failed')) {
          // inspect details if available
          const details = e.body?.details;
          if (details?.phone) return t(lang, 'invalidPhone');
        }
        if (msg.includes('Rate limit') || msg.includes('Too many')) return t(lang, 'rateLimited');
        return msg;
      }
      return t(lang, 'unknownError');
    }
    if (e instanceof TypeError) return t(lang, 'networkError');
    return t(lang, 'unknownError');
  };

  async function submitAccess() {
    setLoading(true); setError('');
    try {
      await api.verifyAccessCode(accessCode.trim());
      setStep('phone');
    } catch (e) { setError(mapErr(e)); } finally { setLoading(false); }
  }
  async function submitPhone() {
    setLoading(true); setError('');
    try {
      const r = await api.requestOtp(phone.trim());
      if (r.devOtp) setDevOtp(r.devOtp);
      setStep('otp');
    } catch (e) { setError(mapErr(e)); } finally { setLoading(false); }
  }
  function backFromOtp() {
    setStep('phone');
    setOtp('');
    setError('');
  }
  async function submitOtp() {
    setLoading(true); setError('');
    try {
      await api.verifyOtp(phone.trim(), otp.trim());
      setStep('name');
    } catch (e) { setError(mapErr(e)); } finally { setLoading(false); }
  }
  async function submitRegister() {
    setLoading(true); setError('');
    try {
      const r = await api.register({
        accessCode: accessCode.trim(),
        phone: phone.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        otpCode: otp.trim(),
      });
      setUserId(r.userId);
      setRegStatus(r.status);
      setStep('status');
    } catch (e) { setError(mapErr(e)); } finally { setLoading(false); }
  }

  async function checkStatus() {
    if (!userId) return;
    setLoading(true);
    try {
      const s = await api.registrationStatus(userId);
      setRegStatus(s.status);
      if (s.status === 'APPROVED') {
        onApproved({ userId, phone, firstName, lastName });
      }
    } catch (e) { setError(mapErr(e)); } finally { setLoading(false); }
  }

  return (
    <div className="max-w-md w-full mx-auto px-4 py-6">
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-2 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gblue-400 to-navy-700 flex items-center justify-center text-2xl shadow-glass">
            🔷
          </div>
        </div>
        <h1 className="text-2xl font-bold">{t(lang, 'appName')}</h1>
        <p className="text-sm opacity-75 mt-1">{t(lang, 'tagline')}</p>
      </div>

      <GlassCard>
        {step === 'access' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t(lang, 'accessCode')}</label>
              <p className="text-xs opacity-70 mb-2">{t(lang, 'accessCodeHint')}</p>
              <input
                autoFocus
                dir="ltr"
                className="glass-input w-full rounded-xl px-4 py-3 text-base"
                placeholder={t(lang, 'accessCodePh')}
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && accessCode && submitAccess()}
              />
            </div>
            <button className="btn-primary w-full" disabled={loading || !accessCode.trim()} onClick={submitAccess}>
              {loading ? '…' : t(lang, 'continue')}
            </button>
          </div>
        )}

        {step === 'phone' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t(lang, 'phoneNumber')}</label>
              <p className="text-xs opacity-70 mb-2">{t(lang, 'phoneHint')}</p>
              <input
                autoFocus
                inputMode="tel"
                dir="ltr"
                className="glass-input w-full rounded-xl px-4 py-3 text-base"
                placeholder={t(lang, 'phonePh')}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && phone && submitPhone()}
              />
            </div>
            <div className="flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => { setStep('access'); setError(''); }}>{t(lang, 'back')}</button>
              <button className="btn-primary flex-[2]" disabled={loading || !phone.trim()} onClick={submitPhone}>
                {loading ? '…' : t(lang, 'sendOtp')}
              </button>
            </div>
          </div>
        )}

        {step === 'otp' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t(lang, 'otpCode')}</label>
              <p className="text-xs opacity-70 mb-2">{t(lang, 'otpHint')}</p>
              <input
                autoFocus
                inputMode="numeric"
                maxLength={6}
                dir="ltr"
                className="glass-input w-full rounded-xl px-4 py-3 text-center text-2xl tracking-[0.5em]"
                placeholder="------"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && otp.length === 6 && submitOtp()}
              />
              {devOtp && (
                <div className="mt-2 p-2 rounded-lg bg-amber-400/10 border border-amber-400/30 text-xs">
                  <b>{t(lang, 'devOtpLabel')}:</b> <span dir="ltr" className="font-mono">{devOtp}</span>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button className="btn-ghost flex-1" onClick={backFromOtp} disabled={loading}>{t(lang, 'back')}</button>
              <button className="btn-primary flex-[2]" disabled={loading || otp.length !== 6} onClick={submitOtp}>
                {loading ? '…' : t(lang, 'continue')}
              </button>
            </div>
          </div>
        )}

        {step === 'name' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">{t(lang, 'firstName')}</label>
                <input
                  autoFocus
                  className="glass-input w-full rounded-xl px-4 py-3"
                  placeholder={t(lang, 'firstNamePh')}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t(lang, 'lastName')}</label>
                <input
                  className="glass-input w-full rounded-xl px-4 py-3"
                  placeholder={t(lang, 'lastNamePh')}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => { setStep('otp'); setError(''); }} disabled={loading}>{t(lang, 'back')}</button>
              <button
                className="btn-primary flex-[2]"
                disabled={loading || !firstName.trim() || !lastName.trim()}
                onClick={submitRegister}
              >
                {loading ? '…' : t(lang, 'register')}
              </button>
            </div>
          </div>
        )}

        {step === 'status' && (
          <div className="text-center space-y-4 py-2">
            {regStatus === 'PENDING' && (
              <>
                <div className="text-5xl">⏳</div>
                <h2 className="text-lg font-bold">{t(lang, 'pendingTitle')}</h2>
                <p className="text-sm opacity-80">{t(lang, 'pendingDesc')}</p>
                <button className="btn-primary w-full" onClick={checkStatus} disabled={loading}>
                  {loading ? '…' : '🔄'}
                </button>
              </>
            )}
            {regStatus === 'REJECTED' && (
              <>
                <div className="text-5xl">❌</div>
                <h2 className="text-lg font-bold">{t(lang, 'rejectedTitle')}</h2>
                <p className="text-sm opacity-80">{t(lang, 'rejectedDesc')}</p>
              </>
            )}
            {regStatus === 'APPROVED' && (
              <>
                <div className="text-5xl">✅</div>
                <h2 className="text-lg font-bold">{t(lang, 'approvedTitle')}</h2>
                <p className="text-sm opacity-80">{t(lang, 'approvedDesc')}</p>
              </>
            )}
          </div>
        )}

        {error && (
          <div className="mt-3 text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg p-2 animate-fade-in">
            ⚠️ {error}
          </div>
        )}
      </GlassCard>

      <p className="text-center text-xs opacity-60 mt-6 px-4">{t(lang, 'phaseNote')}</p>
    </div>
  );
}
