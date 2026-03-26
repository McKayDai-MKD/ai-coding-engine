/**
 * Request Logger 中间件测试
 *
 * 严格 TDD：一次一个测试
 */

import request from 'supertest';
import express from 'express';
import { requestLogger } from '../../src/middleware/request-logger';

describe('Request Logger Middleware', () => {
  let app: express.Application;
  let loggedMessages: string[];

  beforeEach(() => {
    loggedMessages = [];
    app = express();

    // 捕获日志输出
    const originalLog = console.log;
    jest.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
      loggedMessages.push(args.join(' '));
    });

    app.use(requestLogger());
    app.get('/test', (_req, res) => res.json({ ok: true }));
    app.post('/data', (_req, res) => res.json({ created: true }));
    app.get('/error', (_req, res) => res.status(500).json({ error: 'failed' }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('日志记录', () => {
    it('应该记录请求方法', async () => {
      await request(app).get('/test');

      expect(loggedMessages.some(m => m.includes('GET'))).toBe(true);
    });

    it('应该记录请求路径', async () => {
      await request(app).get('/test');

      expect(loggedMessages.some(m => m.includes('/test'))).toBe(true);
    });

    it('应该记录响应状态码', async () => {
      await request(app).get('/test');

      expect(loggedMessages.some(m => m.includes('200'))).toBe(true);
    });

    it('应该记录响应时间', async () => {
      await request(app).get('/test');

      expect(loggedMessages.some(m => m.includes('ms'))).toBe(true);
    });
  });

  describe('不同 HTTP 方法', () => {
    it('应该记录 POST 请求', async () => {
      await request(app).post('/data');

      expect(loggedMessages.some(m => m.includes('POST'))).toBe(true);
    });

    it('应该记录错误响应', async () => {
      await request(app).get('/error');

      expect(loggedMessages.some(m => m.includes('500'))).toBe(true);
    });
  });

  describe('请求 ID', () => {
    it('应该生成请求 ID', async () => {
      const response = await request(app).get('/test');

      expect(response.headers['x-request-id']).toBeDefined();
    });

    it('应该使用现有请求 ID', async () => {
      const response = await request(app)
        .get('/test')
        .set('X-Request-ID', 'custom-id-123');

      expect(response.headers['x-request-id']).toBe('custom-id-123');
    });
  });
});