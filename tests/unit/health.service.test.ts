/**
 * 健康度服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('HealthService', () => {
  describe('实例创建', () => {
    it('应该创建健康度服务实例', () => {
      const { createHealthService } = require('../../src/services/health.service');
      const health = createHealthService();

      expect(health).toBeDefined();
    });
  });
});