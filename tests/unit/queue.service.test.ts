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
});