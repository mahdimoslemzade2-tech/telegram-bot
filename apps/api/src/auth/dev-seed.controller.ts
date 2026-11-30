import { Controller, Post, Headers, UnauthorizedException } from '@nestjs/common';
import { AuthRepository } from './auth.repository';
import { loadConfig } from '@g95/config';

/**
 * Dev-only endpoint to seed a usable access code and list its value.
 * Active only when OTP_PROVIDER=dev — refuse in any other env.
 * Never expose this in production.
 */
@Controller('api/v1/dev')
export class DevSeedController {
  constructor(private readonly repo: AuthRepository) {}

  @Post('seed-access-code')
  seed(@Headers('x-admin-role') role?: string) {
    const cfg = loadConfig();
    if (cfg.otpProvider !== 'dev') {
      throw new UnauthorizedException('Dev endpoints disabled in this environment');
    }
    if (role !== 'ADMIN') throw new UnauthorizedException('Admin role required');
    const code = 'G95-DEV-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' +
                       Math.random().toString(36).slice(2, 6).toUpperCase();
    this.repo.seedAccessCode(code);
    return { code, note: 'Use this access code to register. Dev only.' };
  }
}
