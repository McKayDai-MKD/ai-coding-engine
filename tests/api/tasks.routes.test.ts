/**
 * Tasks API 路由测试
 *
 * 严格 TDD：一次一个测试
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';

describe('Tasks API', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api', createApiRouter());
  });

  describe('GET /api/tasks', () => {
    it('应该返回任务列表', async () => {
      const response = await request(app).get('/api/tasks');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('tasks');
      expect(response.body.data).toHaveProperty('total');
    });

    it('应该支持分页参数', async () => {
      const response = await request(app).get('/api/tasks?limit=10&offset=0');

      expect(response.status).toBe(200);
      expect(response.body.data.limit).toBe(10);
      expect(response.body.data.offset).toBe(0);
    });
  });

  describe('POST /api/tasks', () => {
    it('应该创建新任务', async () => {
      const response = await request(app)
        .post('/api/tasks')
        .send({ name: 'Test Task', description: 'Test description' });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.name).toBe('Test Task');
    });

    it('应该拒绝无名称的任务', async () => {
      const response = await request(app)
        .post('/api/tasks')
        .send({ description: 'Test description' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/tasks/:id', () => {
    it('应该返回指定任务', async () => {
      // 先创建任务
      const createResponse = await request(app)
        .post('/api/tasks')
        .send({ name: 'Task to Get' });

      const taskId = createResponse.body.data.id;

      const response = await request(app).get(`/api/tasks/${taskId}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(taskId);
    });

    it('应该返回 404 对于不存在的任务', async () => {
      const response = await request(app).get('/api/tasks/nonexistent-id');

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/tasks/:id/status', () => {
    it('应该更新任务状态', async () => {
      // 先创建任务
      const createResponse = await request(app)
        .post('/api/tasks')
        .send({ name: 'Task to Update' });

      const taskId = createResponse.body.data.id;

      const response = await request(app)
        .patch(`/api/tasks/${taskId}/status`)
        .send({ status: 'running' });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('running');
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('应该删除任务', async () => {
      // 先创建任务
      const createResponse = await request(app)
        .post('/api/tasks')
        .send({ name: 'Task to Delete' });

      const taskId = createResponse.body.data.id;

      const response = await request(app).delete(`/api/tasks/${taskId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});