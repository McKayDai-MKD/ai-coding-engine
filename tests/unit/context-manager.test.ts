/**
 * ContextManager 上下文管理器测试
 *
 * 严格 TDD：一次一个测试
 */

describe('ContextManager', () => {
  describe('实例创建', () => {
    it('应该创建 ContextManager 实例', () => {
      const { createContextManager } = require('../../src/core/context-manager');
      const cm = createContextManager();

      expect(cm).toBeDefined();
    });
  });
});