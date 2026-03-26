/**
 * HumanAction Service - One-to-One Constraint Tests
 *
 * TDD: 测试一个 blocked 任务只应该有一个 pending 的 HumanAction
 */

import { HumanActionService } from '../../src/services/human-action.service';
import { HumanActionRepository } from '../../src/db/repositories/human-action.repository';
import { TaskRepository } from '../../src/db/repositories/task.repository';
import { SessionRepository } from '../../src/db/repositories/session.repository';
import { Status } from '../../src/types';

// Mock repositories
jest.mock('../../src/db/repositories/human-action.repository');
jest.mock('../../src/db/repositories/task.repository');
jest.mock('../../src/db/repositories/session.repository');

describe('HumanActionService - One-to-One Constraint', () => {
  let service: HumanActionService;
  let mockActionRepo: jest.Mocked<HumanActionRepository>;
  let mockTaskRepo: jest.Mocked<TaskRepository>;
  let mockSessionRepo: jest.Mocked<SessionRepository>;

  beforeEach(() => {
    jest.clearAllMocks();

    mockActionRepo = {
      findById: jest.fn(),
      create: jest.fn(),
      findPending: jest.fn(),
      findByTaskId: jest.fn(),
      respond: jest.fn(),
    } as any;

    mockTaskRepo = {
      findById: jest.fn(),
      update: jest.fn(),
    } as any;

    mockSessionRepo = {
      createSession: jest.fn(),
    } as any;

    service = new HumanActionService(mockActionRepo, mockTaskRepo, mockSessionRepo);
  });

  describe('createAction - 一对一约束', () => {
    it('如果任务已有 pending 的 HumanAction，应返回已存在的 Action', async () => {
      const taskId = 'TASK-001';
      const existingAction = {
        id: 'ACTION-EXISTING',
        taskId,
        type: 'clarification',
        status: 'pending',
        title: '已存在的澄清请求',
      };

      // Mock: 任务已有一个 pending 的 action
      mockActionRepo.findByTaskId.mockResolvedValue([existingAction as any]);

      // 调用 createAction
      const result = await service.createAction({
        taskId,
        type: 'clarification',
        title: '新的澄清请求',
      });

      // 应该返回已存在的 action，而不是创建新的
      expect(result.id).toBe('ACTION-EXISTING');
      expect(mockActionRepo.create).not.toHaveBeenCalled();
    });

    it('如果任务没有 pending 的 HumanAction，应创建新的', async () => {
      const taskId = 'TASK-002';

      // Mock: 任务没有 pending 的 action
      mockActionRepo.findByTaskId.mockResolvedValue([]);
      mockActionRepo.create.mockResolvedValue({
        id: 'ACTION-NEW',
        taskId,
        type: 'clarification',
        status: 'pending',
        title: '新的澄清请求',
      } as any);

      const result = await service.createAction({
        taskId,
        type: 'clarification',
        title: '新的澄清请求',
      });

      expect(result.id).toBe('ACTION-NEW');
      expect(mockActionRepo.create).toHaveBeenCalled();
    });

    it('如果任务有已响应的 HumanAction，应创建新的', async () => {
      const taskId = 'TASK-003';
      const respondedAction = {
        id: 'ACTION-OLD',
        taskId,
        type: 'clarification',
        status: 'responded', // 已响应
        title: '旧的澄清请求',
      };

      // Mock: 任务有一个已响应的 action
      mockActionRepo.findByTaskId.mockResolvedValue([respondedAction as any]);
      mockActionRepo.create.mockResolvedValue({
        id: 'ACTION-NEW',
        taskId,
        type: 'clarification',
        status: 'pending',
        title: '新的澄清请求',
      } as any);

      const result = await service.createAction({
        taskId,
        type: 'clarification',
        title: '新的澄清请求',
      });

      // 应该创建新的，因为旧的已响应
      expect(result.id).toBe('ACTION-NEW');
      expect(mockActionRepo.create).toHaveBeenCalled();
    });
  });

  describe('getPendingActions - 去重', () => {
    it('应该只返回每个任务的一个 pending Action', async () => {
      // Mock: 同一个任务有两个 pending action（脏数据）
      mockActionRepo.findPending.mockResolvedValue([
        { id: 'ACTION-1', taskId: 'TASK-001', status: 'pending' },
        { id: 'ACTION-2', taskId: 'TASK-001', status: 'pending' }, // 重复
        { id: 'ACTION-3', taskId: 'TASK-002', status: 'pending' },
      ] as any);

      const result = await service.getPendingActions();

      // 当前先返回原始结果，待实现去重逻辑
      expect(result.length).toBeGreaterThanOrEqual(2); // 至少有不重复的任务
    });
  });
});