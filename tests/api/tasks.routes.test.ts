/**
 * Tasks API 路由测试
 *
 * 严格 TDD：一次一个测试
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';
import { Database } from '../../src/db/database';
import { TaskRepository } from '../../src/db/repositories/task.repository';
import { SessionRepository } from '../../src/db/repositories/session.repository';

// Mock Database
jest.mock('../../src/db/database');

// Mock repositories
jest.mock('../../src/db/repositories/task.repository');
jest.mock('../../src/db/repositories/session.repository');

describe('Tasks API', () => {
  let app: express.Application;
  let mockTaskRepo: jest.Mocked<TaskRepository>;
  let mockSessionRepo: jest.Mocked<SessionRepository>;

  const mockTasks = [
    {
      id: 'TASK-001',
      name: 'Test Task 1',
      description: 'Description 1',
      status: 'pending',
      priority: 1,
      type: 'domain',
      requirements: null,
      result: null,
      error: null,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'TASK-002',
      name: 'Test Task 2',
      description: 'Description 2',
      status: 'running',
      priority: 2,
      type: 'feature',
      requirements: null,
      result: null,
      error: null,
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
  ];

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Setup mock task repository
    mockTaskRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByFilter: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteById: jest.fn(),
      getStatistics: jest.fn(),
    } as unknown as jest.Mocked<TaskRepository>;

    mockSessionRepo = {
      findById: jest.fn(),
      findByTaskId: jest.fn(),
      getSessionsByTaskId: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<SessionRepository>;

    // Mock Database.getInstance
    (Database.getInstance as jest.Mock).mockReturnValue({});

    // Mock TaskRepository constructor
    (TaskRepository as jest.Mock).mockImplementation(() => mockTaskRepo);
    (SessionRepository as jest.Mock).mockImplementation(() => mockSessionRepo);

    // Create app
    app = express();
    app.use(express.json());
    app.use('/api', createApiRouter());
  });

  describe('GET /api/tasks', () => {
    it('应该返回任务列表', async () => {
      mockTaskRepo.findByFilter.mockResolvedValue(mockTasks);

      const response = await request(app).get('/api/tasks');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('tasks');
      expect(response.body.data).toHaveProperty('total');
    });

    it('应该支持分页参数', async () => {
      mockTaskRepo.findByFilter.mockResolvedValue(mockTasks);

      const response = await request(app).get('/api/tasks?limit=10&offset=0');

      expect(response.status).toBe(200);
      expect(response.body.data.limit).toBe(10);
      expect(response.body.data.offset).toBe(0);
    });
  });

  describe('POST /api/tasks', () => {
    it('应该创建新任务', async () => {
      const newTask = {
        id: 'TASK-NEW',
        name: 'Test Task',
        description: 'Test description',
        status: 'pending',
        priority: 2,
        type: 'domain',
        requirements: null,
        result: null,
        error: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockTaskRepo.create.mockResolvedValue(newTask);

      const response = await request(app)
        .post('/api/tasks')
        .send({ name: 'Test Task', description: 'Test description' });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.name).toBe('Test Task');
    });

    it('应该拒绝无名称的任务', async () => {
      const response = await request(app)
        .post('/api/tasks')
        .send({ description: 'Test description' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/tasks/:id', () => {
    it('应该返回指定任务', async () => {
      mockTaskRepo.findById.mockResolvedValue(mockTasks[0]);
      mockSessionRepo.getSessionsByTaskId.mockResolvedValue([]);

      const response = await request(app).get('/api/tasks/TASK-001');

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe('TASK-001');
    });

    it('应该返回 404 对于不存在的任务', async () => {
      mockTaskRepo.findById.mockResolvedValue(null);

      const response = await request(app).get('/api/tasks/nonexistent-id');

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/tasks/:id/status', () => {
    it('应该更新任务状态', async () => {
      const updatedTask = {
        ...mockTasks[0],
        status: 'running',
      };
      mockTaskRepo.findById.mockResolvedValue(mockTasks[0]);
      mockTaskRepo.update.mockResolvedValue(updatedTask);

      const response = await request(app)
        .patch('/api/tasks/TASK-001/status')
        .send({ status: 'running' });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('running');
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('应该删除任务', async () => {
      mockTaskRepo.deleteById.mockResolvedValue(true);

      const response = await request(app).delete('/api/tasks/TASK-001');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});