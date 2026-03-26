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

  describe('单元测试生成', () => {
    it('应该生成单元测试代码', async () => {
      const { createTestGeneratorService } = require('../../src/services/test-generator.service');
      const generator = createTestGeneratorService();

      const result = await generator.generateUnit({
        functionName: 'add',
        parameters: ['a', 'b'],
        returnType: 'number',
        description: '两数相加',
      });

      expect(result.success).toBe(true);
      expect(result.code).toBeDefined();
      expect(result.code).toContain('describe');
      expect(result.code).toContain('add');
    });
  });
});