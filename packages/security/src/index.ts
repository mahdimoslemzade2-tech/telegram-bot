import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

/**
 * Hash a short secret (OTP code / access code) with scrypt.
 * Format: scrypt$<saltHex>$<hashHex>
 */
export function hashSecret(secret: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(secret, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

/** Constant-time verification of a secret against hashSecret() output. */
export function verifySecret(secret: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  const actual = scryptSync(secret, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

/** Generate a random numeric OTP code of given length (default 6). */
export function generateOtp(length = 6): string {
  const max = 10 ** length;
  const n = randomBytes(4).readUInt32BE(0) % max;
  return n.toString().padStart(length, '0');
}

/** Generate a cryptographically random session token (hex, 32 bytes). */
export function generateToken(): string {
  return randomBytes(32).toString('hex');
}

/** SHA-256 hex digest — used to store session tokens at rest. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
