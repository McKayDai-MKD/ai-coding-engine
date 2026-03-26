/**
 * TaskRepository 单元测试
 *
 * 严格 TDD：一次一个测试
 */

import { TaskRepository } from '../../src/db/repositories/task.repository';
import type { Database } from '../../src/db/database';

describe('TaskRepository', () => {
  let repository: TaskRepository;
  let mockDb: jest.Mocked<Database>;

  const mockTaskRow = {
    id: 'TASK-TEST123',
    type: 'feature',
    name: 'Test Task',
    description: '',
    priority: 1,
    status: 'pending',
    dependencies: '[]',
    estimated_complexity: 'medium',
    estimated_hours: null,
    requirements: null,
    tags: '[]',
    created_at: new Date(),
    started_at: null,
    completed_at: null,
    updated_at: new Date(),
  };

  beforeEach(() => {
    mockDb = {
      insert: jest.fn(),
      update: jest.fn(),
      query: jest.fn(),
      queryOne: jest.fn(),
      findAll: jest.fn(),
      count: jest.fn(),
      findById: jest.fn(),
    } as unknown as jest.Mocked<Database>;

    repository = new TaskRepository(mockDb);
  });

  describe('create', () => {
    it('应该创建任务', async () => {
      mockDb.insert.mockResolvedValue(undefined);
      mockDb.findById.mockResolvedValue(mockTaskRow);

      const task = await repository.create({
        type: 'feature',
        name: 'Test Task',
        description: 'Test description',
      });

      expect(mockDb.insert).toHaveBeenCalled();
      expect(task.name).toBe('Test Task');
    });
  });

  describe('update', () => {
    it('应该更新任务状态', async () => {
      mockDb.update.mockResolvedValue(undefined);
      mockDb.findById.mockResolvedValue({
        ...mockTaskRow,
        status: 'in_progress',
        started_at: new Date(),
      });

      const task = await repository.update('TASK-TEST123', { status: 'in_progress' });

      expect(mockDb.update).toHaveBeenCalled();
      expect(task?.status).toBe('in_progress');
    });
  });

  describe('getCurrentTask', () => {
    it('应该返回当前进行中的任务', async () => {
      mockDb.queryOne.mockResolvedValue({
        ...mockTaskRow,
        name: 'Current Task',
        status: 'in_progress',
        started_at: new Date(),
      });

      const task = await repository.getCurrentTask();

      expect(mockDb.queryOne).toHaveBeenCalled();
      expect(task?.name).toBe('Current Task');
    });

    it('应该返回 null 如果没有进行中的任务', async () => {
      mockDb.queryOne.mockResolvedValue(null);

      const task = await repository.getCurrentTask();

      expect(task).toBeNull();
    });
  });

  describe('getPendingTasks', () => {
    it('应该返回待办任务列表', async () => {
      mockDb.findAll.mockResolvedValue([
        { ...mockTaskRow, id: 'TASK-1', name: 'Task 1' },
        { ...mockTaskRow, id: 'TASK-2', name: 'Task 2' },
      ]);

      const tasks = await repository.getPendingTasks();

      expect(mockDb.findAll).toHaveBeenCalledWith('task_queue', {
        where: "status = 'pending'",
        orderBy: 'priority DESC, created_at ASC',
      });
      expect(tasks).toHaveLength(2);
    });
  });

  describe('getStatistics', () => {
    it('应该返回任务统计', async () => {
      mockDb.count
        .mockResolvedValueOnce(10) // total
        .mockResolvedValueOnce(5)  // pending
        .mockResolvedValueOnce(2)  // inProgress
        .mockResolvedValueOnce(2)  // completed
        .mockResolvedValueOnce(1); // blocked

      const stats = await repository.getStatistics();

      expect(stats).toEqual({
        total: 10,
        pending: 5,
        inProgress: 2,
        completed: 2,
        blocked: 1,
      });
    });
  });

  describe('startTask', () => {
    it('应该开始任务', async () => {
      mockDb.update.mockResolvedValue(undefined);
      mockDb.findById.mockResolvedValue({
        ...mockTaskRow,
        status: 'in_progress',
        started_at: new Date(),
      });

      const task = await repository.startTask('TASK-TEST123');

      expect(task?.status).toBe('in_progress');
      expect(task?.startedAt).toBeDefined();
    });
  });

  describe('completeTask', () => {
    it('应该完成任务', async () => {
      mockDb.update.mockResolvedValue(undefined);
      mockDb.findById.mockResolvedValue({
        ...mockTaskRow,
        status: 'done',
        started_at: new Date(),
        completed_at: new Date(),
      });

      const task = await repository.completeTask('TASK-TEST123');

      expect(task?.status).toBe('done');
      expect(task?.completedAt).toBeDefined();
    });
  });
});