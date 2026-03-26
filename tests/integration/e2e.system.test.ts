/**
 * 端到端系统测试
 *
 * 测试完整系统工作流程
 */

describe('End-to-End System', () => {
  describe('完整构建流程', () => {
    it('应该完成从任务创建到验证的完整流程', async () => {
      // 1. 创建任务队列
      const { createQueueService } = require('../../src/services/queue.service');
      const queue = createQueueService();

      // 2. 创建领域
      const { createDomainService } = require('../../src/services/domain.service');
      const domain = createDomainService();

      // 3. 创建会话管理器
      const { createSessionManager } = require('../../src/core/session-manager');
      const sessionManager = createSessionManager();

      // 4. 创建状态机
      const { createStateMachine } = require('../../src/core/state-machine');
      const stateMachine = createStateMachine();

      // 定义状态转换
      stateMachine.defineTransitions({
        idle: ['created'],
        created: ['running'],
        running: ['completed', 'failed'],
      });

      // 5. 创建任务
      await queue.addTask({
        type: 'feature',
        domain: 'core',
        description: 'Create helper function',
        priority: 1,
      });

      // 6. 创建领域
      await domain.create({
        name: 'core',
        description: 'Core functionality',
        dependencies: [],
      });

      // 7. 创建会话
      const session = await sessionManager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      // 8. 更新状态
      stateMachine.transition('created');
      await sessionManager.updateStatus(session.id, 'running');

      // 验证完整流程
      const queueStats = await queue.getStats();
      expect(queueStats.total).toBe(1);

      const domainStats = await domain.getStats();
      expect(domainStats.total).toBe(1);

      const updatedSession = await sessionManager.getSession(session.id);
      expect(updatedSession.status).toBe('running');

      expect(stateMachine.getCurrentState()).toBe('created');
    });
  });

  describe('Agent 协作流程', () => {
    it('应该协调 Orchestrator-Builder-Verifier-Healer 流程', async () => {
      const { createOrchestratorAgent } = require('../../src/agents/orchestrator.agent');
      const { createBuilderAgent } = require('../../src/agents/builder.agent');
      const { createVerifierAgent } = require('../../src/agents/verifier.agent');
      const { createHealerAgent } = require('../../src/agents/healer.agent');

      // 创建所有 Agent
      const orchestrator = createOrchestratorAgent();
      const builder = createBuilderAgent();
      const verifier = createVerifierAgent();
      const healer = createHealerAgent();

      // Orchestrator 决策
      const decision = await orchestrator.makeDecision({
        task: {
          taskId: 'e2e-task',
          taskType: 'feature',
          description: 'E2E test feature',
          priority: 1,
          complexity: 'low',
          dependencies: [],
          requiredSkills: [],
        },
        agents: [
          { id: 'builder-1', type: 'builder', status: 'idle' },
        ],
        systemHealth: {
          overallScore: 1,
          activeAgents: 1,
          pendingTasks: 0,
          errorRate: 0,
        },
        history: [],
      });

      expect(decision).toBeDefined();

      // 验证 Agent 可用性
      expect(builder).toBeDefined();
      expect(verifier).toBeDefined();
      expect(healer).toBeDefined();
    });
  });

  describe('Context 和 Session 管理', () => {
    it('应该正确管理上下文和会话', async () => {
      const { createContextManager } = require('../../src/core/context-manager');
      const { createSessionManager } = require('../../src/core/session-manager');

      const contextManager = createContextManager();
      const sessionManager = createSessionManager();

      // 创建多个会话
      const session1 = await sessionManager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      const session2 = await sessionManager.createSession({
        agentType: 'verifier',
        taskId: 'task-2',
      });

      // 为每个会话设置上下文
      contextManager.set(`session-${session1.id}`, {
        taskId: 'task-1',
        progress: 50,
      });

      contextManager.set(`session-${session2.id}`, {
        taskId: 'task-2',
        progress: 75,
      });

      // 验证上下文
      expect(contextManager.get(`session-${session1.id}`).progress).toBe(50);
      expect(contextManager.get(`session-${session2.id}`).progress).toBe(75);

      // 获取会话统计
      const stats = await sessionManager.getStats();
      expect(stats.total).toBe(2);
      expect(stats.byStatus.created).toBe(2);
    });
  });
});