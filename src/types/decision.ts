/**
 * Agent 决策引擎类型定义
 */

import type { ID, Timestamp } from '../common';
import type { AgentTypeString } from './agent';

/**
 * 决策类型
 */
export type DecisionType =
  | 'route_task'      // 路由任务到具体 Agent
  | 'priority_change' // 改变任务优先级
  | 'block_task'      // 阻塞任务
  | 'escalate'        // 升级问题
  | 'pause'           // 暂停执行
  | 'continue'        // 继续执行
  | 'complete'        // 完成任务
  | 'retry'           // 重试操作
  | 'abort';          // 中止任务

/**
 * 决策结果
 */
export interface Decision {
  id: ID;
  type: DecisionType;
  agent: AgentTypeString;
  reason: string;
  confidence: number; // 0-1
  targetId: ID | null;
  message: string;
  suggestedActions: SuggestedAction[];
  timestamp: Timestamp;
}

/**
 * 建议操作
 */
export interface SuggestedAction {
  action: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  estimatedTime?: number;
  dependencies?: ID[];
}

/**
 * Agent 能力
 */
export interface AgentCapability {
  agentType: AgentTypeString;
  skills: string[];
  maxConcurrent: number;
  avgResponseTime: number;
  successRate: number;
}

/**
 * 任务上下文
 */
export interface TaskContext {
  taskId: ID;
  taskType: string;
  description: string;
  priority: number;
  complexity: 'low' | 'medium' | 'high';
  dependencies: ID[];
  requiredSkills: string[];
  deadline?: Timestamp;
  metadata?: Record<string, unknown>;
}

/**
 * Agent 状态
 */
export interface AgentState {
  agentType: AgentTypeString;
  status: 'idle' | 'busy' | 'error' | 'paused';
  currentTask: ID | null;
  queueLength: number;
  lastActivity: Timestamp;
  errorCount: number;
  successCount: number;
}

/**
 * 决策上下文
 */
export interface DecisionContext {
  task: TaskContext;
  agents: AgentState[];
  systemHealth: {
    overallScore: number;
    activeAgents: number;
    pendingTasks: number;
    errorRate: number;
  };
  history: Decision[];
  constraints?: {
    maxAgents?: number;
    timeout?: number;
    priorityThreshold?: number;
  };
}

/**
 * 决策规则
 */
export interface DecisionRule {
  id: string;
  name: string;
  condition: (context: DecisionContext) => boolean;
  action: (context: DecisionContext) => Decision;
  priority: number;
  enabled: boolean;
}

/**
 * Orchestrator 配置
 */
export interface OrchestratorConfig {
  maxRetries: number;
  confidenceThreshold: number;
  enableLearning: boolean;
  decisionTimeout: number;
  maxHistorySize: number;
}