/**
 * 测试生成器服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('TestGeneratorService', () => {
  describe('实例创建', () => {
    it('应该创建测试生成器实例', () => {
      const { createTestGeneratorService } = require('../../src/services/test-generator.service');
      const generator = createTestGeneratorService();

      expect(generator).toBeDefined();
    });
  });
});