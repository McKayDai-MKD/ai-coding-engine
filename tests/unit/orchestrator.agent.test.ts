/**
 * Orchestrator Agent 单元测试
 *
 * TDD: 先定义测试，再实现功能
 */

describe('OrchestratorAgent', () => {
  let orchestrator: any;
  let mockRuntime: any;
  let mockLlmService: any;

  beforeEach(() => {
    jest.resetModules();

    // 创建 mock 服务
    mockRuntime = {
      createSession: jest.fn().mockReturnValue({ sessionId: 'session-1' }),
      execute: jest.fn().mockResolvedValue({ success: true }),
      getStats: jest.fn().mockReturnValue({ totalSessions: 0 }),
    };

    mockLlmService = {
      complete: jest.fn().mockResolvedValue({
        success: true,
        data: {
          content: JSON.stringify({
            decision: 'route_task',
            agent: 'builder',
            reason: 'Task requires code generation',
            confidence: 0.9,
          }),
        },
      }),
    };

    // 创建 Orchestrator 实例
    const { createOrchestratorAgent } = require('../../src/agents/orchestrator.agent');
    orchestrator = createOrchestratorAgent({
      runtime: mockRuntime,
      llmService: mockLlmService,
      enableLogging: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('决策功能', () => {
    it('应该根据任务类型路由到正确的 Agent', async () => {
      const context = {
        task: {
          taskId: 'task-1',
          taskType: 'feature',
          description: 'Create login page',
          priority: 1,
          complexity: 'medium',
          dependencies: [],
          requiredSkills: ['frontend', 'react'],
        },
        agents: [
          { agentType: 'builder', status: 'idle', currentTask: null, queueLength: 0 },
          { agentType: 'verifier', status: 'idle', currentTask: null, queueLength: 0 },
        ],
        systemHealth: {
          overallScore: 0.9,
          activeAgents: 2,
          pendingTasks: 1,
          errorRate: 0,
        },
        history: [],
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision).toBeDefined();
      expect(decision.type).toBe('route_task');
      expect(decision.agent).toBeDefined();
    });

    it('应该检测到高优先级任务', async () => {
      const context = {
        task: {
          taskId: 'task-urgent',
          taskType: 'bugfix',
          description: 'Critical security vulnerability',
          priority: 10,
          complexity: 'high',
          dependencies: [],
          requiredSkills: ['security'],
        },
        agents: [
          { agentType: 'healer', status: 'idle', currentTask: null, queueLength: 0 },
        ],
        systemHealth: { overallScore: 0.8, activeAgents: 1, pendingTasks: 5, errorRate: 0.1 },
        history: [],
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.confidence).toBeGreaterThan(0.5);
    });

    it('应该在系统不健康时暂停', async () => {
      const context = {
        task: {
          taskId: 'task-1',
          taskType: 'feature',
          description: 'New feature',
          priority: 1,
          complexity: 'low',
          dependencies: [],
          requiredSkills: [],
        },
        agents: [],
        systemHealth: {
          overallScore: 0.3,
          activeAgents: 0,
          pendingTasks: 100,
          errorRate: 0.8,
        },
        history: [],
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.type).toBe('route_task');
      expect(decision.agent).toBe('healer');
      expect(decision.reason.toLowerCase()).toContain('health');
    });
  });

  describe('Agent 选择', () => {
    it('应该选择最合适的空闲 Agent', () => {
      const agents = [
        { agentType: 'builder', status: 'idle', currentTask: null, queueLength: 0 },
        { agentType: 'verifier', status: 'busy', currentTask: 'task-1', queueLength: 2 },
        { agentType: 'healer', status: 'idle', currentTask: null, queueLength: 0 },
      ];

      const selected = orchestrator.selectAgent(agents, 'builder');

      expect(selected).toBeDefined();
      expect(selected.agentType).toBe('builder');
      expect(selected.status).toBe('idle');
    });

    it('应该在所有 Agent 忙碌时返回 null', () => {
      const agents = [
        { agentType: 'builder', status: 'busy', currentTask: 'task-1', queueLength: 3 },
        { agentType: 'verifier', status: 'busy', currentTask: 'task-2', queueLength: 1 },
      ];

      const selected = orchestrator.selectAgent(agents, 'builder');

      expect(selected).toBeNull();
    });
  });

  describe('规则引擎', () => {
    it('应该注册自定义规则', () => {
      const rule = {
        id: 'custom-rule-1',
        name: 'Always use builder for features',
        condition: (ctx: any) => ctx.task.taskType === 'feature',
        action: (ctx: any) => ({
          type: 'route_task',
          agent: 'builder',
          reason: 'Feature tasks go to builder',
          confidence: 1.0,
        }),
        priority: 100,
        enabled: true,
      };

      orchestrator.registerRule(rule);

      const rules = orchestrator.getRules();
      expect(rules.length).toBeGreaterThan(0);
      expect(rules.find((r: any) => r.id === 'custom-rule-1')).toBeDefined();
    });

    it('应该禁用规则', () => {
      orchestrator.registerRule({
        id: 'test-rule',
        name: 'Test',
        condition: () => true,
        action: () => ({ type: 'continue', agent: 'orchestrator', reason: 'test', confidence: 1 }),
        priority: 1,
        enabled: true,
      });

      orchestrator.disableRule('test-rule');

      const rules = orchestrator.getRules();
      const rule = rules.find((r: any) => r.id === 'test-rule');
      expect(rule.enabled).toBe(false);
    });
  });

  describe('历史记录', () => {
    it('应该记录决策历史', async () => {
      const context = {
        task: { taskId: 'task-1', taskType: 'feature', description: 'Test', priority: 1, complexity: 'low', dependencies: [], requiredSkills: [] },
        agents: [{ agentType: 'builder', status: 'idle', currentTask: null, queueLength: 0 }],
        systemHealth: { overallScore: 0.9, activeAgents: 1, pendingTasks: 0, errorRate: 0 },
        history: [],
      };

      await orchestrator.makeDecision(context);

      const history = orchestrator.getDecisionHistory();
      expect(history.length).toBe(1);
    });

    it('应该限制历史记录大小', async () => {
      // 执行多次决策
      for (let i = 0; i < 150; i++) {
        const context = {
          task: { taskId: `task-${i}`, taskType: 'feature', description: 'Test', priority: 1, complexity: 'low', dependencies: [], requiredSkills: [] },
          agents: [{ agentType: 'builder', status: 'idle', currentTask: null, queueLength: 0 }],
          systemHealth: { overallScore: 0.9, activeAgents: 1, pendingTasks: 0, errorRate: 0 },
          history: [],
        };
        await orchestrator.makeDecision(context);
      }

      const history = orchestrator.getDecisionHistory();
      expect(history.length).toBeLessThanOrEqual(100);
    });
  });

  describe('统计分析', () => {
    it('应该返回决策统计', async () => {
      const context = {
        task: { taskId: 'task-1', taskType: 'feature', description: 'Test', priority: 1, complexity: 'low', dependencies: [], requiredSkills: [] },
        agents: [{ agentType: 'builder', status: 'idle', currentTask: null, queueLength: 0 }],
        systemHealth: { overallScore: 0.9, activeAgents: 1, pendingTasks: 0, errorRate: 0 },
        history: [],
      };

      await orchestrator.makeDecision(context);

      const stats = orchestrator.getStats();
      expect(stats.totalDecisions).toBe(1);
    });
  });
});