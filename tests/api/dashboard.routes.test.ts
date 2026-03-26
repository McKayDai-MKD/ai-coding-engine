/**
 * Dashboard API 路由测试
 *
 * 严格 TDD：一次一个测试
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';

describe('Dashboard API', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api', createApiRouter());
  });

  describe('GET /api/dashboard', () => {
    it('应该返回仪表盘数据', async () => {
      const response = await request(app).get('/api/dashboard');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('应该包含系统状态', async () => {
      const response = await request(app).get('/api/dashboard');

      expect(response.body.data).toHaveProperty('status');
    });

    it('应该包含 Agent 统计', async () => {
      const response = await request(app).get('/api/dashboard');

      expect(response.body.data).toHaveProperty('agents');
      expect(response.body.data.agents).toHaveProperty('active');
      expect(response.body.data.agents).toHaveProperty('total');
    });

    it('应该包含任务统计', async () => {
      const response = await request(app).get('/api/dashboard');

      expect(response.body.data).toHaveProperty('tasks');
      expect(response.body.data.tasks).toHaveProperty('pending');
      expect(response.body.data.tasks).toHaveProperty('running');
      expect(response.body.data.tasks).toHaveProperty('completed');
    });

    it('应该包含内存使用信息', async () => {
      const response = await request(app).get('/api/dashboard');

      expect(response.body.data).toHaveProperty('memory');
      expect(response.body.data.memory).toHaveProperty('used');
      expect(response.body.data.memory).toHaveProperty('total');
    });

    it('应该包含运行时间', async () => {
      const response = await request(app).get('/api/dashboard');

      expect(response.body.data).toHaveProperty('uptime');
    });
  });
});