import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';
import { AuthRepository } from './auth.repository';

const PHONE = '+989121234567';
const ACCESS_CODE = 'G95-TEST-CODE-001';

describe('G95 Auth flow (access code -> OTP -> register -> admin decision)', () => {
  let app: INestApplication;
  let repo: AuthRepository;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    repo = moduleRef.get(AuthRepository);
    repo.seedAccessCode(ACCESS_CODE);
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /health returns ok', async () => {
    const res = await request(app.getHttpServer()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects an invalid access code', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/access-code/verify')
      .send({ code: 'WRONG-CODE-999' });
    expect(res.status).toBe(401);
  });

  it('accepts a valid access code', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/access-code/verify')
      .send({ code: ACCESS_CODE });
    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(true);
  });

  it('rejects invalid phone format with 400', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({ phone: '09121234567' });
    expect(res.status).toBe(400);
  });

  it('full flow: OTP request -> register -> PENDING -> admin approve -> APPROVED', async () => {
    const server = app.getHttpServer();

    const otpRes = await request(server)
      .post('/api/v1/auth/otp/request')
      .send({ phone: PHONE });
    expect(otpRes.status).toBe(200);
    const devOtp = otpRes.body.devOtp as string;
    expect(devOtp).toMatch(/^\d{6}$/);

    const regRes = await request(server)
      .post('/api/v1/auth/register')
      .send({
        accessCode: ACCESS_CODE,
        phone: PHONE,
        firstName: 'G95',
        lastName: 'User',
        otpCode: devOtp,
      });
    expect(regRes.status).toBe(201);
    expect(regRes.body.status).toBe('PENDING');
    const userId = regRes.body.userId as string;

    const statusRes = await request(server).get(`/api/v1/auth/registration/${userId}/status`);
    expect(statusRes.body.status).toBe('PENDING');

    const approveRes = await request(server)
      .post(`/api/v1/admin/users/${userId}/approve`)
      .set('x-admin-role', 'ADMIN');
    expect(approveRes.status).toBe(201);
    expect(approveRes.body.status).toBe('APPROVED');

    const status2 = await request(server).get(`/api/v1/auth/registration/${userId}/status`);
    expect(status2.body.status).toBe('APPROVED');
  });

  it('admin endpoints reject non-admin callers', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/users/some-id/approve');
    expect(res.status).toBe(401);
  });

  it('wrong OTP is rejected and attempts are capped', async () => {
    const server = app.getHttpServer();
    await request(server).post('/api/v1/auth/otp/request').send({ phone: PHONE });

    for (let i = 0; i < 5; i++) {
      const res = await request(server)
        .post('/api/v1/auth/otp/verify')
        .send({ phone: PHONE, code: '000000' });
      expect([401, 429]).toContain(res.status);
    }
    // 6th attempt must be rate-limited by attempt cap
    const res = await request(server)
      .post('/api/v1/auth/otp/verify')
      .send({ phone: PHONE, code: '000000' });
    expect(res.status).toBe(429);
  });

  it('access code is single-use: second registration with same code fails', async () => {
    const server = app.getHttpServer();
    const otp1 = await request(server).post('/api/v1/auth/otp/request').send({ phone: PHONE });
    const reg1 = await request(server)
      .post('/api/v1/auth/register')
      .send({
        accessCode: ACCESS_CODE,
        phone: PHONE,
        firstName: 'A',
        lastName: 'B',
        otpCode: otp1.body.devOtp,
      });
    expect(reg1.status).toBe(201);

    const phone2 = '+989122234567';
    const otp2 = await request(server).post('/api/v1/auth/otp/request').send({ phone: phone2 });
    const reg2 = await request(server)
      .post('/api/v1/auth/register')
      .send({
        accessCode: ACCESS_CODE,
        phone: phone2,
        firstName: 'C',
        lastName: 'D',
        otpCode: otp2.body.devOtp,
      });
    expect(reg2.status).toBe(401);
  });
});
