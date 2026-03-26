/**
 * Input Validation 中间件测试
 *
 * 严格 TDD：一次一个测试
 */

import request from 'supertest';
import express from 'express';
import { validate, body, query, params } from '../../src/middleware/validator';

describe('Input Validation Middleware', () => {
  let app: express.Application;

  describe('body 验证', () => {
    beforeEach(() => {
      app = express();
      app.use(express.json());
      app.post('/users', validate(body('name').required(), body('email').required().isEmail()), (_req, res) => {
        res.json({ success: true });
      });
    });

    it('应该通过有效请求', async () => {
      const response = await request(app)
        .post('/users')
        .send({ name: 'John', email: 'john@example.com' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('应该拒绝缺少 name 的请求', async () => {
      const response = await request(app)
        .post('/users')
        .send({ email: 'john@example.com' });

      expect(response.status).toBe(400);
      expect(response.body.errors).toBeDefined();
    });

    it('应该拒绝无效 email 的请求', async () => {
      const response = await request(app)
        .post('/users')
        .send({ name: 'John', email: 'invalid-email' });

      expect(response.status).toBe(400);
      expect(response.body.errors).toBeDefined();
    });

    it('应该返回验证错误详情', async () => {
      const response = await request(app)
        .post('/users')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.errors).toHaveLength(2);
    });
  });

  describe('query 验证', () => {
    beforeEach(() => {
      app = express();
      app.get('/search', validate(query('q').required(), query('limit').isInt()), (_req, res) => {
        res.json({ success: true });
      });
    });

    it('应该通过有效查询参数', async () => {
      const response = await request(app).get('/search?q=test&limit=10');

      expect(response.status).toBe(200);
    });

    it('应该拒绝缺少 q 的请求', async () => {
      const response = await request(app).get('/search?limit=10');

      expect(response.status).toBe(400);
    });

    it('应该拒绝非整数 limit', async () => {
      const response = await request(app).get('/search?q=test&limit=abc');

      expect(response.status).toBe(400);
    });
  });

  describe('params 验证', () => {
    beforeEach(() => {
      app = express();
      app.get('/users/:id', validate(params('id').isUUID()), (_req, res) => {
        res.json({ success: true });
      });
    });

    it('应该通过有效的 UUID', async () => {
      const response = await request(app).get('/users/550e8400-e29b-41d4-a716-446655440000');

      expect(response.status).toBe(200);
    });

    it('应该拒绝无效的 UUID', async () => {
      const response = await request(app).get('/users/123');

      expect(response.status).toBe(400);
    });
  });

  describe('可选字段', () => {
    beforeEach(() => {
      app = express();
      app.use(express.json());
      app.post('/optional', validate(body('nickname').optional().maxLength(10)), (_req, res) => {
        res.json({ success: true });
      });
    });

    it('应该通过没有可选字段的请求', async () => {
      const response = await request(app).post('/optional').send({});

      expect(response.status).toBe(200);
    });

    it('应该拒绝超过最大长度的可选字段', async () => {
      const response = await request(app).post('/optional').send({ nickname: 'verylongnickname' });

      expect(response.status).toBe(400);
    });
  });
});