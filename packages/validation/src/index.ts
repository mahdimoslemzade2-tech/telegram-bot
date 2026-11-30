import { z } from 'zod';

/** Iranian mobile number in E.164 format: +98 followed by 10 digits starting with 9 */
export const phoneSchema = z
  .string()
  .regex(/^\+989\d{9}$/, 'Phone must be Iranian E.164 format (+989XXXXXXXXX)');

export const accessCodeSchema = z
  .string()
  .min(8)
  .max(64)
  .regex(/^[A-Za-z0-9-]+$/, 'Access code may contain letters, digits and dashes');

export const otpCodeSchema = z
  .string()
  .regex(/^\d{6}$/, 'OTP must be exactly 6 digits');

export const nameSchema = z
  .string()
  .trim()
  .min(1)
  .max(50);

export const verifyAccessCodeSchema = z.object({
  code: accessCodeSchema,
});

export const requestOtpSchema = z.object({
  phone: phoneSchema,
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: otpCodeSchema,
});

export const registerSchema = z.object({
  accessCode: accessCodeSchema,
  phone: phoneSchema,
  firstName: nameSchema,
  lastName: nameSchema,
  otpCode: otpCodeSchema,
});

export type VerifyAccessCodeDto = z.infer<typeof verifyAccessCodeSchema>;
export type RequestOtpDto = z.infer<typeof requestOtpSchema>;
export type VerifyOtpDto = z.infer<typeof verifyOtpSchema>;
export type RegisterDto = z.infer<typeof registerSchema>;
