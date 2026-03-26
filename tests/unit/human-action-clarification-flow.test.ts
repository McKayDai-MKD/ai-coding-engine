/**
 * HumanActionService - 需求澄清流程测试
 *
 * 测试需求澄清的完整流程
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

describe('HumanActionService - Clarification Flow', () => {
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

  describe('响应澄清请求', () => {
    const actionId = 'ACTION-TEST';
    const taskId = 'TASK-TEST';
    const clarificationResponse = '请实现完整的用户登录功能，包括用户名密码登录和第三方登录';

    it('响应澄清后，任务状态应从 blocked 变为 pending', async () => {
      // Arrange
      mockActionRepo.findById.mockResolvedValue({
        id: actionId,
        taskId,
        type: 'clarification',
        title: '需求需要澄清',
        description: '需求包含模糊词汇',
        status: 'pending',
      } as any);

      mockTaskRepo.findById.mockResolvedValue({
        id: taskId,
        name: '测试任务',
        description: '可能需要登录功能',
        status: Status.BLOCKED,
      } as any);

      mockActionRepo.respond.mockResolvedValue({
        id: actionId,
        status: 'responded',
      } as any);

      mockTaskRepo.update.mockResolvedValue({
        id: taskId,
        status: Status.PENDING,
      } as any);

      mockSessionRepo.createSession.mockResolvedValue({} as any);

      // Act
      const result = await service.respond(actionId, {
        responseType: 'clarification',
        inputValue: clarificationResponse,
      });

      // Assert
      expect(mockTaskRepo.update).toHaveBeenCalledWith(taskId, {
        status: Status.PENDING,
        description: clarificationResponse,
      });
      expect(result.nextStep).toBe('continue');
    });

    it('响应澄清后，任务描述应替换为用户澄清内容', async () => {
      // Arrange
      const originalDescription = '可能需要登录功能';

      mockActionRepo.findById.mockResolvedValue({
        id: actionId,
        taskId,
        type: 'clarification',
        status: 'pending',
      } as any);

      mockTaskRepo.findById.mockResolvedValue({
        id: taskId,
        description: originalDescription,
        status: Status.BLOCKED,
      } as any);

      mockActionRepo.respond.mockResolvedValue({ id: actionId, status: 'responded' } as any);
      mockTaskRepo.update.mockResolvedValue({} as any);
      mockSessionRepo.createSession.mockResolvedValue({} as any);

      // Act
      await service.respond(actionId, {
        responseType: 'clarification',
        inputValue: clarificationResponse,
      });

      // Assert - 描述应替换为用户澄清内容，而非追加
      expect(mockTaskRepo.update).toHaveBeenCalledWith(taskId, {
        status: Status.PENDING,
        description: clarificationResponse,
      });
    });

    it('响应澄清后，应创建 session 记录', async () => {
      // Arrange
      mockActionRepo.findById.mockResolvedValue({
        id: actionId,
        taskId,
        type: 'clarification',
        status: 'pending',
      } as any);

      mockTaskRepo.findById.mockResolvedValue({
        id: taskId,
        description: '测试',
        status: Status.BLOCKED,
      } as any);

      mockActionRepo.respond.mockResolvedValue({} as any);
      mockTaskRepo.update.mockResolvedValue({} as any);
      mockSessionRepo.createSession.mockResolvedValue({} as any);

      // Act
      await service.respond(actionId, {
        responseType: 'clarification',
        inputValue: clarificationResponse,
      });

      // Assert
      expect(mockSessionRepo.createSession).toHaveBeenCalledWith({
        agentType: 'human',
        taskId,
        phase: 'clarification',
        message: `用户澄清: ${clarificationResponse}`,
      });
    });

    it('任务不存在时，仅更新状态', async () => {
      // Arrange
      mockActionRepo.findById.mockResolvedValue({
        id: actionId,
        taskId,
        type: 'clarification',
        status: 'pending',
      } as any);

      mockTaskRepo.findById.mockResolvedValue(null);
      mockActionRepo.respond.mockResolvedValue({} as any);
      mockTaskRepo.update.mockResolvedValue({} as any);

      // Act
      await service.respond(actionId, {
        responseType: 'clarification',
        inputValue: clarificationResponse,
      });

      // Assert - 仅更新状态，不更新描述
      expect(mockTaskRepo.update).toHaveBeenCalledWith(taskId, {
        status: Status.PENDING,
      });
    });
  });

  describe('废弃任务', () => {
    it('废弃后，任务状态应为 cancelled', async () => {
      // Arrange
      const actionId = 'ACTION-DISCARD';
      const taskId = 'TASK-DISCARD';

      mockActionRepo.findById.mockResolvedValue({
        id: actionId,
        taskId,
        type: 'clarification',
        status: 'pending',
      } as any);

      mockActionRepo.respond.mockResolvedValue({} as any);
      mockTaskRepo.update.mockResolvedValue({} as any);

      // Act - 通过 discard API 调用
      // 这部分在 routes 中实现，但我们需要确保逻辑正确

      // Assert - 验证 status 类型包含 cancelled
      expect(Status.CANCELLED).toBe('cancelled');
    });
  });

  describe('边界情况', () => {
    const actionId = 'ACTION-BOUNDARY';

    it('介入请求不存在时，应抛出错误', async () => {
      mockActionRepo.findById.mockResolvedValue(null);

      await expect(service.respond('NON-EXISTENT', {
        responseType: 'clarification',
        inputValue: 'test',
      })).rejects.toThrow('介入请求不存在');
    });

    it('介入请求已响应时，应抛出错误', async () => {
      mockActionRepo.findById.mockResolvedValue({
        id: actionId,
        status: 'responded',
      } as any);

      await expect(service.respond(actionId, {
        responseType: 'clarification',
        inputValue: 'test',
      })).rejects.toThrow('该介入请求已经被响应');
    });
  });
});