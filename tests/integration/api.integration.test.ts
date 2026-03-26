/**
 * API 集成测试
 *
 * 测试 REST API 端点
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';

describe('API Integration', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api', createApiRouter());
  });

  describe('Health Check', () => {
    it('应该返回健康状态', async () => {
      const response = await request(app).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('healthy');
    });
  });

  describe('Tasks API', () => {
    it('应该创建任务', async () => {
      const response = await request(app)
        .post('/api/tasks')
        .send({
          name: 'Test Task',
          description: 'Test description',
          priority: 'high',
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Test Task');
      expect(response.body.data.status).toBe('pending');
    });

    it('应该验证任务名称必填', async () => {
      const response = await request(app)
        .post('/api/tasks')
        .send({
          description: 'Test description',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('应该获取任务列表', async () => {
      const response = await request(app).get('/api/tasks');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.tasks).toBeDefined();
    });
  });

  describe('Project Status', () => {
    it('应该返回项目状态', async () => {
      const response = await request(app).get('/api/project/status');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.healthScore).toBeDefined();
    });
  });

  describe('Health Report', () => {
    it('应该返回健康报告', async () => {
      const response = await request(app).get('/api/health/report');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.overallScore).toBeDefined();
      expect(response.body.data.dimensions).toBeDefined();
    });
  });

  describe('System Control', () => {
    it('应该控制系统状态', async () => {
      const response = await request(app)
        .post('/api/system/control')
        .send({ action: 'start' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.action).toBe('start');
    });

    it('应该验证操作类型', async () => {
      const response = await request(app)
        .post('/api/system/control')
        .send({ action: 'invalid' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
});