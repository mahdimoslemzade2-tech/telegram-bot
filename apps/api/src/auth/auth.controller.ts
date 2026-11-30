import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

class TooManyRequestsException extends HttpException {
  constructor(message = 'Too Many Requests') {
    super(message, HttpStatus.TOO_MANY_REQUESTS);
  }
}
import { AuthService } from './auth.service';
import { RateLimiter } from '../common/rate-limit';
import { ZodValidationPipe } from '../common/zod.pipe';
import {
  verifyAccessCodeSchema,
  requestOtpSchema,
  verifyOtpSchema,
  registerSchema,
} from '@g95/validation';

@Controller('api/v1/auth')
export class AuthController {
  private readonly limiter = new RateLimiter();

  constructor(private readonly auth: AuthService) {}

  @Post('access-code/verify')
  @HttpCode(200)
  verifyAccessCode(
    @Body(new ZodValidationPipe(verifyAccessCodeSchema)) body: { code: string },
    @Headers('x-forwarded-for') ip?: string,
  ) {
    this.guardRateLimit(`access-code:${ip ?? 'unknown'}`, 10, 60_000);
    return this.auth.verifyAccessCode(body.code);
  }

  @Post('otp/request')
  @HttpCode(200)
  requestOtp(
    @Body(new ZodValidationPipe(requestOtpSchema)) body: { phone: string },
    @Headers('x-forwarded-for') ip?: string,
  ) {
    this.guardRateLimit(`otp-req:${ip ?? 'unknown'}`, 10, 60_000);
    return this.auth.requestOtp(body.phone);
  }

  @Post('otp/verify')
  @HttpCode(200)
  verifyOtp(
    @Body(new ZodValidationPipe(verifyOtpSchema)) body: { phone: string; code: string },
    @Headers('x-forwarded-for') ip?: string,
  ) {
    this.guardRateLimit(`otp-verify:${ip ?? 'unknown'}`, 20, 60_000);
    return this.auth.verifyOtp(body.phone, body.code);
  }

  @Post('register')
  @HttpCode(201)
  register(
    @Body(new ZodValidationPipe(registerSchema)) body: Parameters<AuthService['register']>[0],
    @Headers('x-forwarded-for') ip?: string,
  ) {
    this.guardRateLimit(`register:${ip ?? 'unknown'}`, 10, 60_000);
    return this.auth.register(body);
  }

  @Get('registration/:userId/status')
  registrationStatus(@Param('userId') userId: string) {
    return this.auth.registrationStatus(userId);
  }

  private guardRateLimit(key: string, limit: number, windowMs: number) {
    if (!this.limiter.check(key, limit, windowMs)) {
      throw new TooManyRequestsException('Rate limit exceeded');
    }
  }
}
