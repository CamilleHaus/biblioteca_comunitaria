import { INestApplication, ValidationPipe } from '@nestjs/common';
import { buildValidationErrorResponse } from './common/validation.js';

/** Shared app configuration used by main.ts and the e2e tests. */
export function configureApp(app: INestApplication): void {
  app.enableCors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: buildValidationErrorResponse,
    }),
  );
}
