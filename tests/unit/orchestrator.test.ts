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

  describe('决策', () => {
    it('应该根据状态决定下一步行动', async () => {
      const { createOrchestrator } = require('../../src/core/orchestrator');
      const orchestrator = createOrchestrator();

      const decision = await orchestrator.decide({
        hasPendingTasks: true,
        currentTask: null,
        systemHealth: 100,
      });

      expect(decision.action).toBeDefined();
      expect(['start_task', 'continue_task', 'idle']).toContain(decision.action);
    });

    it('有当前任务时应该继续执行', async () => {
      const { createOrchestrator } = require('../../src/core/orchestrator');
      const orchestrator = createOrchestrator();

      const decision = await orchestrator.decide({
        hasPendingTasks: true,
        currentTask: { id: 'task-1', name: '测试任务' },
        systemHealth: 100,
      });

      expect(decision.action).toBe('continue_task');
    });
  });

  describe('行动执行', () => {
    it('应该执行指定行动', async () => {
      const { createOrchestrator } = require('../../src/core/orchestrator');
      const orchestrator = createOrchestrator();

      const result = await orchestrator.executeAction('start_task', {
        taskId: 'task-1',
      });

      expect(result.success).toBe(true);
      expect(result.action).toBe('start_task');
    });
  });

  describe('系统状态', () => {
    it('应该获取系统状态', () => {
      const { createOrchestrator } = require('../../src/core/orchestrator');
      const orchestrator = createOrchestrator();

      const status = orchestrator.getStatus();

      expect(status.isRunning).toBeDefined();
      expect(status.currentTask).toBeDefined();
      expect(status.pendingTasks).toBeDefined();
    });
  });
});