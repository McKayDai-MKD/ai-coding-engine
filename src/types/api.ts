import type { ID, Timestamp, Pagination } from './common';
import type { Task, CreateTaskParams, TaskFilter } from './queue';
import type { Domain, CreateDomainParams, DomainFilter, DomainProgress } from './domain';
import type { HealthReport, Issue, GateReport, HealthScanParams } from './health';
import type { KnowledgeEntry, KnowledgeSearchParams, KnowledgeSearchResult, CreateKnowledgeParams } from './knowledge';
import type { AgentSession } from './agent';
import { AgentType } from './agent';

/**
 * API 响应包装
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    timestamp: Timestamp;
    requestId: ID;
    duration?: number;
  };
}

/**
 * 项目概览
 */
export interface ProjectOverview {
  queue: {
    pending: number;
    active: number;
    completed: number;
    blocked: number;
  };
  domains: {
    total: number;
    passed: number;
    inProgress: number;
  };
  health: {
    score: number;
    status: string;
    trend: string;
  };
  issues: {
    critical: number;
    high: number;
    open: number;
  };
  lastUpdated: Timestamp;
}

/**
 * 任务列表响应
 */
export interface TaskListResponse {
  currentTask: Task | null;
  pendingTasks: Task[];
  completedTasks: ID[];
  statistics: {
    total: number;
    completed: number;
    pending: number;
    blocked: number;
  };
}

/**
 * 域列表响应
 */
export interface DomainListResponse {
  domains: Domain[];
  statistics: {
    total: number;
    passed: number;
    inProgress: number;
    averageHealth: number;
  };
}

/**
 * 创建任务请求
 */
export interface CreateTaskRequest {
  type: 'domain' | 'fix' | 'techdebt' | 'review';
  name: string;
  description: string;
  priority?: number;
  dependencies?: ID[];
  estimatedComplexity?: 'low' | 'medium' | 'high';
  estimatedHours?: number;
  requirements?: string;
  tags?: string[];
}

/**
 * 人类响应请求
 */
export interface HumanResponseRequest {
  actionId: ID;
  responseType: 'choice' | 'input' | 'resource' | 'decision';
  selectedOption?: string;
  inputValue?: string;
  resourceValue?: string;
  notes?: string;
}

/**
 * 触发 Agent 请求
 */
export interface TriggerAgentRequest {
  agent: AgentType;
  taskId?: ID;
  domainId?: ID;
  params?: Record<string, unknown>;
}

/**
 * Agent 执行响应
 */
export interface AgentExecutionResponse {
  sessionId: ID;
  agent: AgentType;
  status: 'started' | 'completed' | 'failed';
  result?: Record<string, unknown>;
}

/**
 * 会话列表请求
 */
export interface SessionListRequest extends Pagination {
  agent?: AgentType;
  taskId?: ID;
  domainId?: ID;
  outcome?: 'success' | 'failure' | 'partial' | 'paused';
  startedAfter?: Timestamp;
  startedBefore?: Timestamp;
}

/**
 * 会话详情
 */
export interface SessionDetail extends Omit<AgentSession, 'phases'> {
  phases: Array<{
    name: string;
    status: string;
    duration: number;
    output?: Record<string, unknown>;
  }>;
  filesCreated: string[];
  filesModified: string[];
}

/**
 * WebSocket 消息
 */
export interface WebSocketMessage {
  type: 'subscribe' | 'unsubscribe' | 'ping' | 'task_update' | 'domain_update' | 'health_update' | 'agent_action' | 'human_action_needed';
  payload: Record<string, unknown>;
}

/**
 * WebSocket 响应
 */
export interface WebSocketResponse {
  type: 'connected' | 'subscribed' | 'unsubscribed' | 'pong' | 'notification' | 'taskUpdated' | 'domainUpdated' | 'healthUpdated' | 'sessionUpdated' | 'error';
  payload: Record<string, unknown>;
}

/**
 * WebSocket 订阅
 */
export interface WebSocketSubscription {
  channels: Array<'tasks' | 'domains' | 'health' | 'agents' | 'issues'>;
}

/**
 * 配置更新请求
 */
export interface ConfigUpdateRequest {
  section: 'gates' | 'commands' | 'paths' | 'tools';
  updates: Record<string, unknown>;
}

/**
 * Git 操作请求
 */
export interface GitOperationRequest {
  operation: 'status' | 'commit' | 'push' | 'pull' | 'branch' | 'checkout' | 'merge';
  params?: {
    message?: string;
    branch?: string;
    files?: string[];
    force?: boolean;
  };
}

/**
 * Git 状态响应
 */
export interface GitStatusResponse {
  branch: string;
  status: 'clean' | 'dirty' | 'conflict' | 'detached';
  ahead: number;
  behind: number;
  uncommittedFiles: Array<{
    path: string;
    status: 'modified' | 'added' | 'deleted' | 'untracked';
  }>;
  conflicts?: string[];
}

/**
 * 健康度扫描请求
 */
export interface HealthScanRequest {
  domainId?: ID;
  full?: boolean;
  includeSecurity?: boolean;
  includePerformance?: boolean;
}

/**
 * 问题列表请求
 */
export interface IssueListRequest extends Pagination {
  domainId?: ID;
  type?: string;
  severity?: 'critical' | 'high' | 'medium' | 'low';
  status?: 'open' | 'in_progress' | 'resolved' | 'wontfix';
}

/**
 * 统计报告
 */
export interface StatisticsReport {
  period: 'day' | 'week' | 'month';
  startDate: Timestamp;
  endDate: Timestamp;

  tasks: {
    created: number;
    completed: number;
    blocked: number;
    averageCompletionTime: number;
  };

  domains: {
    created: number;
    passed: number;
    failed: number;
    averageHealthScore: number;
  };

  agents: {
    sessions: number;
    successRate: number;
    averageDuration: number;
    byAgent: Record<AgentType, { count: number; successRate: number }>;
  };

  issues: {
    created: number;
    resolved: number;
    byType: Record<string, number>;
    bySeverity: Record<string, number>;
  };

  knowledge: {
    entriesCreated: number;
    usageCount: number;
    averageHelpfulness: number;
  };
}