/**
 * Agents API 路由测试
 *
 * 严格 TDD：一次一个测试
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';

describe('Agents API', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api', createApiRouter());
  });

  describe('GET /api/agents', () => {
    it('应该返回 Agent 列表', async () => {
      const response = await request(app).get('/api/agents');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('agents');
      expect(response.body.data).toHaveProperty('total');
    });
  });

  describe('GET /api/agents/:type', () => {
    it('应该返回指定类型的 Agent 信息', async () => {
      const response = await request(app).get('/api/agents/orchestrator');

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('type', 'orchestrator');
    });

    it('应该返回 404 对于未知 Agent 类型', async () => {
      const response = await request(app).get('/api/agents/unknown');

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/agents/:type/start', () => {
    it('应该启动 Agent', async () => {
      const response = await request(app).post('/api/agents/builder/start');

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('status', 'running');
    });
  });

  describe('POST /api/agents/:type/stop', () => {
    it('应该停止 Agent', async () => {
      const response = await request(app).post('/api/agents/builder/stop');

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('status', 'stopped');
    });
  });

  describe('GET /api/agents/:type/logs', () => {
    it('应该返回 Agent 日志', async () => {
      const response = await request(app).get('/api/agents/builder/logs');

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('logs');
    });
  });
});