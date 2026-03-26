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
});