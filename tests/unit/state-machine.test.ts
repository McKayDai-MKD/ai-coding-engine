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

  describe('状态历史', () => {
    it('应该记录状态转换历史', () => {
      const { createStateMachine } = require('../../src/core/state-machine');
      const sm = createStateMachine();

      sm.defineTransitions({
        idle: ['running'],
        running: ['completed'],
      });

      sm.transition('running');
      sm.transition('completed');

      const history = sm.getHistory();

      expect(history).toHaveLength(3); // idle -> running -> completed
      expect(history[0]).toBe('idle');
      expect(history[1]).toBe('running');
      expect(history[2]).toBe('completed');
    });
  });

  describe('重置', () => {
    it('应该重置状态机到初始状态', () => {
      const { createStateMachine } = require('../../src/core/state-machine');
      const sm = createStateMachine();

      sm.defineTransitions({
        idle: ['running'],
        running: ['completed'],
      });

      sm.transition('running');
      sm.reset();

      expect(sm.getCurrentState()).toBe('idle');
      expect(sm.getHistory()).toEqual(['idle']);
    });
  });
});