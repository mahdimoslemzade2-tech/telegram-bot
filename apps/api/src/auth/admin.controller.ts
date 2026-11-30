import {
  Controller,
  Post,
  Param,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';

/**
 * Admin registration decisions (approve/reject).
 * DEV ONLY guard: requires header `x-admin-role: ADMIN`.
 * Production: replace with a real admin session + MFA (TOTP) check.
 */
@Controller('api/v1/admin/users')
export class AdminController {
  constructor(private readonly auth: AuthService) {}

  @Post(':userId/approve')
  approve(@Param('userId') userId: string, @Headers('x-admin-role') role?: string) {
    this.requireAdmin(role);
    return this.auth.setRegistrationStatus(userId, 'APPROVED', 'dev-admin');
  }

  @Post(':userId/reject')
  reject(@Param('userId') userId: string, @Headers('x-admin-role') role?: string) {
    this.requireAdmin(role);
    return this.auth.setRegistrationStatus(userId, 'REJECTED', 'dev-admin');
  }

  private requireAdmin(role?: string) {
    if (role !== 'ADMIN') {
      throw new UnauthorizedException('Admin role required');
    }
  }
}
