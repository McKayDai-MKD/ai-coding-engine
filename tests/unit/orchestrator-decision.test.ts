/**
 * Orchestrator Agent - 决策规则测试
 *
 * TDD: 测试设计文档中定义的完整决策规则
 *
 * 设计文档 (design/agents/Agent-Roles.md:50-77):
 * - humanActionNeeded 检查
 * - 健康度检查
 * - 任务状态路由
 * - Domain 状态路由
 */

import { OrchestratorAgent } from '../../src/agents/orchestrator.agent';
import { DecisionContext, Decision, DecisionType } from '../../src/types/decision';

describe('OrchestratorAgent - 决策规则', () => {
  let orchestrator: OrchestratorAgent;

  beforeEach(() => {
    orchestrator = new OrchestratorAgent({});
  });

  // ============================================
  // 测试 1: 人类介入检查
  // ============================================
  describe('人类介入检查', () => {
    it('当 humanActionNeeded 存在时应返回 PAUSE 决策', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
        },
        systemHealth: {
          overallScore: 0.8,
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: {
          required: true,
          type: 'clarification',
          title: '需要澄清需求',
          createdAt: new Date().toISOString(),
        },
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.type).toBe('pause');
      expect(decision.reason.toLowerCase()).toContain('human');
    });

    it('当 humanActionNeeded 为 null 时应继续正常流程', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
        },
        systemHealth: {
          overallScore: 0.8,
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: null,
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.type).not.toBe('pause');
    });
  });

  // ============================================
  // 测试 2: 健康度检查
  // ============================================
  describe('健康度检查', () => {
    it('当 health.score < 60 时应调度 Healer', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
        },
        systemHealth: {
          overallScore: 0.4, // 40% < 60%
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: null,
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.agent).toBe('healer');
      expect(decision.reason).toContain('health');
    });

    it('当 health.score >= 60 时应继续正常流程', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
        },
        systemHealth: {
          overallScore: 0.7, // 70% >= 60%
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: null,
      };

      const decision = await orchestrator.makeDecision(context);

      // 不应该调度 healer（除非其他规则匹配）
      expect(decision.agent).not.toBe('healer');
    });
  });

  // ============================================
  // 测试 3: 任务状态路由
  // ============================================
  describe('任务状态路由', () => {
    it('当 task.status == "verifying" 时应调度 Verifier', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
          status: 'verifying',
        },
        systemHealth: {
          overallScore: 0.8,
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: null,
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.agent).toBe('verifier');
      expect(decision.type).toBe('route_task');
    });

    it('当 task.status == "healing" 时应调度 Healer', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
          status: 'healing',
        },
        systemHealth: {
          overallScore: 0.8,
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: null,
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.agent).toBe('healer');
      expect(decision.type).toBe('route_task');
    });

    it('当 task.status == "blocked" 时应返回 PAUSE 决策', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
          status: 'blocked',
        },
        systemHealth: {
          overallScore: 0.8,
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: null,
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.type).toBe('pause');
      expect(decision.reason).toContain('blocked');
    });

    it('当 task.status == "dev_complete" 时应触发验证流程', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
          status: 'dev_complete',
        },
        systemHealth: {
          overallScore: 0.8,
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: null,
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.agent).toBe('verifier');
    });
  });

  // ============================================
  // 测试 4: Domain 状态路由
  // ============================================
  describe('Domain 状态路由', () => {
    it('当 domain.status == "pending" 且依赖满足时应调度 Builder', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
        },
        systemHealth: {
          overallScore: 0.8,
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: null,
        domain: {
          id: 'DOMAIN-001',
          status: 'pending',
          dependencies: [],
          dependenciesMet: true,
        },
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.agent).toBe('builder');
    });

    it('当 domain.status == "pending" 且依赖不满足时应阻塞', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
        },
        systemHealth: {
          overallScore: 0.8,
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: null,
        domain: {
          id: 'DOMAIN-001',
          status: 'pending',
          dependencies: ['DOMAIN-000'],
          dependenciesMet: false,
        },
      };

      const decision = await orchestrator.makeDecision(context);

      expect(decision.type).toBe('pause');
      expect(decision.reason).toContain('dependen');
    });
  });

  // ============================================
  // 测试 5: 规则优先级
  // ============================================
  describe('规则优先级', () => {
    it('humanActionNeeded 检查应优先于健康度检查', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5,
          requiredSkills: [],
        },
        systemHealth: {
          overallScore: 0.3, // 低健康度
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: {
          required: true,
          type: 'clarification',
          title: '需要澄清',
          createdAt: new Date().toISOString(),
        },
      };

      const decision = await orchestrator.makeDecision(context);

      // 应该先处理 humanActionNeeded，而不是健康度
      expect(decision.type).toBe('pause');
      expect(decision.reason.toLowerCase()).toContain('human');
    });

    it('健康度检查应优先于默认路由', async () => {
      const context: DecisionContext = {
        task: {
          taskId: 'TASK-001',
          taskType: 'feature',
          priority: 5, // 非高优先级
          requiredSkills: [],
        },
        systemHealth: {
          overallScore: 0.3, // 低健康度
          errorRate: 0.1,
          memoryUsage: 0.5,
          cpuUsage: 0.5,
        },
        humanActionNeeded: null,
      };

      const decision = await orchestrator.makeDecision(context);

      // 应该调度 healer，而不是 builder
      expect(decision.agent).toBe('healer');
    });
  });
});