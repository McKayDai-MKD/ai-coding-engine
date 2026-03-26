/**
 * PlannerAgent - 任务规划 Agent
 *
 * 负责任务分解、依赖分析、优先级排序、时间估算
 */

import { BaseAgent } from './base-agent';
import type { AgentContext, AgentResult } from '../types';

/**
 * 计划步骤
 */
interface PlanStep {
  id: string;
  name: string;
  description?: string;
  dependencies?: string[];
  estimatedHours?: number;
}

/**
 * 任务计划
 */
interface TaskPlan {
  steps: PlanStep[];
  estimatedTime: number;
  createdAt: Date;
}

/**
 * PlannerAgent 任务规划 Agent
 */
class PlannerAgent extends BaseAgent {
  constructor() {
    super('planner');
  }

  async execute(context: AgentContext): Promise<AgentResult> {
    const plan = await this.createPlan({
      goal: context.input?.goal as string || 'Complete task',
      constraints: (context.input?.constraints as string[]) || [],
    });

    return this.createSuccessResult('plan', 'Task plan created', {
      metrics: { steps: plan.steps.length, estimatedHours: plan.estimatedTime },
    });
  }

  async createPlan(options: {
    goal: string;
    constraints: string[];
  }): Promise<TaskPlan> {
    // 基于目标创建简单计划
    const steps: PlanStep[] = [
      { id: '1', name: '分析需求', estimatedHours: 1 },
      { id: '2', name: '设计方案', estimatedHours: 2, dependencies: ['1'] },
      { id: '3', name: '实现功能', estimatedHours: 4, dependencies: ['2'] },
      { id: '4', name: '测试验证', estimatedHours: 2, dependencies: ['3'] },
    ];

    // 添加约束相关步骤
    options.constraints.forEach((constraint, idx) => {
      steps.push({
        id: `c${idx + 1}`,
        name: `处理约束: ${constraint}`,
        estimatedHours: 1,
        dependencies: ['1'],
      });
    });

    const estimatedTime = steps.reduce((sum, s) => sum + (s.estimatedHours || 0), 0);

    return {
      steps,
      estimatedTime,
      createdAt: new Date(),
    };
  }

  async decomposeTask(options: {
    task: string;
    maxDepth: number;
  }): Promise<string[]> {
    // 简单分解逻辑
    const subtasks = [
      `${options.task} - 需求分析`,
      `${options.task} - 设计`,
      `${options.task} - 实现`,
      `${options.task} - 测试`,
    ];

    return subtasks;
  }

  async analyzeDependencies(tasks: Array<{ id: string; name: string; dependencies: string[] }>): Promise<string[]> {
    // 拓扑排序
    const result: string[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (taskId: string) => {
      if (visited.has(taskId)) return;
      if (visiting.has(taskId)) return; // 循环依赖

      visiting.add(taskId);
      const task = tasks.find(t => t.id === taskId);
      if (task) {
        for (const dep of task.dependencies) {
          visit(dep);
        }
      }
      visiting.delete(taskId);
      visited.add(taskId);
      result.push(taskId);
    };

    for (const task of tasks) {
      visit(task.id);
    }

    return result;
  }

  async prioritize(tasks: Array<{ id: string; name: string; priority: number }>): Promise<Array<{ id: string; name: string; priority: number }>> {
    return [...tasks].sort((a, b) => b.priority - a.priority);
  }
}

/**
 * 创建 PlannerAgent 实例
 */
export function createPlannerAgent(): PlannerAgent {
  return new PlannerAgent();
}