/**
 * Orchestrator 核心调度器测试
 *
 * 严格 TDD：一次一个测试
 */

describe('Orchestrator', () => {
  describe('实例创建', () => {
    it('应该创建 Orchestrator 实例', () => {
      const { createOrchestrator } = require('../../src/core/orchestrator');
      const orchestrator = createOrchestrator();

      expect(orchestrator).toBeDefined();
    });
  });
});