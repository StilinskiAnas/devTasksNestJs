/**
 * E2E Test Utilities
 * ====================
 * Helper functions for setting up and tearing down E2E tests.
 *
 * KEY CONCEPT: E2E Tests in NestJS
 * Unlike unit tests (which mock dependencies), E2E tests spin up
 * the full NestJS application and make real HTTP requests using supertest.
 * They test the complete request lifecycle: middleware → guards →
 * interceptors → pipes → controller → service → database.
 */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

/**
 * Create a test application instance.
 * Mirrors the setup in main.ts but for testing.
 */
export async function createTestApp(): Promise<INestApplication> {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();

  // Apply the same global pipes as main.ts
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.setGlobalPrefix('api', {
    exclude: ['health'],
  });

  await app.init();
  return app;
}

/**
 * Register a user and get an auth token for testing.
 */
export async function getAuthToken(
  app: INestApplication,
  userData?: {
    email?: string;
    password?: string;
    firstName?: string;
    lastName?: string;
  },
): Promise<string> {
  const defaultUser = {
    email: `test-${Date.now()}@example.com`,
    password: 'Password123',
    firstName: 'Test',
    lastName: 'User',
    ...userData,
  };

  const response = await request(app.getHttpServer())
    .post('/api/auth/register')
    .send(defaultUser)
    .expect(201);

  return response.body.data?.accessToken || response.body.accessToken;
}
