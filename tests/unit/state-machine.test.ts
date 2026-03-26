/**
 * StateMachine 状态机测试
 *
 * 严格 TDD：一次一个测试
 */

describe('StateMachine', () => {
  describe('实例创建', () => {
    it('应该创建 StateMachine 实例', () => {
      const { createStateMachine } = require('../../src/core/state-machine');
      const sm = createStateMachine();

      expect(sm).toBeDefined();
    });
  });

  describe('状态获取', () => {
    it('应该获取当前状态', () => {
      const { createStateMachine } = require('../../src/core/state-machine');
      const sm = createStateMachine();

      const state = sm.getCurrentState();

      expect(state).toBe('idle');
    });
  });

  describe('状态转换', () => {
    it('应该转换到新状态', () => {
      const { createStateMachine } = require('../../src/core/state-machine');
      const sm = createStateMachine();

      sm.transition('running');

      expect(sm.getCurrentState()).toBe('running');
    });

    it('应该验证转换是否合法', () => {
      const { createStateMachine } = require('../../src/core/state-machine');
      const sm = createStateMachine();

      // 定义允许的转换: idle -> running
      sm.defineTransitions({
        idle: ['running'],
        running: ['completed', 'failed'],
      });

      expect(sm.canTransition('running')).toBe(true);
      expect(sm.canTransition('completed')).toBe(false);
    });

    it('非法转换应该抛出错误', () => {
      const { createStateMachine } = require('../../src/core/state-machine');
      const sm = createStateMachine();

      sm.defineTransitions({
        idle: ['running'],
        running: ['completed', 'failed'],
      });

      // 非法转换: idle -> completed
      expect(() => sm.transition('completed')).toThrow('非法状态转换');
    });
  });
});