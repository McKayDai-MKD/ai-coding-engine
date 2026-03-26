/**
 * HumanActionService 单元测试
 *
 * TDD: 测试先行
 */

import { HumanActionService } from '../../src/services/human-action.service';
import { HumanActionRepository, HumanActionEntity } from '../../src/db/repositories/human-action.repository';
import { TaskRepository } from '../../src/db/repositories/task.repository';
import { SessionRepository } from '../../src/db/repositories/session.repository';

describe('HumanActionService', () => {
  let service: HumanActionService;
  let mockActionRepo: jest.Mocked<HumanActionRepository>;
  let mockTaskRepo: jest.Mocked<TaskRepository>;
  let mockSessionRepo: jest.Mocked<SessionRepository>;

  const mockPendingAction: HumanActionEntity = {
    id: 'ACTION-TEST123',
    taskId: 'TASK-001',
    domainId: null,
    type: 'clarification',
    title: '需求不明确',
    description: '请提供更详细的需求描述',
    options: null,
    defaultOption: null,
    status: 'pending',
    respondedAt: null,
    responseType: null,
    responseValue: null,
    responseNotes: null,
    createdAt: new Date('2024-01-01T10:00:00Z'),
    updatedAt: new Date('2024-01-01T10:00:00Z'),
  };

  const mockChoiceAction: HumanActionEntity = {
    id: 'ACTION-CHOICE1',
    taskId: 'TASK-002',
    domainId: null,
    type: 'choice',
    title: '选择技术方案',
    description: '请选择一个技术方案',
    options: [
      { id: 'opt1', label: '方案A', description: '使用React' },
      { id: 'opt2', label: '方案B', description: '使用Vue' },
    ],
    defaultOption: 'opt1',
    status: 'pending',
    respondedAt: null,
    responseType: null,
    responseValue: null,
    responseNotes: null,
    createdAt: new Date('2024-01-01T11:00:00Z'),
    updatedAt: new Date('2024-01-01T11:00:00Z'),
  };

  beforeEach(() => {
    mockActionRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findPending: jest.fn(),
      findByTaskId: jest.fn(),
      respond: jest.fn(),
    } as unknown as jest.Mocked<HumanActionRepository>;

    mockTaskRepo = {
      findById: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<TaskRepository>;

    mockSessionRepo = {
      createSession: jest.fn(),
      updateSession: jest.fn(),
    } as unknown as jest.Mocked<SessionRepository>;

    service = new HumanActionService(mockActionRepo, mockTaskRepo, mockSessionRepo);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createAction', () => {
    it('应该创建 clarification 类型的介入请求', async () => {
      mockActionRepo.findByTaskId.mockResolvedValue([]);
      mockActionRepo.create.mockResolvedValue(mockPendingAction);

      const action = await service.createAction({
        taskId: 'TASK-001',
        type: 'clarification',
        title: '需求不明确',
        description: '请提供更详细的需求描述',
      });

      expect(mockActionRepo.create).toHaveBeenCalledWith({
        taskId: 'TASK-001',
        type: 'clarification',
        title: '需求不明确',
        description: '请提供更详细的需求描述',
      });
      expect(action.type).toBe('clarification');
    });

    it('应该创建 choice 类型的介入请求（带选项）', async () => {
      mockActionRepo.findByTaskId.mockResolvedValue([]);
      mockActionRepo.create.mockResolvedValue(mockChoiceAction);

      const options = [
        { id: 'opt1', label: '方案A', description: '使用React' },
        { id: 'opt2', label: '方案B', description: '使用Vue' },
      ];

      const action = await service.createAction({
        taskId: 'TASK-002',
        type: 'choice',
        title: '选择技术方案',
        description: '请选择一个技术方案',
        options,
        defaultOption: 'opt1',
      });

      expect(mockActionRepo.create).toHaveBeenCalledWith({
        taskId: 'TASK-002',
        type: 'choice',
        title: '选择技术方案',
        description: '请选择一个技术方案',
        options,
        defaultOption: 'opt1',
      });
      expect(action.type).toBe('choice');
      expect(action.options).toHaveLength(2);
    });

    it('应该创建 fix_failed 类型的介入请求', async () => {
      const fixFailedAction: HumanActionEntity = {
        ...mockPendingAction,
        id: 'ACTION-FIX1',
        type: 'fix_failed',
        title: '自动修复失败',
        description: '已尝试3次修复仍未通过验证',
      };
      mockActionRepo.findByTaskId.mockResolvedValue([]);
      mockActionRepo.create.mockResolvedValue(fixFailedAction);

      const action = await service.createAction({
        taskId: 'TASK-001',
        type: 'fix_failed',
        title: '自动修复失败',
        description: '已尝试3次修复仍未通过验证',
      });

      expect(action.type).toBe('fix_failed');
    });

    it('无效类型应该抛出验证错误', async () => {
      await expect(service.createAction({
        taskId: 'TASK-001',
        type: 'invalid_type' as any,
        title: '测试',
      })).rejects.toThrow('无效的人类介入类型');
    });
  });

  describe('getPendingActions', () => {
    it('应该返回所有待处理的介入请求', async () => {
      mockActionRepo.findPending.mockResolvedValue([mockPendingAction, mockChoiceAction]);

      const actions = await service.getPendingActions();

      expect(mockActionRepo.findPending).toHaveBeenCalled();
      expect(actions).toHaveLength(2);
    });
  });

  describe('getActionById', () => {
    it('应该返回指定ID的介入请求', async () => {
      mockActionRepo.findById.mockResolvedValue(mockPendingAction);

      const action = await service.getActionById('ACTION-TEST123');

      expect(mockActionRepo.findById).toHaveBeenCalledWith('ACTION-TEST123');
      expect(action?.id).toBe('ACTION-TEST123');
    });

    it('不存在时返回 null', async () => {
      mockActionRepo.findById.mockResolvedValue(null);

      const action = await service.getActionById('ACTION-NOTEXIST');

      expect(action).toBeNull();
    });
  });

  describe('respond', () => {
    it('应该处理 choice 类型的响应', async () => {
      const respondedAction: HumanActionEntity = {
        ...mockChoiceAction,
        status: 'responded',
        respondedAt: new Date('2024-01-01T12:00:00Z'),
        responseType: 'choice',
        responseValue: 'opt1',
      };
      mockActionRepo.findById.mockResolvedValue(mockChoiceAction);
      mockActionRepo.respond.mockResolvedValue(respondedAction);
      mockTaskRepo.findById.mockResolvedValue({
        id: 'TASK-002',
        status: 'blocked',
      } as any);

      const result = await service.respond('ACTION-CHOICE1', {
        responseType: 'choice',
        selectedOption: 'opt1',
      });

      expect(mockActionRepo.respond).toHaveBeenCalledWith('ACTION-CHOICE1', {
        responseType: 'choice',
        responseValue: 'opt1',
      });
      expect(result.success).toBe(true);
      expect(result.action.status).toBe('responded');
    });

    it('应该处理 input 类型的响应', async () => {
      const respondedAction: HumanActionEntity = {
        ...mockPendingAction,
        status: 'responded',
        respondedAt: new Date('2024-01-01T12:00:00Z'),
        responseType: 'input',
        responseValue: '更详细的需求描述...',
      };
      mockActionRepo.findById.mockResolvedValue(mockPendingAction);
      mockActionRepo.respond.mockResolvedValue(respondedAction);
      mockTaskRepo.findById.mockResolvedValue({
        id: 'TASK-001',
        status: 'blocked',
      } as any);

      const result = await service.respond('ACTION-TEST123', {
        responseType: 'input',
        inputValue: '更详细的需求描述...',
      });

      expect(mockActionRepo.respond).toHaveBeenCalledWith('ACTION-TEST123', {
        responseType: 'input',
        responseValue: '更详细的需求描述...',
      });
      expect(result.success).toBe(true);
    });

    it('应该处理 clarification 类型的响应', async () => {
      const respondedAction: HumanActionEntity = {
        ...mockPendingAction,
        status: 'responded',
        respondedAt: new Date('2024-01-01T12:00:00Z'),
        responseType: 'clarification',
        responseValue: '这是澄清后的信息',
      };
      mockActionRepo.findById.mockResolvedValue(mockPendingAction);
      mockActionRepo.respond.mockResolvedValue(respondedAction);
      mockTaskRepo.findById.mockResolvedValue({
        id: 'TASK-001',
        status: 'blocked',
        description: '原始需求',
      } as any);
      mockTaskRepo.update.mockResolvedValue({} as any);

      const result = await service.respond('ACTION-TEST123', {
        responseType: 'clarification',
        inputValue: '这是澄清后的信息',
      });

      expect(result.success).toBe(true);
      expect(result.nextStep).toBe('continue');
    });

    it('已响应的请求不能再次响应', async () => {
      const alreadyResponded: HumanActionEntity = {
        ...mockPendingAction,
        status: 'responded',
      };
      mockActionRepo.findById.mockResolvedValue(alreadyResponded);

      await expect(service.respond('ACTION-TEST123', {
        responseType: 'input',
        inputValue: 'test',
      })).rejects.toThrow('该介入请求已经被响应');
    });

    it('不存在的请求应该抛出错误', async () => {
      mockActionRepo.findById.mockResolvedValue(null);

      await expect(service.respond('ACTION-NOTEXIST', {
        responseType: 'input',
        inputValue: 'test',
      })).rejects.toThrow('介入请求不存在');
    });
  });

  describe('expire', () => {
    it('应该将请求标记为 expired', async () => {
      mockActionRepo.findById.mockResolvedValue(mockPendingAction);
      mockActionRepo.respond.mockResolvedValue({
        ...mockPendingAction,
        status: 'expired',
      });

      const result = await service.expire('ACTION-TEST123');

      expect(mockActionRepo.respond).toHaveBeenCalledWith('ACTION-TEST123', {
        responseType: 'system',
        responseValue: 'expired',
      });
      expect(result.status).toBe('expired');
    });

    it('不存在的请求应该返回 null', async () => {
      mockActionRepo.findById.mockResolvedValue(null);

      const result = await service.expire('ACTION-NOTEXIST');

      expect(result).toBeNull();
    });
  });
});