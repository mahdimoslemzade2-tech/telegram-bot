/** Central environment configuration. All secrets come from env vars only. */
export interface AppConfig {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  redisUrl: string;
  otpProvider: 'dev' | 'iranian-sms';
  otpDevExposeCode: boolean;
  otpTtlSeconds: number;
  otpMaxAttempts: number;
  otpRateLimitPerHour: number;
  sessionTtlHours: number;
  accessCodePepper: string;
}

function int(name: string, fallback: number): number {
  const v = process.env[name];
  const n = v ? parseInt(v, 10) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

export function loadConfig(): AppConfig {
  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: int('PORT', 3000),
    databaseUrl: process.env.DATABASE_URL ?? 'postgresql://g95:CHANGE_ME@localhost:5432/g95',
    redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
    otpProvider: process.env.OTP_PROVIDER === 'iranian-sms' ? 'iranian-sms' : 'dev',
    otpDevExposeCode: process.env.OTP_DEV_EXPOSE_CODE !== 'false',
    otpTtlSeconds: int('OTP_TTL_SECONDS', 300),
    otpMaxAttempts: int('OTP_MAX_ATTEMPTS', 5),
    otpRateLimitPerHour: int('OTP_RATE_LIMIT_PER_HOUR', 5),
    sessionTtlHours: int('SESSION_TTL_HOURS', 24),
    accessCodePepper: process.env.ACCESS_CODE_PEPPER ?? 'dev-only-pepper',
  };
}
