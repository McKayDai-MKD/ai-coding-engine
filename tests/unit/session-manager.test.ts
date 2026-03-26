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

  describe('会话创建', () => {
    it('应该创建新会话', async () => {
      const { createSessionManager } = require('../../src/core/session-manager');
      const manager = createSessionManager();

      const session = await manager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      expect(session.id).toBeDefined();
      expect(session.agentType).toBe('builder');
      expect(session.status).toBe('created');
    });
  });
});