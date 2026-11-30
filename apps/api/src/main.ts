import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadConfig } from '@g95/config';

async function bootstrap() {
  const config = loadConfig();
  const app = await NestFactory.create(AppModule);
  // Permissive CORS for dev/PWA/Capacitor. Restrict in production.
  app.enableCors({
    origin: true,
    credentials: false,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-role', 'x-forwarded-for'],
  });
  await app.listen(config.port, '0.0.0.0');
  // eslint-disable-next-line no-console
  console.log(`G95 API listening on :${config.port} (env=${config.nodeEnv})`);
}

void bootstrap();
