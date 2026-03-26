/**
 * PlannerAgent 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('PlannerAgent', () => {
  describe('实例创建', () => {
    it('应该创建 PlannerAgent 实例', () => {
      const { createPlannerAgent } = require('../../src/agents/planner.agent');
      const planner = createPlannerAgent();

      expect(planner).toBeDefined();
    });
  });

  describe('任务规划', () => {
    it('应该创建任务计划', async () => {
      const { createPlannerAgent } = require('../../src/agents/planner.agent');
      const planner = createPlannerAgent();

      const plan = await planner.createPlan({
        goal: '实现用户登录功能',
        constraints: ['使用 JWT', '支持多端登录'],
      });

      expect(plan).toBeDefined();
      expect(plan.steps).toBeDefined();
      expect(plan.steps.length).toBeGreaterThan(0);
    });

    it('应该分解复杂任务', async () => {
      const { createPlannerAgent } = require('../../src/agents/planner.agent');
      const planner = createPlannerAgent();

      const subtasks = await planner.decomposeTask({
        task: '构建完整的认证系统',
        maxDepth: 3,
      });

      expect(subtasks).toBeDefined();
      expect(subtasks.length).toBeGreaterThan(1);
    });
  });

  describe('依赖分析', () => {
    it('应该分析任务依赖', async () => {
      const { createPlannerAgent } = require('../../src/agents/planner.agent');
      const planner = createPlannerAgent();

      const tasks = [
        { id: '1', name: '设计数据库', dependencies: [] },
        { id: '2', name: '实现 API', dependencies: ['1'] },
        { id: '3', name: '编写测试', dependencies: ['2'] },
      ];

      const order = await planner.analyzeDependencies(tasks);

      expect(order).toBeDefined();
      expect(order[0]).toBe('1');
    });
  });

  describe('优先级排序', () => {
    it('应该按优先级排序任务', async () => {
      const { createPlannerAgent } = require('../../src/agents/planner.agent');
      const planner = createPlannerAgent();

      const tasks = [
        { id: '1', name: '低优先级', priority: 1 },
        { id: '2', name: '高优先级', priority: 3 },
        { id: '3', name: '中优先级', priority: 2 },
      ];

      const sorted = await planner.prioritize(tasks);

      expect(sorted[0].id).toBe('2');
      expect(sorted[2].id).toBe('1');
    });
  });

  describe('计划估算', () => {
    it('应该估算完成时间', async () => {
      const { createPlannerAgent } = require('../../src/agents/planner.agent');
      const planner = createPlannerAgent();

      const plan = await planner.createPlan({
        goal: '简单功能',
        constraints: [],
      });

      expect(plan.estimatedTime).toBeDefined();
      expect(plan.estimatedTime).toBeGreaterThan(0);
    });
  });
});