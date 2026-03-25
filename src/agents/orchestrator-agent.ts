import { BaseAgent } from './base-agent';
import type {
  AgentContext,
  AgentResult,
  Decision,
  HumanActionNeeded,
  OrchestratorOutput,
} from '../types';

/**
 * Orchestrator Agent - 系统唯一的调度者
 *
 * 职责：
 * - 读取项目状态
 * - 决定下一个应该运行的 Agent
 * - 处理异常和回滚
 * - 生成会话摘要
 */
export class OrchestratorAgent extends BaseAgent {
  constructor() {
    super('orchestrator', {
      maxRetries: 1,
      timeout: 60000, // 1 minute
    });
  }

  /**
   * 执行调度决策
   */
  async execute(context: AgentContext): Promise<AgentResult> {
    this.log('info', 'Starting orchestrator decision cycle');

    // Phase 1: 读取项目状态（已在 context 中）

    // Phase 2: 检查阻塞条件
    const blockResult = this.checkBlockingConditions(context);
    if (blockResult) {
      return blockResult;
    }

    // Phase 3: 决定下一个任务
    const decision = this.makeDecision(context);

    // Phase 4: 生成输出
    const output = this.generateOutput(context, decision);

    this.log('info', 'Orchestrator decision', {
      action: output.action,
      target: output.target,
    });

    return this.createSuccessResult(
      output.action,
      output.message,
      {
        target: output.target || undefined,
        nextAgent: output.action === 'PAUSE' ? 'PAUSE' : output.action as any,
        metrics: {
          pendingTasks: context.queue.pendingTasks.length,
          healthScore: context.health.overallScore,
        },
      }
    );
  }

  /**
   * 检查阻塞条件
   */
  private checkBlockingConditions(context: AgentContext): AgentResult | null {
    // 规则1: 检查人类介入需求
    if (context.queue.humanActionNeeded) {
      this.log('warn', 'Human action needed', {
        title: context.queue.humanActionNeeded.title,
      });

      return this.createHumanNeededResult(
        'PAUSE',
        context.queue.humanActionNeeded
      );
    }

    // 规则2: 检查健康度
    if (context.health.overallScore < 60) {
      this.log('warn', 'Health score below threshold', {
        score: context.health.overallScore,
      });

      return this.createSuccessResult(
        'Healer',
        'Health score below threshold, dispatching Healer',
        {
          target: 'project',
          nextAgent: 'healer',
          metrics: { healthScore: context.health.overallScore },
        }
      );
    }

    // 规则3: 检查阻塞域
    const blockedDomains = context.domains.filter(d => d.status === 'blocked');
    if (blockedDomains.length > 0) {
      this.log('warn', 'Blocked domains found', {
        count: blockedDomains.length,
        domains: blockedDomains.map(d => d.id),
      });

      const humanAction: HumanActionNeeded = {
        required: true,
        type: 'fix_failed',
        title: `${blockedDomains.length}个域被阻塞`,
        description: blockedDomains.map(d => `- ${d.name}: ${d.blockers.join(', ')}`).join('\n'),
        createdAt: new Date().toISOString(),
      };

      return this.createHumanNeededResult('PAUSE', humanAction);
    }

    return null;
  }

  /**
   * 做出调度决策
   */
  private makeDecision(context: AgentContext): Decision {
    const now = new Date().toISOString();

    // 规则4: 当前没有任务，从待办中取
    if (!context.queue.currentTask && context.queue.pendingTasks.length > 0) {
      const nextTask = context.queue.pendingTasks[0]!;

      return {
        action: 'Builder',
        reason: `开始新任务: ${nextTask.name}`,
        target: nextTask.id,
        timestamp: now,
        details: {
          taskId: nextTask.id,
          taskName: nextTask.name,
          priority: nextTask.priority,
        },
      };
    }

    // 规则5: 当前任务完成，取下一个
    if (context.queue.currentTask?.status === 'done') {
      const nextTask = context.queue.pendingTasks[0];

      if (nextTask) {
        return {
          action: 'Builder',
          reason: `任务完成，开始下一个: ${nextTask.name}`,
          target: nextTask.id,
          timestamp: now,
        };
      } else {
        return {
          action: 'PAUSE',
          reason: '所有任务已完成',
          timestamp: now,
        };
      }
    }

    // 规则6: 当前任务正在验证
    if (context.queue.currentTask?.status === 'verifying') {
      return {
        action: 'Verifier',
        reason: '任务需要验证',
        target: this.findDomainForTask(context, context.queue.currentTask.id) || undefined,
        timestamp: now,
      };
    }

    // 规则7: 当前任务正在修复
    if (context.queue.currentTask?.status === 'healing') {
      return {
        action: 'Healer',
        reason: '任务需要修复',
        target: this.findDomainForTask(context, context.queue.currentTask.id) || undefined,
        timestamp: now,
      };
    }

    // 规则8: 当前任务正在开发中
    if (context.queue.currentTask?.status === 'in_progress') {
      return {
        action: 'Builder',
        reason: '继续开发任务',
        target: context.queue.currentTask.id,
        timestamp: now,
      };
    }

    // 规则9: 开发完成，需要验证
    if (context.queue.currentTask?.status === 'dev_complete') {
      return {
        action: 'Verifier',
        reason: '开发完成，开始验证',
        target: this.findDomainForTask(context, context.queue.currentTask.id) || undefined,
        timestamp: now,
      };
    }

    // 默认: 无任务
    return {
      action: 'PAUSE',
      reason: '没有待处理的任务',
      timestamp: now,
    };
  }

  /**
   * 查找任务对应的域
   */
  private findDomainForTask(context: AgentContext, taskId: string): string | null {
    const domain = context.domains.find(d => d.taskId === taskId);
    return domain?.id || null;
  }

  /**
   * 生成输出
   */
  private generateOutput(_context: AgentContext, decision: Decision): OrchestratorOutput {
    return {
      action: decision.action,
      reason: decision.reason,
      target: decision.target || null,
      message: this.formatMessage(decision),
      updates: {
        queue: {
          lastDecision: decision,
          updatedAt: new Date().toISOString(),
        },
      },
    };
  }

  /**
   * 格式化消息
   */
  private formatMessage(decision: Decision): string {
    const parts = [`ACTION: ${decision.action}`, `REASON: ${decision.reason}`];

    if (decision.target) {
      parts.push(`TARGET: ${decision.target}`);
    }

    if (decision.details) {
      parts.push(`DETAILS: ${JSON.stringify(decision.details)}`);
    }

    return parts.join('\n');
  }
}