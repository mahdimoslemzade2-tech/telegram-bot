import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

class TooManyRequestsException extends HttpException {
  constructor(message = 'Too Many Requests') {
    super(message, HttpStatus.TOO_MANY_REQUESTS);
  }
}
import { AuthRepository } from './auth.repository';
import { AuditService } from '../audit/audit.service';
import { loadConfig } from '@g95/config';
import { hashSecret, verifySecret, generateOtp } from '@g95/security';
import type { RegisterDto } from '@g95/validation';

@Injectable()
export class AuthService {
  private readonly config = loadConfig();

  constructor(
    private readonly repo: AuthRepository,
    private readonly audit: AuditService,
  ) {}

  /** Step 1–2: validate an access code (single-use, expirable, revocable). */
  verifyAccessCode(code: string): { valid: true } {
    const rec = this.repo.findAccessCodeByHashCheck(code);
    if (!rec || rec.usedAt || rec.revokedAt) {
      throw new UnauthorizedException('Invalid access code');
    }
    if (rec.expiresAt && rec.expiresAt < new Date()) {
      throw new UnauthorizedException('Access code expired');
    }
    return { valid: true };
  }

  /**
   * Step 5: request an OTP for a phone number.
   * Production: sends via Iranian SMS gateway (OTP_PROVIDER=iranian-sms).
   * Dev: returns the code in the response so the flow is testable end-to-end.
   */
  requestOtp(phone: string): { expiresInSeconds: number; devOtp?: string } {
    const since = new Date(Date.now() - 60 * 60 * 1000);
    const recent = this.repo.countOtpsSince(phone, since);
    if (recent >= this.config.otpRateLimitPerHour) {
      throw new TooManyRequestsException('OTP request rate limit exceeded');
    }
    const code = generateOtp(6);
    this.repo.createOtp(phone, hashSecret(code), this.config.otpTtlSeconds, this.config.otpMaxAttempts);
    this.audit.log({ actorId: null, action: 'OTP_REQUESTED', targetType: 'PHONE', targetId: phone });
    const res: { expiresInSeconds: number; devOtp?: string } = {
      expiresInSeconds: this.config.otpTtlSeconds,
    };
    if (this.config.otpProvider === 'dev' && this.config.otpDevExposeCode) {
      res.devOtp = code;
    }
    return res;
  }

  /** Step 6: verify OTP (expiry + attempt cap enforced). */
  verifyOtp(phone: string, code: string): { verified: true } {
    const otp = this.repo.latestOtp(phone);
    if (!otp) throw new BadRequestException('No active OTP for this phone');
    if (otp.expiresAt < new Date()) throw new BadRequestException('OTP expired');
    if (otp.attempts >= otp.maxAttempts) {
      throw new TooManyRequestsException('Too many OTP attempts');
    }
    otp.attempts += 1;
    if (!verifySecret(code, otp.codeHash)) {
      throw new UnauthorizedException('Invalid OTP code');
    }
    otp.consumedAt = new Date();
    this.audit.log({ actorId: null, action: 'OTP_VERIFIED', targetType: 'PHONE', targetId: phone });
    return { verified: true };
  }

  /**
   * Steps 1–8: full registration.
   * Creates a PENDING user; an admin must approve before the account is usable.
   */
  register(dto: RegisterDto): { userId: string; status: 'PENDING' } {
    this.verifyAccessCode(dto.accessCode);
    this.verifyOtp(dto.phone, dto.otpCode);

    if (this.repo.findUserByPhone(dto.phone)) {
      throw new BadRequestException('Phone number already registered');
    }

    const rec = this.repo.findAccessCodeByHashCheck(dto.accessCode);
    if (rec) this.repo.markAccessCodeUsed(rec);

    const user = this.repo.createUser({
      phone: dto.phone,
      firstName: dto.firstName,
      lastName: dto.lastName,
    });
    this.audit.log({
      actorId: null,
      action: 'REGISTRATION_REQUESTED',
      targetType: 'USER',
      targetId: user.id,
      metadata: { phone: dto.phone },
    });
    return { userId: user.id, status: 'PENDING' };
  }

  registrationStatus(userId: string): { status: string } {
    const user = this.repo.findUserById(userId);
    if (!user) throw new NotFoundException('Registration not found');
    return { status: user.status };
  }

  /** Step 9: admin approve/reject. Production: real admin session + MFA (TOTP). */
  setRegistrationStatus(userId: string, status: 'APPROVED' | 'REJECTED', actorId: string) {
    const user = this.repo.setUserStatus(userId, status);
    if (!user) throw new NotFoundException('User not found');
    this.audit.log({
      actorId,
      action: status === 'APPROVED' ? 'REGISTRATION_APPROVED' : 'REGISTRATION_REJECTED',
      targetType: 'USER',
      targetId: userId,
    });
    return { userId, status };
  }
}
