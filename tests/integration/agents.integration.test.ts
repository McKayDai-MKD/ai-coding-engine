/**
 * Agent 集成测试
 *
 * 测试 Agent 之间的协作
 */

describe('Agent Integration', () => {
  describe('Builder-Verifier 协作', () => {
    it('应该构建代码后进行验证', async () => {
      const { createBuilderAgent } = require('../../src/agents/builder.agent');
      const { createVerifierAgent } = require('../../src/agents/verifier.agent');

      const builder = createBuilderAgent();
      const verifier = createVerifierAgent();

      // Builder 构建
      const buildResult = await builder.build({
        taskId: 'integration-test',
        requirement: 'Create a simple function',
        language: 'typescript',
        context: {},
      });

      // Verifier 验证
      const verifyResult = await verifier.verify({
        runTests: true,
        runLint: true,
      });

      expect(buildResult).toBeDefined();
      expect(verifyResult).toBeDefined();
    });
  });

  describe('Verifier-Healer 协作', () => {
    it('应该验证失败后触发修复', async () => {
      const { createVerifierAgent } = require('../../src/agents/verifier.agent');
      const { createHealerAgent } = require('../../src/agents/healer.agent');

      const verifier = createVerifierAgent();
      const healer = createHealerAgent();

      // Verifier 验证
      const verifyResult = await verifier.verify({
        runTests: true,
        runLint: true,
      });

      // 如果验证失败，Healer 修复
      if (!verifyResult.success) {
        const healResult = await healer.fix({
          issue: verifyResult.issues?.[0] || { type: 'unknown', message: 'Verification failed' },
          context: { code: '' },
        });
        expect(healResult).toBeDefined();
      }

      expect(verifyResult).toBeDefined();
    });
  });

  describe('Orchestrator 协调所有 Agent', () => {
    it('应该协调完整的构建流程', async () => {
      const { createOrchestratorAgent } = require('../../src/agents/orchestrator.agent');

      const orchestrator = createOrchestratorAgent();

      // 决策下一步
      const decision = await orchestrator.makeDecision({
        task: {
          taskId: 'task-1',
          taskType: 'feature',
          description: 'Create login',
          priority: 1,
          complexity: 'medium',
          dependencies: [],
          requiredSkills: [],
        },
        agents: [
          { id: 'builder-1', type: 'builder', status: 'idle' },
          { id: 'verifier-1', type: 'verifier', status: 'idle' },
        ],
        systemHealth: {
          overallScore: 1,
          activeAgents: 2,
          pendingTasks: 1,
          errorRate: 0,
        },
        history: [],
      });

      expect(decision).toBeDefined();
      expect(['start', 'continue', 'pause', 'escalate', 'route_task']).toContain(decision.type);
    });
  });
});