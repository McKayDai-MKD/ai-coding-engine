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

  describe('会话获取', () => {
    it('应该通过ID获取会话', async () => {
      const { createSessionManager } = require('../../src/core/session-manager');
      const manager = createSessionManager();

      const created = await manager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      const session = await manager.getSession(created.id);

      expect(session).toBeDefined();
      expect(session.id).toBe(created.id);
    });
  });

  describe('会话状态更新', () => {
    it('应该更新会话状态', async () => {
      const { createSessionManager } = require('../../src/core/session-manager');
      const manager = createSessionManager();

      const created = await manager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      await manager.updateStatus(created.id, 'running');

      const session = await manager.getSession(created.id);
      expect(session.status).toBe('running');
    });
  });

  describe('会话列表', () => {
    it('应该列出所有会话', async () => {
      const { createSessionManager } = require('../../src/core/session-manager');
      const manager = createSessionManager();

      await manager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      await manager.createSession({
        agentType: 'verifier',
        taskId: 'task-2',
      });

      const sessions = await manager.listSessions();

      expect(sessions).toHaveLength(2);
    });
  });

  describe('会话删除', () => {
    it('应该删除会话', async () => {
      const { createSessionManager } = require('../../src/core/session-manager');
      const manager = createSessionManager();

      const created = await manager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      await manager.deleteSession(created.id);

      const session = await manager.getSession(created.id);
      expect(session).toBeNull();
    });
  });

  describe('按任务查询', () => {
    it('应该按任务ID获取会话', async () => {
      const { createSessionManager } = require('../../src/core/session-manager');
      const manager = createSessionManager();

      await manager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      await manager.createSession({
        agentType: 'verifier',
        taskId: 'task-1',
      });

      await manager.createSession({
        agentType: 'builder',
        taskId: 'task-2',
      });

      const sessions = await manager.getSessionsByTask('task-1');

      expect(sessions).toHaveLength(2);
    });
  });

  describe('会话统计', () => {
    it('应该获取会话统计信息', async () => {
      const { createSessionManager } = require('../../src/core/session-manager');
      const manager = createSessionManager();

      await manager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      const session2 = await manager.createSession({
        agentType: 'verifier',
        taskId: 'task-2',
      });

      await manager.updateStatus(session2.id, 'running');

      const stats = await manager.getStats();

      expect(stats.total).toBe(2);
      expect(stats.byStatus.created).toBe(1);
      expect(stats.byStatus.running).toBe(1);
    });
  });
});