/**
 * Human Action Discard and Defer API Tests
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';
import { Database } from '../../src/db/database';
import { TaskRepository } from '../../src/db/repositories/task.repository';
import { HumanActionRepository } from '../../src/db/repositories/human-action.repository';
import { SessionRepository } from '../../src/db/repositories/session.repository';

// Mock the Database
jest.mock('../../src/db/database');

// Mock repositories
jest.mock('../../src/db/repositories/task.repository');
jest.mock('../../src/db/repositories/human-action.repository');
jest.mock('../../src/db/repositories/session.repository');

describe('Human Action Discard and Defer API', () => {
  let app: express.Application;
  let mockActionRepo: jest.Mocked<HumanActionRepository>;

  const mockAction = {
    id: 'ACTION-TEST',
    taskId: 'TASK-001',
    domainId: null,
    type: 'clarification' as const,
    title: '需要澄清',
    description: null,
    options: null,
    defaultOption: null,
    status: 'pending' as const,
    respondedAt: null,
    responseType: null,
    responseValue: null,
    responseNotes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockActionRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findPending: jest.fn(),
      findByTaskId: jest.fn(),
      respond: jest.fn(),
      findAll: jest.fn(),
    } as unknown as jest.Mocked<HumanActionRepository>;

    const mockTaskRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByFilter: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteById: jest.fn(),
      getStatistics: jest.fn(),
    } as unknown as jest.Mocked<TaskRepository>;

    const mockSessionRepo = {
      findById: jest.fn(),
      findByTaskId: jest.fn(),
      getSessionsByTaskId: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<SessionRepository>;

    (Database.getInstance as jest.Mock).mockReturnValue({});
    (TaskRepository as jest.Mock).mockImplementation(() => mockTaskRepo);
    (HumanActionRepository as jest.Mock).mockImplementation(() => mockActionRepo);
    (SessionRepository as jest.Mock).mockImplementation(() => mockSessionRepo);

    app = express();
    app.use(express.json());
    app.use('/api', createApiRouter());
  });

  describe('POST /api/human-actions/:id/discard', () => {
    it('应该废弃任务并关闭介入请求', async () => {
      mockActionRepo.findById.mockResolvedValue(mockAction);
      mockActionRepo.respond.mockResolvedValue({
        ...mockAction,
        status: 'responded' as const,
        responseType: 'system',
        responseValue: 'discarded',
        respondedAt: new Date(),
      });

      const response = await request(app)
        .post('/api/human-actions/ACTION-TEST/discard');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.message).toBe('任务已废弃');
    });

    it('不存在的介入请求返回 404', async () => {
      mockActionRepo.findById.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/human-actions/NON-EXISTENT/discard');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('POST /api/human-actions/:id/defer', () => {
    it('应该成功延后处理', async () => {
      mockActionRepo.findById.mockResolvedValue(mockAction);

      const response = await request(app)
        .post('/api/human-actions/ACTION-TEST/defer');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.message).toBe('已延后处理');
    });

    it('不存在的介入请求返回 404', async () => {
      mockActionRepo.findById.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/human-actions/NON-EXISTENT/defer');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });
});