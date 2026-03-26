/**
 * Sessions API 路由测试
 *
 * 严格 TDD：一次一个测试
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';

describe('Sessions API', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api', createApiRouter());
  });

  describe('GET /api/sessions', () => {
    it('应该返回会话列表', async () => {
      const response = await request(app).get('/api/sessions');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('sessions');
    });

    it('应该支持分页参数', async () => {
      const response = await request(app).get('/api/sessions?limit=10&offset=0');

      expect(response.status).toBe(200);
      expect(response.body.data.limit).toBe(10);
      expect(response.body.data.offset).toBe(0);
    });
  });

  describe('POST /api/sessions', () => {
    it('应该创建新会话', async () => {
      const response = await request(app)
        .post('/api/sessions')
        .send({ task: 'TASK-ABC12345', agentType: 'builder' });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('status', 'created');
    });
  });

  describe('GET /api/sessions/:id', () => {
    it('应该返回指定会话', async () => {
      // 先创建会话
      const createResponse = await request(app)
        .post('/api/sessions')
        .send({ task: 'TASK-TEST123', agentType: 'verifier' });

      const sessionId = createResponse.body.data.id;

      const response = await request(app).get(`/api/sessions/${sessionId}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(sessionId);
    });

    it('应该返回 404 对于不存在的会话', async () => {
      const response = await request(app).get('/api/sessions/nonexistent-id');

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/sessions/:id', () => {
    it('应该删除会话', async () => {
      // 先创建会话
      const createResponse = await request(app)
        .post('/api/sessions')
        .send({ task: 'TASK-DELETE', agentType: 'builder' });

      const sessionId = createResponse.body.data.id;

      const response = await request(app).delete(`/api/sessions/${sessionId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});