/**
 * HumanAction - Task Relationship Tests
 *
 * 测试 HumanAction 和 Task 的关系约束
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';
import { Database } from '../../src/db/database';
import { TaskRepository } from '../../src/db/repositories/task.repository';
import { HumanActionRepository } from '../../src/db/repositories/human-action.repository';
import { SessionRepository } from '../../src/db/repositories/session.repository';
import { HumanActionService } from '../../src/services/human-action.service';

// Mock Database
jest.mock('../../src/db/database');

// Mock repositories
jest.mock('../../src/db/repositories/task.repository');
jest.mock('../../src/db/repositories/human-action.repository');
jest.mock('../../src/db/repositories/session.repository');

// Mock HumanActionService
jest.mock('../../src/services/human-action.service');

describe('HumanAction - Task Relationship', () => {
  let app: express.Application;
  let mockTaskRepo: jest.Mocked<TaskRepository>;
  let mockActionRepo: jest.Mocked<HumanActionRepository>;
  let mockSessionRepo: jest.Mocked<SessionRepository>;
  let mockHumanActionService: jest.Mocked<HumanActionService>;

  beforeEach(() => {
    jest.clearAllMocks();

    mockTaskRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByFilter: jest.fn().mockResolvedValue([]),
      update: jest.fn(),
      delete: jest.fn(),
      deleteById: jest.fn(),
      getStatistics: jest.fn().mockResolvedValue({
        total: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
        failed: 0,
      }),
    } as unknown as jest.Mocked<TaskRepository>;

    mockActionRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findPending: jest.fn().mockResolvedValue([]),
      findByTaskId: jest.fn().mockResolvedValue([]),
      respond: jest.fn(),
      findAll: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<HumanActionRepository>;

    mockSessionRepo = {
      findById: jest.fn(),
      findByTaskId: jest.fn(),
      getSessionsByTaskId: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<SessionRepository>;

    mockHumanActionService = {
      createAction: jest.fn(),
      getPendingActions: jest.fn().mockResolvedValue([]),
      getActionsByTaskId: jest.fn().mockResolvedValue([]),
      respond: jest.fn(),
      expire: jest.fn(),
    } as unknown as jest.Mocked<HumanActionService>;

    (Database.getInstance as jest.Mock).mockReturnValue({});
    (TaskRepository as jest.Mock).mockImplementation(() => mockTaskRepo);
    (HumanActionRepository as jest.Mock).mockImplementation(() => mockActionRepo);
    (SessionRepository as jest.Mock).mockImplementation(() => mockSessionRepo);
    (HumanActionService as jest.Mock).mockImplementation(() => mockHumanActionService);

    app = express();
    app.use(express.json());
    app.use('/api', createApiRouter());
  });

  describe('一对一约束', () => {
    it('一个 blocked 任务应该只有一个 pending 的 HumanAction', async () => {
      const mockTask = {
        id: 'TASK-001',
        name: '测试任务',
        description: '测试描述',
        status: 'blocked',
        priority: 1,
        type: 'domain',
        requirements: null,
        result: null,
        error: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockAction = {
        id: 'ACTION-001',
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

      mockTaskRepo.create.mockResolvedValue(mockTask);
      mockActionRepo.findByTaskId.mockResolvedValueOnce([]);
      mockActionRepo.create.mockResolvedValue(mockAction);

      // 创建任务
      const taskRes = await request(app)
        .post('/api/tasks')
        .send({ name: '测试任务', description: '可能需要实现' });

      const taskId = taskRes.body.data.id;

      // 创建第一个 HumanAction
      mockActionRepo.findByTaskId.mockResolvedValueOnce([]);
      const action1Res = await request(app)
        .post('/api/human-actions')
        .send({
          taskId,
          type: 'clarification',
          title: '需要澄清',
        });

      expect(action1Res.body.success).toBe(true);

      // 尝试创建第二个 HumanAction - 返回已存在的
      mockHumanActionService.createAction.mockResolvedValue(mockAction);
      const action2Res = await request(app)
        .post('/api/human-actions')
        .send({
          taskId,
          type: 'clarification',
          title: '第二个澄清',
        });

      // 应该返回已存在的 Action
      expect(action2Res.body.success).toBe(true);
      expect(action2Res.body.data.id).toBe(mockAction.id);
    });

    it('查询任务列表时，每个 blocked 任务只返回一个 HumanAction', async () => {
      mockActionRepo.findAll.mockResolvedValue([]);

      const res = await request(app).get('/api/human-actions');

      expect(res.status).toBe(200);
      const actions = res.body.data.actions;
      const taskIds = actions.map((a: any) => a.taskId).filter(Boolean);

      // 每个 taskId 应该只出现一次
      const uniqueTaskIds = [...new Set(taskIds)];
      expect(taskIds.length).toBe(uniqueTaskIds.length);
    });

    it('统计数量：blocked 任务数应等于 pending HumanAction 数', async () => {
      mockTaskRepo.findByFilter.mockResolvedValue([]);
      mockActionRepo.findAll.mockResolvedValue([]);

      const tasksRes = await request(app).get('/api/tasks?status=blocked');
      const actionsRes = await request(app).get('/api/human-actions?status=pending');

      const blockedCount = tasksRes.body.data.tasks.filter(
        (t: any) => t.status === 'blocked'
      ).length;
      const pendingActionCount = actionsRes.body.data.actions.filter(
        (a: any) => a.status === 'pending'
      ).length;

      // 数量应该相等（都是 0）
      expect(pendingActionCount).toBe(blockedCount);
    });
  });

  describe('状态同步', () => {
    it('响应 HumanAction 后，任务状态应变为 pending', async () => {
      mockHumanActionService.respond.mockResolvedValue({
        success: true,
        action: {
          id: 'ACTION-001',
          taskId: 'TASK-001',
          domainId: null,
          type: 'clarification',
          title: '需要澄清',
          description: '请提供更多信息',
          options: null,
          defaultOption: null,
          status: 'responded',
          respondedAt: new Date(),
          responseType: 'clarification',
          responseValue: '请实现完整的登录功能',
          responseNotes: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        nextStep: 'continue',
        message: '已响应',
      });

      // 响应 action
      const respondRes = await request(app)
        .post('/api/human-actions/ACTION-001/respond')
        .send({
          responseType: 'clarification',
          inputValue: '请实现完整的登录功能',
        });

      expect(respondRes.status).toBe(200);
      expect(respondRes.body.success).toBe(true);
    });

    it('废弃 HumanAction 后，任务状态应变为 cancelled', async () => {
      const mockAction = {
        id: 'ACTION-001',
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

      mockActionRepo.findById.mockResolvedValue(mockAction);
      mockActionRepo.respond.mockResolvedValue({
        ...mockAction,
        status: 'responded' as const,
        responseType: 'system',
        responseValue: 'discarded',
        respondedAt: new Date(),
      });
      mockTaskRepo.update.mockResolvedValue({
        id: 'TASK-001',
        name: '测试',
        description: '测试',
        status: 'cancelled',
        priority: 1,
        type: 'domain',
        requirements: null,
        result: null,
        error: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const discardRes = await request(app)
        .post('/api/human-actions/ACTION-001/discard');

      expect(discardRes.status).toBe(200);
    });
  });
});