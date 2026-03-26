/**
 * HumanActionRepository 单元测试
 *
 * TDD: 测试先行
 */

import { HumanActionRepository, HumanActionEntity } from '../../src/db/repositories/human-action.repository';
import type { Database } from '../../src/db/database';

describe('HumanActionRepository', () => {
  let repository: HumanActionRepository;
  let mockDb: jest.Mocked<Database>;

  // 测试数据
  const mockActionRow = {
    id: 'ACTION-TEST123',
    task_id: 'TASK-001',
    domain_id: null,
    type: 'clarification',
    title: '需求不明确',
    description: '请提供更详细的需求描述',
    options: null,
    default_option: null,
    status: 'pending',
    responded_at: null,
    response_type: null,
    response_value: null,
    response_notes: null,
    created_at: new Date('2024-01-01T10:00:00Z'),
    updated_at: new Date('2024-01-01T10:00:00Z'),
  };

  const mockChoiceActionRow = {
    id: 'ACTION-CHOICE1',
    task_id: 'TASK-002',
    domain_id: null,
    type: 'choice',
    title: '选择技术方案',
    description: '请选择一个技术方案',
    options: JSON.stringify([
      { id: 'opt1', label: '方案A', description: '使用React' },
      { id: 'opt2', label: '方案B', description: '使用Vue' },
    ]),
    default_option: 'opt1',
    status: 'pending',
    responded_at: null,
    response_type: null,
    response_value: null,
    response_notes: null,
    created_at: new Date('2024-01-01T11:00:00Z'),
    updated_at: new Date('2024-01-01T11:00:00Z'),
  };

  beforeEach(() => {
    // 创建 mock Database
    mockDb = {
      insert: jest.fn(),
      update: jest.fn(),
      findById: jest.fn(),
      findAll: jest.fn(),
      query: jest.fn(),
      queryOne: jest.fn(),
      count: jest.fn(),
    } as unknown as jest.Mocked<Database>;

    repository = new HumanActionRepository(mockDb);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('应该创建人类介入请求', async () => {
      mockDb.insert.mockResolvedValue(undefined);
      mockDb.findById.mockResolvedValue(mockActionRow);

      const action = await repository.create({
        taskId: 'TASK-001',
        type: 'clarification',
        title: '需求不明确',
        description: '请提供更详细的需求描述',
      });

      expect(mockDb.insert).toHaveBeenCalledWith('human_actions', expect.objectContaining({
        id: expect.stringMatching(/^ACTION-/),
        task_id: 'TASK-001',
        type: 'clarification',
        title: '需求不明确',
        status: 'pending',
      }));
      expect(action).toBeDefined();
      expect(action.taskId).toBe('TASK-001');
      expect(action.type).toBe('clarification');
    });

    it('应该正确存储 options JSON', async () => {
      mockDb.insert.mockResolvedValue(undefined);
      mockDb.findById.mockResolvedValue(mockChoiceActionRow);

      const options = [
        { id: 'opt1', label: '方案A', description: '使用React' },
        { id: 'opt2', label: '方案B', description: '使用Vue' },
      ];

      await repository.create({
        taskId: 'TASK-002',
        type: 'choice',
        title: '选择技术方案',
        description: '请选择一个技术方案',
        options,
        defaultOption: 'opt1',
      });

      expect(mockDb.insert).toHaveBeenCalledWith('human_actions', expect.objectContaining({
        options: JSON.stringify(options),
        default_option: 'opt1',
      }));
    });

    it('应该设置默认状态为 pending', async () => {
      mockDb.insert.mockResolvedValue(undefined);
      mockDb.findById.mockResolvedValue(mockActionRow);

      await repository.create({
        taskId: 'TASK-001',
        type: 'clarification',
        title: '需求不明确',
      });

      expect(mockDb.insert).toHaveBeenCalledWith('human_actions', expect.objectContaining({
        status: 'pending',
      }));
    });
  });

  describe('findById', () => {
    it('应该根据 ID 查找介入请求', async () => {
      mockDb.findById.mockResolvedValue(mockActionRow);

      const action = await repository.findById('ACTION-TEST123');

      expect(mockDb.findById).toHaveBeenCalledWith('human_actions', 'ACTION-TEST123');
      expect(action).toBeDefined();
      expect(action?.id).toBe('ACTION-TEST123');
    });

    it('不存在时返回 null', async () => {
      mockDb.findById.mockResolvedValue(null);

      const action = await repository.findById('ACTION-NOTEXIST');

      expect(action).toBeNull();
    });
  });

  describe('findPending', () => {
    it('应该获取所有 pending 状态的请求', async () => {
      mockDb.findAll.mockResolvedValue([mockActionRow, mockChoiceActionRow]);

      const actions = await repository.findPending();

      expect(mockDb.findAll).toHaveBeenCalledWith('human_actions', expect.objectContaining({
        where: 'status = ?',
        params: ['pending'],
      }));
      expect(actions).toHaveLength(2);
    });

    it('应该按创建时间排序', async () => {
      mockDb.findAll.mockResolvedValue([mockActionRow, mockChoiceActionRow]);

      await repository.findPending();

      expect(mockDb.findAll).toHaveBeenCalledWith('human_actions', expect.objectContaining({
        orderBy: 'created_at ASC',
      }));
    });
  });

  describe('findByTaskId', () => {
    it('应该获取任务相关的所有介入请求', async () => {
      mockDb.findAll.mockResolvedValue([mockActionRow]);

      const actions = await repository.findByTaskId('TASK-001');

      expect(mockDb.findAll).toHaveBeenCalledWith('human_actions', expect.objectContaining({
        where: 'task_id = ?',
        params: ['TASK-001'],
      }));
      expect(actions).toHaveLength(1);
      expect(actions[0]?.taskId).toBe('TASK-001');
    });
  });

  describe('respond', () => {
    it('应该更新状态为 responded', async () => {
      mockDb.update.mockResolvedValue(1);
      mockDb.findById.mockResolvedValue({
        ...mockActionRow,
        status: 'responded',
        responded_at: new Date('2024-01-01T12:00:00Z'),
        response_type: 'input',
        response_value: '更详细的需求描述...',
      });

      const result = await repository.respond('ACTION-TEST123', {
        responseType: 'input',
        responseValue: '更详细的需求描述...',
      });

      expect(mockDb.update).toHaveBeenCalledWith(
        'human_actions',
        expect.objectContaining({
          status: 'responded',
          response_type: 'input',
          response_value: '更详细的需求描述...',
        }),
        'id = ?',
        ['ACTION-TEST123']
      );
      expect(result).toBeDefined();
      expect(result?.status).toBe('responded');
    });

    it('应该存储响应值和响应时间', async () => {
      mockDb.update.mockResolvedValue(1);
      const respondedRow = {
        ...mockChoiceActionRow,
        status: 'responded',
        responded_at: new Date('2024-01-01T12:00:00Z'),
        response_type: 'choice',
        response_value: 'opt1',
        response_notes: '选择方案A',
      };
      mockDb.findById.mockResolvedValue(respondedRow);

      const result = await repository.respond('ACTION-CHOICE1', {
        responseType: 'choice',
        responseValue: 'opt1',
        notes: '选择方案A',
      });

      expect(mockDb.update).toHaveBeenCalledWith(
        'human_actions',
        expect.objectContaining({
          response_type: 'choice',
          response_value: 'opt1',
          response_notes: '选择方案A',
        }),
        'id = ?',
        ['ACTION-CHOICE1']
      );
      expect(result?.responseValue).toBe('opt1');
      expect(result?.responseNotes).toBe('选择方案A');
    });

    it('不存在的 ID 应该返回 null', async () => {
      mockDb.update.mockResolvedValue(0);

      const result = await repository.respond('ACTION-NOTEXIST', {
        responseType: 'input',
        responseValue: 'test',
      });

      expect(result).toBeNull();
    });
  });

  describe('toEntity', () => {
    it('应该正确转换数据库行到实体', async () => {
      mockDb.findById.mockResolvedValue(mockChoiceActionRow);

      const action = await repository.findById('ACTION-CHOICE1');

      expect(action).toBeDefined();
      expect(action?.id).toBe('ACTION-CHOICE1');
      expect(action?.taskId).toBe('TASK-002');
      expect(action?.type).toBe('choice');
      expect(action?.options).toEqual([
        { id: 'opt1', label: '方案A', description: '使用React' },
        { id: 'opt2', label: '方案B', description: '使用Vue' },
      ]);
    });
  });
});