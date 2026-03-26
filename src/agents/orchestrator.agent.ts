/**
 * Orchestrator Agent
 *
 * 负责任务调度、决策和 Agent 分配
 */

import type {
  Decision,
  DecisionType,
  DecisionContext,
  DecisionRule,
  AgentState,
  OrchestratorConfig,
  TaskContext,
} from '../types/decision';
import type { AgentTypeString } from '../types/agent';
import type { LLMService } from '../services/llm.service';
import type { AgentRuntime } from '../services/agent-runtime.service';
import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * 默认配置
 */
const DEFAULT_CONFIG: OrchestratorConfig = {
  maxRetries: 3,
  confidenceThreshold: 0.7,
  enableLearning: true,
  decisionTimeout: 30000,
  maxHistorySize: 100,
};

/**
 * 任务类型到 Agent 的映射
 */
const TASK_AGENT_MAPPING: Record<string, AgentTypeString> = {
  feature: 'builder',
  bugfix: 'healer',
  refactor: 'builder',
  test: 'verifier',
  docs: 'builder',
  security: 'healer',
  optimization: 'builder',
};

/**
 * Orchestrator Agent 实现
 */
export class OrchestratorAgent {
  private config: OrchestratorConfig;
  private runtime?: AgentRuntime;
  private llmService?: LLMService;
  private rules: DecisionRule[] = [];
  private decisionHistory: Decision[] = [];
  private logger = createLogger('orchestrator');

  constructor(options: {
    runtime?: AgentRuntime;
    llmService?: LLMService;
    config?: Partial<OrchestratorConfig>;
    enableLogging?: boolean;
  }) {
    this.config = { ...DEFAULT_CONFIG, ...options.config };
    this.runtime = options.runtime;
    this.llmService = options.llmService;

    // 初始化默认规则
    this.initializeDefaultRules();
  }

  /**
   * 初始化默认决策规则
   */
  private initializeDefaultRules(): void {
    // 规则1: 系统健康度检查
    this.rules.push({
      id: 'health-check',
      name: 'System Health Check',
      condition: (ctx) => ctx.systemHealth.overallScore < 0.5,
      action: (ctx) => ({
        id: this.generateId(),
        type: 'pause' as DecisionType,
        agent: 'orchestrator' as AgentTypeString,
        reason: `System health is low (${ctx.systemHealth.overallScore.toFixed(2)}). Pausing to prevent errors.`,
        confidence: 1.0,
        targetId: ctx.task.taskId,
        message: 'System health check triggered pause',
        suggestedActions: [
          { action: 'Check system resources', priority: 'high' },
          { action: 'Review error logs', priority: 'high' },
        ],
        timestamp: new Date().toISOString(),
      }),
      priority: 1000,
      enabled: true,
    });

    // 规则2: 高错误率检查
    this.rules.push({
      id: 'error-rate-check',
      name: 'High Error Rate Check',
      condition: (ctx) => ctx.systemHealth.errorRate > 0.5,
      action: (ctx) => ({
        id: this.generateId(),
        type: 'pause' as DecisionType,
        agent: 'orchestrator' as AgentTypeString,
        reason: `High error rate detected (${(ctx.systemHealth.errorRate * 100).toFixed(1)}%). Pausing execution.`,
        confidence: 1.0,
        targetId: ctx.task.taskId,
        message: 'High error rate triggered pause',
        suggestedActions: [
          { action: 'Investigate recent errors', priority: 'critical' },
          { action: 'Run diagnostic checks', priority: 'high' },
        ],
        timestamp: new Date().toISOString(),
      }),
      priority: 900,
      enabled: true,
    });

    // 规则3: 高优先级任务
    this.rules.push({
      id: 'priority-escalation',
      name: 'High Priority Escalation',
      condition: (ctx) => ctx.task.priority >= 8,
      action: (ctx) => ({
        id: this.generateId(),
        type: 'route_task' as DecisionType,
        agent: this.determineAgent(ctx.task),
        reason: `High priority task (${ctx.task.priority}) requires immediate attention`,
        confidence: 0.95,
        targetId: ctx.task.taskId,
        message: 'High priority task routed for immediate execution',
        suggestedActions: [
          { action: 'Begin execution immediately', priority: 'critical' },
        ],
        timestamp: new Date().toISOString(),
      }),
      priority: 500,
      enabled: true,
    });

    // 规则4: 默认路由
    this.rules.push({
      id: 'default-route',
      name: 'Default Task Routing',
      condition: () => true,
      action: (ctx) => ({
        id: this.generateId(),
        type: 'route_task' as DecisionType,
        agent: this.determineAgent(ctx.task),
        reason: `Task type '${ctx.task.taskType}' routed to ${this.determineAgent(ctx.task)}`,
        confidence: 0.8,
        targetId: ctx.task.taskId,
        message: 'Task routed based on type mapping',
        suggestedActions: [
          { action: 'Execute task', priority: 'medium' },
        ],
        timestamp: new Date().toISOString(),
      }),
      priority: 1,
      enabled: true,
    });

    this.logger.debug(`Initialized ${this.rules.length} default rules`);
  }

  /**
   * 做出决策
   */
  async makeDecision(context: DecisionContext): Promise<Decision> {
    const startTime = Date.now();

    this.logger.info('Making decision', {
      taskId: context.task.taskId,
      taskType: context.task.taskType,
      priority: context.task.priority,
    });

    // 按优先级排序规则
    const sortedRules = [...this.rules]
      .filter(r => r.enabled)
      .sort((a, b) => b.priority - a.priority);

    // 应用规则
    for (const rule of sortedRules) {
      try {
        if (rule.condition(context)) {
          const decision = rule.action(context);

          // 记录历史
          this.recordDecision(decision);

          this.logger.info('Decision made', {
            rule: rule.name,
            type: decision.type,
            agent: decision.agent,
            confidence: decision.confidence,
            duration: `${Date.now() - startTime}ms`,
          });

          return decision;
        }
      } catch (error) {
        this.logger.error(`Rule '${rule.name}' failed`, error);
      }
    }

    // 默认决策（不应该到达这里）
    const defaultDecision: Decision = {
      id: this.generateId(),
      type: 'continue',
      agent: 'orchestrator',
      reason: 'No matching rule found, continuing orchestration',
      confidence: 0.5,
      targetId: context.task.taskId,
      message: 'Default decision applied',
      suggestedActions: [],
      timestamp: new Date().toISOString(),
    };

    this.recordDecision(defaultDecision);
    return defaultDecision;
  }

  /**
   * 确定任务的 Agent
   */
  private determineAgent(task: TaskContext): AgentTypeString {
    // 根据任务类型映射
    const mappedAgent = TASK_AGENT_MAPPING[task.taskType];
    if (mappedAgent) {
      return mappedAgent;
    }

    // 根据所需技能判断
    if (task.requiredSkills.includes('testing') || task.requiredSkills.includes('qa')) {
      return 'verifier';
    }

    if (task.requiredSkills.includes('security') || task.requiredSkills.includes('bugfix')) {
      return 'healer';
    }

    // 默认使用 builder
    return 'builder';
  }

  /**
   * 选择 Agent
   */
  selectAgent(agents: AgentState[], preferredType: AgentTypeString): AgentState | null {
    // 首先找首选类型的空闲 Agent
    const preferred = agents.find(
      a => a.agentType === preferredType && a.status === 'idle'
    );
    if (preferred) {
      return preferred;
    }

    // 找任意空闲 Agent
    const anyIdle = agents.find(a => a.status === 'idle');
    if (anyIdle) {
      return anyIdle;
    }

    // 没有空闲 Agent
    return null;
  }

  /**
   * 注册规则
   */
  registerRule(rule: DecisionRule): void {
    const existingIndex = this.rules.findIndex(r => r.id === rule.id);
    if (existingIndex >= 0) {
      this.rules[existingIndex] = rule;
      this.logger.debug(`Updated rule: ${rule.id}`);
    } else {
      this.rules.push(rule);
      this.logger.debug(`Registered rule: ${rule.id}`);
    }
  }

  /**
   * 禁用规则
   */
  disableRule(ruleId: string): boolean {
    const rule = this.rules.find(r => r.id === ruleId);
    if (rule) {
      rule.enabled = false;
      this.logger.debug(`Disabled rule: ${ruleId}`);
      return true;
    }
    return false;
  }

  /**
   * 启用规则
   */
  enableRule(ruleId: string): boolean {
    const rule = this.rules.find(r => r.id === ruleId);
    if (rule) {
      rule.enabled = true;
      this.logger.debug(`Enabled rule: ${ruleId}`);
      return true;
    }
    return false;
  }

  /**
   * 获取所有规则
   */
  getRules(): DecisionRule[] {
    return [...this.rules];
  }

  /**
   * 获取决策历史
   */
  getDecisionHistory(): Decision[] {
    return [...this.decisionHistory];
  }

  /**
   * 清除决策历史
   */
  clearHistory(): void {
    this.decisionHistory = [];
    this.logger.info('Decision history cleared');
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    totalDecisions: number;
    byType: Record<DecisionType, number>;
    byAgent: Record<string, number>;
    avgConfidence: number;
  } {
    const byType = {} as Record<DecisionType, number>;
    const byAgent: Record<string, number> = {};
    let totalConfidence = 0;

    for (const decision of this.decisionHistory) {
      byType[decision.type] = (byType[decision.type] || 0) + 1;
      byAgent[decision.agent] = (byAgent[decision.agent] || 0) + 1;
      totalConfidence += decision.confidence;
    }

    return {
      totalDecisions: this.decisionHistory.length,
      byType,
      byAgent,
      avgConfidence: this.decisionHistory.length > 0
        ? totalConfidence / this.decisionHistory.length
        : 0,
    };
  }

  /**
   * 记录决策
   */
  private recordDecision(decision: Decision): void {
    this.decisionHistory.push(decision);

    // 限制历史大小
    if (this.decisionHistory.length > this.config.maxHistorySize) {
      this.decisionHistory.shift();
    }
  }

  /**
   * 生成 ID
   */
  private generateId(): string {
    return `decision-${uuidv4().substring(0, 8)}`;
  }
}

/**
 * 创建 Orchestrator Agent 实例
 */
export function createOrchestratorAgent(options: {
  runtime?: AgentRuntime;
  llmService?: LLMService;
  config?: Partial<OrchestratorConfig>;
  enableLogging?: boolean;
} = {}): OrchestratorAgent {
  return new OrchestratorAgent(options);
}