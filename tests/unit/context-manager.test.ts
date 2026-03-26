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

  describe('上下文设置', () => {
    it('应该设置上下文值', () => {
      const { createContextManager } = require('../../src/core/context-manager');
      const cm = createContextManager();

      cm.set('userId', 'user-123');

      expect(cm.get('userId')).toBe('user-123');
    });
  });

  describe('上下文删除', () => {
    it('应该删除上下文值', () => {
      const { createContextManager } = require('../../src/core/context-manager');
      const cm = createContextManager();

      cm.set('userId', 'user-123');
      cm.delete('userId');

      expect(cm.get('userId')).toBeUndefined();
    });
  });

  describe('获取所有上下文', () => {
    it('应该获取所有上下文', () => {
      const { createContextManager } = require('../../src/core/context-manager');
      const cm = createContextManager();

      cm.set('userId', 'user-123');
      cm.set('taskId', 'task-456');

      const all = cm.getAll();

      expect(all).toEqual({
        userId: 'user-123',
        taskId: 'task-456',
      });
    });
  });

  describe('清空上下文', () => {
    it('应该清空所有上下文', () => {
      const { createContextManager } = require('../../src/core/context-manager');
      const cm = createContextManager();

      cm.set('userId', 'user-123');
      cm.set('taskId', 'task-456');
      cm.clear();

      expect(cm.getAll()).toEqual({});
    });
  });

  describe('合并上下文', () => {
    it('应该合并多个上下文', () => {
      const { createContextManager } = require('../../src/core/context-manager');
      const cm = createContextManager();

      cm.set('userId', 'user-123');
      cm.merge({ taskId: 'task-456', status: 'active' });

      expect(cm.getAll()).toEqual({
        userId: 'user-123',
        taskId: 'task-456',
        status: 'active',
      });
    });
  });

  describe('检查键存在', () => {
    it('应该检查键是否存在', () => {
      const { createContextManager } = require('../../src/core/context-manager');
      const cm = createContextManager();

      cm.set('userId', 'user-123');

      expect(cm.has('userId')).toBe(true);
      expect(cm.has('taskId')).toBe(false);
    });
  });
});