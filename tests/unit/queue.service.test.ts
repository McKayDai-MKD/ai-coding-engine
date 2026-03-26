/**
 * 队列服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('QueueService', () => {
  describe('实例创建', () => {
    it('应该创建队列服务实例', () => {
      const { createQueueService } = require('../../src/services/queue.service');
      const queue = createQueueService();

      expect(queue).toBeDefined();
    });
  });

  describe('任务添加', () => {
    it('应该添加任务到队列', async () => {
      const { createQueueService } = require('../../src/services/queue.service');
      const queue = createQueueService();

      const result = await queue.addTask({
        name: '实现用户登录',
        type: 'domain',
        priority: 1,
      });

      expect(result.success).toBe(true);
      expect(result.taskId).toBeDefined();
    });
  });

  describe('任务获取', () => {
    it('应该获取下一个待处理任务', async () => {
      const { createQueueService } = require('../../src/services/queue.service');
      const queue = createQueueService();

      await queue.addTask({ name: '任务A', type: 'domain', priority: 2 });
      await queue.addTask({ name: '任务B', type: 'domain', priority: 1 });

      const task = await queue.getNextTask();

      expect(task).toBeDefined();
      expect(task.name).toBe('任务B'); // 优先级更高的先返回
    });
  });

  describe('任务状态更新', () => {
    it('应该更新任务状态', async () => {
      const { createQueueService } = require('../../src/services/queue.service');
      const queue = createQueueService();

      const result = await queue.addTask({
        name: '测试任务',
        type: 'domain',
        priority: 1,
      });

      const updated = await queue.updateTaskStatus(result.taskId, 'in_progress');

      expect(updated.success).toBe(true);
    });
  });

  describe('队列统计', () => {
    it('应该返回队列统计信息', async () => {
      const { createQueueService } = require('../../src/services/queue.service');
      const queue = createQueueService();

      await queue.addTask({ name: '任务A', type: 'domain', priority: 1 });
      await queue.addTask({ name: '任务B', type: 'domain', priority: 2 });
      const result = await queue.addTask({ name: '任务C', type: 'domain', priority: 3 });
      await queue.updateTaskStatus(result.taskId, 'completed');

      const stats = queue.getStats();

      expect(stats.total).toBe(3);
      expect(stats.pending).toBe(2);
      expect(stats.completed).toBe(1);
    });
  });

  describe('当前任务', () => {
    it('应该返回当前正在执行的任务', async () => {
      const { createQueueService } = require('../../src/services/queue.service');
      const queue = createQueueService();

      await queue.addTask({ name: '任务A', type: 'domain', priority: 1 });
      const result = await queue.addTask({ name: '任务B', type: 'domain', priority: 2 });
      await queue.updateTaskStatus(result.taskId, 'in_progress');

      const current = queue.getCurrentTask();

      expect(current).toBeDefined();
      expect(current.name).toBe('任务B');
      expect(current.status).toBe('in_progress');
    });
  });

  describe('待处理任务列表', () => {
    it('应该返回所有待处理任务', async () => {
      const { createQueueService } = require('../../src/services/queue.service');
      const queue = createQueueService();

      await queue.addTask({ name: '任务A', type: 'domain', priority: 1 });
      await queue.addTask({ name: '任务B', type: 'domain', priority: 2 });
      const result = await queue.addTask({ name: '任务C', type: 'domain', priority: 3 });
      await queue.updateTaskStatus(result.taskId, 'completed');

      const pending = queue.getPendingTasks();

      expect(pending.length).toBe(2);
      expect(pending[0].name).toBe('任务A'); // 按优先级排序
    });
  });

  describe('任务删除', () => {
    it('应该删除指定任务', async () => {
      const { createQueueService } = require('../../src/services/queue.service');
      const queue = createQueueService();

      const result = await queue.addTask({ name: '测试任务', type: 'domain', priority: 1 });

      const deleted = await queue.removeTask(result.taskId);

      expect(deleted.success).toBe(true);

      const stats = queue.getStats();
      expect(stats.total).toBe(0);
    });
  });

  describe('队列清理', () => {
    it('应该清空已完成任务', async () => {
      const { createQueueService } = require('../../src/services/queue.service');
      const queue = createQueueService();

      await queue.addTask({ name: '任务A', type: 'domain', priority: 1 });
      const result = await queue.addTask({ name: '任务B', type: 'domain', priority: 2 });
      await queue.updateTaskStatus(result.taskId, 'completed');

      queue.clearCompleted();

      const stats = queue.getStats();
      expect(stats.total).toBe(1);
      expect(stats.completed).toBe(0);
    });
  });
});