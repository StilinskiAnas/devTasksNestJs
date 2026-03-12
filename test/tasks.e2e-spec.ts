/**
 * Tasks E2E Tests
 * ==================
 * Tests the complete task management flow including CRUD and filtering.
 */
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { createTestApp, getAuthToken } from './test-utils';

describe('Tasks (e2e)', () => {
  let app: INestApplication;
  let authToken: string;
  let createdTaskId: string;

  beforeAll(async () => {
    app = await createTestApp();
    authToken = await getAuthToken(app);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/tasks', () => {
    it('should create a task', () => {
      return request(app.getHttpServer())
        .post('/api/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'E2E Test Task',
          description: 'Created by E2E test',
          priority: 'high',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.data || res.body).toHaveProperty('id');
          expect((res.body.data || res.body).title).toBe('E2E Test Task');
          createdTaskId = (res.body.data || res.body).id;
        });
    });

    it('should reject task without title', () => {
      return request(app.getHttpServer())
        .post('/api/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ description: 'No title' })
        .expect(400);
    });
  });

  describe('GET /api/tasks', () => {
    it('should return paginated tasks', () => {
      return request(app.getHttpServer())
        .get('/api/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          const body = res.body.data || res.body;
          expect(body).toHaveProperty('data');
          expect(body).toHaveProperty('meta');
        });
    });

    it('should filter tasks by status', () => {
      return request(app.getHttpServer())
        .get('/api/tasks?status=todo')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
    });

    it('should search tasks by title', () => {
      return request(app.getHttpServer())
        .get('/api/tasks?search=E2E')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
    });
  });

  describe('GET /api/tasks/:id', () => {
    it('should return a task by ID', async () => {
      if (!createdTaskId) return;

      return request(app.getHttpServer())
        .get(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
    });

    it('should return 400 for invalid UUID', () => {
      return request(app.getHttpServer())
        .get('/api/tasks/not-a-uuid')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);
    });
  });

  describe('PATCH /api/tasks/:id', () => {
    it('should update a task', async () => {
      if (!createdTaskId) return;

      return request(app.getHttpServer())
        .patch(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: 'in_progress' })
        .expect(200);
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('should soft-delete a task', async () => {
      if (!createdTaskId) return;

      return request(app.getHttpServer())
        .delete(`/api/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
    });
  });
});
