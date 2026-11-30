import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { RegistrationStatus, UserRole } from '@g95/types';
import { hashSecret, verifySecret } from '@g95/security';

export interface AccessCodeRecord {
  id: string;
  codeHash: string;
  expiresAt: Date | null;
  usedAt: Date | null;
  revokedAt: Date | null;
}

export interface OtpRecord {
  id: string;
  phone: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  maxAttempts: number;
  consumedAt: Date | null;
  createdAt: Date;
}

export interface UserRecord {
  id: string;
  phone: string;
  firstName: string;
  lastName: string;
  status: RegistrationStatus;
  role: UserRole;
  createdAt: Date;
}

/**
 * In-memory repository for dev/test.
 * Production: replace with Prisma-backed implementation using the same
 * method signatures (see prisma/schema.prisma). Semantics are identical:
 * codes are stored hashed, OTPs expire, attempts are capped.
 */
@Injectable()
export class AuthRepository {
  private accessCodes: AccessCodeRecord[] = [];
  private otps: OtpRecord[] = [];
  private users: UserRecord[] = [];

  // ---- Access codes ----

  seedAccessCode(code: string, expiresAt: Date | null = null): AccessCodeRecord {
    const rec: AccessCodeRecord = {
      id: randomUUID(),
      codeHash: hashSecret(code),
      expiresAt,
      usedAt: null,
      revokedAt: null,
    };
    this.accessCodes.push(rec);
    return rec;
  }

  findAccessCodeByHashCheck(code: string): AccessCodeRecord | null {
    // Linear scan is fine for dev; production uses indexed lookup on codeHash.
    return this.accessCodes.find((c) => verifySecret(code, c.codeHash)) ?? null;
  }

  markAccessCodeUsed(rec: AccessCodeRecord): void {
    rec.usedAt = new Date();
  }

  // ---- OTP ----

  createOtp(phone: string, codeHash: string, ttlSeconds: number, maxAttempts: number): OtpRecord {
    const rec: OtpRecord = {
      id: randomUUID(),
      phone,
      codeHash,
      expiresAt: new Date(Date.now() + ttlSeconds * 1000),
      attempts: 0,
      maxAttempts,
      consumedAt: null,
      createdAt: new Date(),
    };
    this.otps.push(rec);
    return rec;
  }

  latestOtp(phone: string): OtpRecord | null {
    const list = this.otps.filter((o) => o.phone === phone && !o.consumedAt);
    return list.length ? list[list.length - 1] : null;
  }

  countOtpsSince(phone: string, since: Date): number {
    return this.otps.filter((o) => o.phone === phone && o.createdAt >= since).length;
  }

  // ---- Users ----

  createUser(data: Omit<UserRecord, 'id' | 'status' | 'role' | 'createdAt'>): UserRecord {
    const user: UserRecord = {
      ...data,
      id: randomUUID(),
      status: 'PENDING',
      role: 'USER',
      createdAt: new Date(),
    };
    this.users.push(user);
    return user;
  }

  findUserByPhone(phone: string): UserRecord | null {
    return this.users.find((u) => u.phone === phone) ?? null;
  }

  findUserById(id: string): UserRecord | null {
    return this.users.find((u) => u.id === id) ?? null;
  }

  setUserStatus(id: string, status: RegistrationStatus): UserRecord | null {
    const u = this.findUserById(id);
    if (!u) return null;
    u.status = status;
    return u;
  }
}
