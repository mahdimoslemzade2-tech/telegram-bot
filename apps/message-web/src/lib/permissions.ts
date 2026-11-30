'use client';
/**
 * Permission + native feature helpers.
 * Uses web APIs when running in browser/PWA, falls back to Capacitor plugins
 * when running as native APK.
 */

type CapPlugin = any;
function plugin(name: string): CapPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as any).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap.Plugins?.[name] ?? null;
}

export async function requestCamera(): Promise<boolean> {
  const cam = plugin('Camera');
  if (cam) {
    try {
      await cam.requestPermissions?.();
      return true;
    } catch { return false; }
  }
  try {
    const s = await navigator.mediaDevices?.getUserMedia({ video: true });
    s?.getTracks().forEach((t) => t.stop());
    return true;
  } catch { return false; }
}

export async function requestMic(): Promise<boolean> {
  try {
    const s = await navigator.mediaDevices?.getUserMedia({ audio: true });
    s?.getTracks().forEach((t) => t.stop());
    return true;
  } catch { return false; }
}

export async function pickPhotoFromGallery(): Promise<string | null> {
  // Returns a dataURL or null. In native APK this uses Capacitor Camera;
  // in browser it uses <input type=file>. We implement the browser path here
  // via a hidden input; Capacitor Camera plugin path is handled by native code.
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = () => {
      const f = inp.files?.[0];
      if (!f) return resolve(null);
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.readAsDataURL(f);
    };
    inp.click();
  });
}

export async function recordVoice(): Promise<{ dataUrl: string; duration: number } | null> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    const start = Date.now();
    mr.ondataavailable = (e) => chunks.push(e.data);
    return await new Promise((resolve) => {
      // Record for up to 30s or until stop() is called via button press.
      // For demo we auto-stop after 2 seconds so user sees it working.
      mr.start();
      setTimeout(() => {
        mr.stop();
        stream.getTracks().forEach((t) => t.stop());
      }, 2000);
      mr.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const r = new FileReader();
        r.onload = () => resolve({ dataUrl: r.result as string, duration: Math.round((Date.now() - start) / 1000) });
        r.readAsDataURL(blob);
      };
    });
  } catch { return null; }
}

export function haptic(ms = 8) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try { navigator.vibrate(ms); } catch { /* ignore */ }
  }
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours().toString().padStart(2, '0');
  const m = d.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

export function formatRelative(ts: number, lang: Lang): string {
  const diff = Date.now() - ts;
  if (diff < 60*1000) return lang === 'fa' ? 'الان' : 'now';
  if (diff < 60*MIN) return `${Math.floor(diff/(60*1000))}${lang === 'fa' ? ' دق' : 'm'}`;
  if (diff < 24*HOUR) return formatTime(ts);
  if (diff < 7*24*HOUR) {
    const days = ['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
    if (lang === 'fa') {
      const d = new Date(ts);
      return days[(d.getDay()+1)%7];
    }
    const daysEn = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    return daysEn[new Date(ts).getDay()];
  }
  const d = new Date(ts);
  return `${d.getMonth()+1}/${d.getDate()}`;
}

const MIN = 60*1000, HOUR = 60*MIN;
type Lang = import('./i18n').Lang;
