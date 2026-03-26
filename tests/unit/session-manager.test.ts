/**
 * SessionManager 会话管理器测试
 *
 * 严格 TDD：一次一个测试
 */

describe('SessionManager', () => {
  describe('实例创建', () => {
    it('应该创建 SessionManager 实例', () => {
      const { createSessionManager } = require('../../src/core/session-manager');
      const manager = createSessionManager();

      expect(manager).toBeDefined();
    });
  });
});