/**
 * Rate Limiter 中间件测试
 *
 * 严格 TDD：一次一个测试
 */

import request from 'supertest';
import express from 'express';
import { rateLimiter } from '../../src/middleware/rate-limiter';

describe('Rate Limiter Middleware', () => {
  let app: express.Application;

  describe('配置', () => {
    it('应该使用默认配置', () => {
      const middleware = rateLimiter();

      expect(middleware).toBeDefined();
    });

    it('应该接受自定义配置', () => {
      const middleware = rateLimiter({
        windowMs: 60000,
        max: 100,
      });

      expect(middleware).toBeDefined();
    });
  });

  describe('限流功能', () => {
    beforeEach(() => {
      app = express();
      app.use(rateLimiter({ windowMs: 60000, max: 5 }));
      app.get('/test', (_req, res) => res.json({ ok: true }));
    });

    it('应该允许正常请求', async () => {
      const response = await request(app).get('/test');

      expect(response.status).toBe(200);
      expect(response.body.ok).toBe(true);
    });

    it('应该设置限流头', async () => {
      const response = await request(app).get('/test');

      expect(response.headers['x-ratelimit-limit']).toBeDefined();
      expect(response.headers['x-ratelimit-remaining']).toBeDefined();
    });

    it('应该在达到限制时返回 429', async () => {
      // 发送 5 次请求（达到限制）
      for (let i = 0; i < 5; i++) {
        await request(app).get('/test');
      }

      // 第 6 次应该被限制
      const response = await request(app).get('/test');

      expect(response.status).toBe(429);
      expect(response.body.error).toBeDefined();
    });

    it('应该返回剩余请求数', async () => {
      const response1 = await request(app).get('/test');
      expect(response1.headers['x-ratelimit-remaining']).toBe('4');

      const response2 = await request(app).get('/test');
      expect(response2.headers['x-ratelimit-remaining']).toBe('3');
    });
  });

  describe('跳过条件', () => {
    it('应该跳过指定路径', async () => {
      app = express();
      app.use(rateLimiter({
        windowMs: 60000,
        max: 1,
        skip: (req) => req.path === '/health',
      }));
      app.get('/health', (_req, res) => res.json({ ok: true }));
      app.get('/test', (_req, res) => res.json({ ok: true }));

      // /health 可以多次请求
      await request(app).get('/health');
      const healthResponse = await request(app).get('/health');
      expect(healthResponse.status).toBe(200);

      // /test 只能请求一次
      await request(app).get('/test');
      const testResponse = await request(app).get('/test');
      expect(testResponse.status).toBe(429);
    });
  });
});