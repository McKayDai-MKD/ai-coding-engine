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
  });
});