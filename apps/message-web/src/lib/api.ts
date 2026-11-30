// API client.
// Priority for base URL:
//   1. window.__G95_API_BASE__ (runtime override)
//   2. localStorage 'g95-api-base' (user-set server URL)
//   3. NEXT_PUBLIC_API_BASE env (build-time)
//   4. '' (same-origin — works in dev/browser PWA served alongside API)

function resolveBase(): string {
  if (typeof window !== 'undefined') {
    const runtime = (window as any).__G95_API_BASE__;
    if (runtime) return runtime;
    try {
      const stored = window.localStorage.getItem('g95-api-base');
      if (stored) {
        const v = JSON.parse(stored);
        if (typeof v === 'string' && v.length) return v.replace(/\/$/, '');
      }
    } catch { /* ignore */ }
  }
  return (process.env.NEXT_PUBLIC_API_BASE || '').replace(/\/$/, '');
}

export function getApiBase(): string {
  return resolveBase();
}

export function setApiBase(base: string) {
  if (typeof window === 'undefined') return;
  const clean = base.trim().replace(/\/$/, '');
  window.localStorage.setItem('g95-api-base', JSON.stringify(clean));
}

export class ApiError extends Error {
  status: number;
  body: any;
  constructor(status: number, body: any) {
    super(body?.message || `HTTP ${status}`);
    this.status = status;
    this.body = body;
  }
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const base = resolveBase();
  const url = `${base}${path}`;
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let parsed: any = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = { message: text }; }
  if (!res.ok) throw new ApiError(res.status, parsed);
  return parsed as T;
}

export const api = {
  health: () => req<{ status: string }>('GET', '/health'),
  verifyAccessCode: (code: string) =>
    req<{ valid: true }>('POST', '/api/v1/auth/access-code/verify', { code }),
  requestOtp: (phone: string) =>
    req<{ expiresInSeconds: number; devOtp?: string }>('POST', '/api/v1/auth/otp/request', { phone }),
  verifyOtp: (phone: string, code: string) =>
    req<{ verified: true }>('POST', '/api/v1/auth/otp/verify', { phone, code }),
  register: (payload: {
    accessCode: string;
    phone: string;
    firstName: string;
    lastName: string;
    otpCode: string;
  }) =>
    req<{ userId: string; status: 'PENDING' | 'APPROVED' | 'REJECTED' }>(
      'POST',
      '/api/v1/auth/register',
      payload,
    ),
  registrationStatus: (userId: string) =>
    req<{ status: 'PENDING' | 'APPROVED' | 'REJECTED' }>(
      'GET',
      `/api/v1/auth/registration/${userId}/status`,
    ),
};
