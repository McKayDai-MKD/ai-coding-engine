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

  describe('边界测试生成', () => {
    it('应该生成边界条件测试', async () => {
      const { createTestGeneratorService } = require('../../src/services/test-generator.service');
      const generator = createTestGeneratorService();

      const result = await generator.generateEdgeCases({
        functionName: 'divide',
        parameters: ['a', 'b'],
        returnType: 'number',
        edgeCases: ['b为0', 'a为负数'],
      });

      expect(result.success).toBe(true);
      expect(result.code).toContain('b为0');
      expect(result.code).toContain('a为负数');
    });
  });

  describe('Mock 数据生成', () => {
    it('应该生成 mock 数据', async () => {
      const { createTestGeneratorService } = require('../../src/services/test-generator.service');
      const generator = createTestGeneratorService();

      const result = await generator.generateMock({
        typeName: 'User',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'name', type: 'string' },
          { name: 'age', type: 'number' },
        ],
      });

      expect(result.success).toBe(true);
      expect(result.code).toContain('id');
      expect(result.code).toContain('name');
      expect(result.code).toContain('age');
    });
  });

  describe('集成测试生成', () => {
    it('应该生成集成测试代码', async () => {
      const { createTestGeneratorService } = require('../../src/services/test-generator.service');
      const generator = createTestGeneratorService();

      const result = await generator.generateIntegration({
        serviceName: 'UserService',
        methods: ['create', 'findById', 'update'],
        dependencies: ['Database', 'Logger'],
      });

      expect(result.success).toBe(true);
      expect(result.code).toContain('UserService');
      expect(result.code).toContain('create');
      expect(result.code).toContain('findById');
    });
  });

  describe('测试套件生成', () => {
    it('应该生成完整测试套件', async () => {
      const { createTestGeneratorService } = require('../../src/services/test-generator.service');
      const generator = createTestGeneratorService();

      const result = await generator.generateSuite({
        name: 'Calculator',
        functions: [
          { name: 'add', parameters: ['a', 'b'], returnType: 'number' },
          { name: 'subtract', parameters: ['a', 'b'], returnType: 'number' },
        ],
      });

      expect(result.success).toBe(true);
      expect(result.files).toBeDefined();
      expect(result.files.length).toBeGreaterThan(0);
      expect(result.files[0].name).toContain('Calculator');
    });
  });

  describe('代码分析生成', () => {
    it('应该从代码分析生成测试', async () => {
      const { createTestGeneratorService } = require('../../src/services/test-generator.service');
      const generator = createTestGeneratorService();

      const code = `
function greet(name: string): string {
  return 'Hello, ' + name;
}
`;

      const result = await generator.generateFromCode(code);

      expect(result.success).toBe(true);
      expect(result.tests).toBeDefined();
      expect(result.tests.length).toBeGreaterThan(0);
    });
  });
});