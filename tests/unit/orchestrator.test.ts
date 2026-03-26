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

  describe('服务注册', () => {
    it('应该注册服务', () => {
      const { createOrchestrator } = require('../../src/core/orchestrator');
      const orchestrator = createOrchestrator();

      const mockService = { name: 'test', execute: () => {} };
      orchestrator.registerService('testService', mockService);

      const service = orchestrator.getService('testService');
      expect(service).toBe(mockService);
    });
  });

  describe('调度执行', () => {
    it('应该执行一次调度循环', async () => {
      const { createOrchestrator } = require('../../src/core/orchestrator');
      const orchestrator = createOrchestrator();

      const result = await orchestrator.tick();

      expect(result).toBeDefined();
      expect(result.action).toBeDefined();
      expect(result.timestamp).toBeDefined();
    });
  });
});