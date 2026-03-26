/**
 * Metrics API 路由测试
 *
 * 严格 TDD：一次一个测试
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';

describe('Metrics API', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api', createApiRouter());
  });

  describe('GET /api/metrics', () => {
    it('应该返回指标数据', async () => {
      const response = await request(app).get('/api/metrics');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('应该包含请求统计', async () => {
      const response = await request(app).get('/api/metrics');

      expect(response.body.data).toHaveProperty('requests');
    });

    it('应该包含响应时间', async () => {
      const response = await request(app).get('/api/metrics');

      expect(response.body.data).toHaveProperty('responseTime');
    });

    it('应该包含错误率', async () => {
      const response = await request(app).get('/api/metrics');

      expect(response.body.data).toHaveProperty('errorRate');
    });

    it('应该包含系统资源', async () => {
      const response = await request(app).get('/api/metrics');

      expect(response.body.data).toHaveProperty('system');
      expect(response.body.data.system).toHaveProperty('memory');
      expect(response.body.data.system).toHaveProperty('cpu');
    });
  });

  describe('GET /api/metrics/prometheus', () => {
    it('应该返回 Prometheus 格式', async () => {
      const response = await request(app).get('/api/metrics/prometheus');

      expect(response.status).toBe(200);
      expect(response.text).toContain('# HELP');
      expect(response.text).toContain('# TYPE');
    });
  });
});