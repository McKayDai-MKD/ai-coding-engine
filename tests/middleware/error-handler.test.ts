/**
 * Error Handler 中间件测试
 *
 * 严格 TDD：一次一个测试
 */

import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { errorHandler, AppError } from '../../src/middleware/error-handler';

describe('Error Handler Middleware', () => {
  let app: express.Application;

  describe('AppError', () => {
    it('应该创建应用错误', () => {
      const error = new AppError('Test error', 400);

      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(400);
    });

    it('应该有正确的名称', () => {
      const error = new AppError('Test error', 400);

      expect(error.name).toBe('AppError');
    });
  });

  describe('错误处理', () => {
    beforeEach(() => {
      app = express();

      // 测试路由
      app.get('/error', () => {
        throw new Error('Something went wrong');
      });

      app.get('/app-error', () => {
        throw new AppError('Custom error', 403);
      });

      app.get('/sync-error', (_req: Request, _res: Response, next: NextFunction) => {
        // 模拟异步错误
        setImmediate(() => {
          next(new Error('Async error'));
        });
      });

      app.use(errorHandler);
    });

    it('应该处理同步错误', async () => {
      const response = await request(app).get('/error');

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');
    });

    it('应该处理 AppError', async () => {
      const response = await request(app).get('/app-error');

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('Custom error');
    });

    it('应该处理异步错误', async () => {
      const response = await request(app).get('/sync-error');

      expect(response.status).toBe(500);
    });

    it('应该返回正确的错误格式', async () => {
      const response = await request(app).get('/error');

      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('生产环境', () => {
    const originalEnv = process.env.NODE_ENV;

    beforeEach(() => {
      process.env.NODE_ENV = 'production';
      app = express();
      app.get('/error', () => {
        throw new Error('Secret internal error');
      });
      app.use(errorHandler);
    });

    afterEach(() => {
      process.env.NODE_ENV = originalEnv;
    });

    it('应该隐藏敏感错误信息', async () => {
      const response = await request(app).get('/error');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Internal Server Error');
      expect(response.body.error).not.toContain('Secret');
    });
  });

  describe('开发环境', () => {
    const originalEnv = process.env.NODE_ENV;

    beforeEach(() => {
      process.env.NODE_ENV = 'development';
      app = express();
      app.get('/error', () => {
        throw new Error('Development error with details');
      });
      app.use(errorHandler);
    });

    afterEach(() => {
      process.env.NODE_ENV = originalEnv;
    });

    it('应该显示详细错误信息', async () => {
      const response = await request(app).get('/error');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Development error with details');
    });
  });
});