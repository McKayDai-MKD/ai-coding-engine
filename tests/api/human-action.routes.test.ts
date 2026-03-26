/**
 * Human Action API 路由测试
 *
 * TDD: 测试先行
 */

import express, { Application } from 'express';
import request from 'supertest';
import { createApiRouter } from '../../src/api/routes';

// Track last inserted data
let lastInsertedData: Record<string, unknown> = {};

// Mock database with proper return values
const mockDb = {
  insert: jest.fn().mockImplementation((table: string, data: Record<string, unknown>) => {
    lastInsertedData = { ...data };
    return Promise.resolve(undefined);
  }),
  update: jest.fn().mockResolvedValue(1),
  findById: jest.fn().mockImplementation((table: string, id: string) => {
    if (table === 'human_actions') {
      // Return the last inserted data with the id
      return Promise.resolve({
        id,
        task_id: lastInsertedData.task_id || 'TASK-001',
        domain_id: lastInsertedData.domain_id || null,
        type: lastInsertedData.type || 'clarification',
        title: lastInsertedData.title || '测试请求',
        description: lastInsertedData.description || '测试描述',
        options: lastInsertedData.options || null,
        default_option: lastInsertedData.default_option || null,
        status: lastInsertedData.status || 'pending',
        responded_at: null,
        response_type: null,
        response_value: null,
        response_notes: null,
        created_at: new Date(),
        updated_at: new Date(),
      });
    }
    return Promise.resolve(null);
  }),
  findAll: jest.fn().mockResolvedValue([]),
  query: jest.fn().mockResolvedValue([]),
  queryOne: jest.fn().mockResolvedValue(null),
  count: jest.fn().mockResolvedValue(0),
};

jest.mock('../../src/db/database', () => ({
  Database: {
    getInstance: jest.fn(() => mockDb),
  },
}));

describe('Human Action API', () => {
  let app: Application;

  beforeEach(() => {
    jest.clearAllMocks();
    lastInsertedData = {};
    app = express();
    app.use(express.json());
    app.use('/api', createApiRouter());
  });

  describe('GET /api/human-actions', () => {
    it('应该返回所有待处理的人类介入请求', async () => {
      mockDb.findAll.mockResolvedValueOnce([]);

      const response = await request(app)
        .get('/api/human-actions');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('actions');
    });

    it('应该支持分页参数', async () => {
      mockDb.findAll.mockResolvedValueOnce([]);

      const response = await request(app)
        .get('/api/human-actions?limit=10&offset=0');

      expect(response.status).toBe(200);
    });
  });

  describe('GET /api/human-actions/:id', () => {
    it('应该返回单个介入请求详情', async () => {
      const response = await request(app)
        .get('/api/human-actions/ACTION-TEST');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('不存在返回 404', async () => {
      mockDb.findById.mockResolvedValueOnce(null);

      const response = await request(app)
        .get('/api/human-actions/ACTION-NOTEXIST');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/human-actions', () => {
    it('应该创建新的介入请求', async () => {
      const response = await request(app)
        .post('/api/human-actions')
        .send({
          taskId: 'TASK-001',
          type: 'clarification',
          title: '需求不明确',
          description: '请提供更详细的需求描述',
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.type).toBe('clarification');
    });

    it('应该创建带选项的 choice 类型请求', async () => {
      const response = await request(app)
        .post('/api/human-actions')
        .send({
          taskId: 'TASK-002',
          type: 'choice',
          title: '选择技术方案',
          options: [
            { id: 'opt1', label: '方案A' },
            { id: 'opt2', label: '方案B' },
          ],
          defaultOption: 'opt1',
        });

      expect(response.status).toBe(201);
      expect(response.body.data.type).toBe('choice');
    });

    it('缺少必填字段返回 400', async () => {
      const response = await request(app)
        .post('/api/human-actions')
        .send({
          taskId: 'TASK-001',
          // 缺少 type 和 title
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('无效类型返回 400', async () => {
      const response = await request(app)
        .post('/api/human-actions')
        .send({
          taskId: 'TASK-001',
          type: 'invalid_type',
          title: '测试',
        });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/human-actions/:id/respond', () => {
    it('应该处理 choice 类型响应', async () => {
      mockDb.findById.mockResolvedValueOnce({
        id: 'ACTION-CHOICE',
        task_id: 'TASK-003',
        type: 'choice',
        title: '选择方案',
        options: JSON.stringify([
          { id: 'opt1', label: '方案A' },
          { id: 'opt2', label: '方案B' },
        ]),
        status: 'pending',
        created_at: new Date(),
      });

      const response = await request(app)
        .post('/api/human-actions/ACTION-CHOICE/respond')
        .send({
          responseType: 'choice',
          selectedOption: 'opt1',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('应该处理 input 类型响应', async () => {
      mockDb.findById.mockResolvedValueOnce({
        id: 'ACTION-INPUT',
        task_id: 'TASK-004',
        type: 'input',
        title: '请输入API密钥',
        status: 'pending',
        created_at: new Date(),
      });

      const response = await request(app)
        .post('/api/human-actions/ACTION-INPUT/respond')
        .send({
          responseType: 'input',
          inputValue: 'test-api-key-123',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('无效请求体返回 400', async () => {
      const response = await request(app)
        .post('/api/human-actions/ACTION-TEST/respond')
        .send({
          // 缺少 responseType
        });

      expect(response.status).toBe(400);
    });

    it('已响应返回 409 Conflict', async () => {
      mockDb.findById.mockResolvedValueOnce({
        id: 'ACTION-DONE',
        task_id: 'TASK-005',
        type: 'input',
        title: '测试',
        status: 'responded',
        created_at: new Date(),
      });

      const response = await request(app)
        .post('/api/human-actions/ACTION-DONE/respond')
        .send({
          responseType: 'input',
          inputValue: 'test',
        });

      expect(response.status).toBe(409);
    });

    it('不存在的请求返回 404', async () => {
      mockDb.findById.mockResolvedValueOnce(null);

      const response = await request(app)
        .post('/api/human-actions/ACTION-NOTEXIST/respond')
        .send({
          responseType: 'input',
          inputValue: 'test',
        });

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/human-actions/task/:taskId', () => {
    it('应该返回任务相关的所有介入请求', async () => {
      mockDb.findAll.mockResolvedValueOnce([]);

      const response = await request(app)
        .get('/api/human-actions/task/TASK-001');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});