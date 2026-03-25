import type { ID, Timestamp, TaskType, Status, ComplexityLevel, Severity } from './common';

/**
 * 任务依赖
 */
export interface TaskDependency {
  taskId: ID;
  type: 'requires' | 'blocks' | 'relates_to';
}

/**
 * 任务定义
 */
export interface Task {
  id: ID;
  type: TaskType;
  name: string;
  description: string;
  priority: number;
  status: Status;
  dependencies: ID[];
  estimatedComplexity: ComplexityLevel;
  estimatedHours?: number;
  createdAt: Timestamp;
  startedAt?: Timestamp;
  completedAt?: Timestamp;
  updatedAt: Timestamp;
  tags?: string[];
  requirements?: string;
}

/**
 * 当前任务（带运行时状态）
 */
export interface CurrentTask extends Task {
  startedAt: Timestamp;
  retryCount: number;
  currentPhase?: string;
  progress?: number;
}

/**
 * 待办任务
 */
export interface PendingTask {
  id: ID;
  type: TaskType;
  name: string;
  priority: number;
  dependencies: ID[];
  estimatedComplexity: ComplexityLevel;
}

/**
 * 决策记录
 */
export interface Decision {
  action: 'Builder' | 'Verifier' | 'Healer' | 'PAUSE';
  reason: string;
  target?: ID;
  timestamp: Timestamp;
  details?: Record<string, unknown>;
}

/**
 * 人类交互请求
 */
export interface HumanActionNeeded {
  required: boolean;
  type: 'choice' | 'input' | 'resource' | 'decision' | 'clarification' | 'fix_failed';
  title: string;
  description?: string;
  options?: HumanActionOption[];
  defaultOption?: string;
  timeout?: number;
  createdAt: Timestamp;
  relatedDomain?: ID;
  relatedIssue?: ID;
}

/**
 * 人类交互选项
 */
export interface HumanActionOption {
  id: string;
  label: string;
  description?: string;
  pros?: string[];
  cons?: string[];
  preview?: string;
}

/**
 * 人类响应
 */
export interface HumanResponse {
  actionId: ID;
  respondedAt: Timestamp;
  type: 'choice' | 'input' | 'resource' | 'decision';
  selectedOption?: string;
  inputValue?: string;
  resourceValue?: string;
  notes?: string;
}

/**
 * 队列统计
 */
export interface QueueStatistics {
  totalTasks: number;
  completed: number;
  inProgress: number;
  pending: number;
  blocked: number;
  failed: number;
}

/**
 * 任务队列（核心数据结构）
 */
export interface Queue {
  version: string;

  // 当前正在执行的任务
  currentTask: CurrentTask | null;

  // 待处理的任务
  pendingTasks: PendingTask[];

  // 已完成的任务
  completedTasks: ID[];

  // 需要人类介入
  humanActionNeeded: HumanActionNeeded | null;

  // 最后一次决策
  lastDecision: Decision | null;

  // 统计信息
  statistics: QueueStatistics;

  // 元数据
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/**
 * 队列更新
 */
export interface QueueUpdate {
  currentTask?: Partial<CurrentTask>;
  pendingTasks?: PendingTask[];
  completedTasks?: ID[];
  humanActionNeeded?: HumanActionNeeded | null;
  lastDecision?: Decision;
}

/**
 * 任务创建参数
 */
export interface CreateTaskParams {
  type: TaskType;
  name: string;
  description: string;
  priority?: number;
  dependencies?: ID[];
  estimatedComplexity?: ComplexityLevel;
  estimatedHours?: number;
  requirements?: string;
  tags?: string[];
}

/**
 * 任务过滤器
 */
export interface TaskFilter {
  type?: TaskType;
  status?: Status | Status[];
  priority?: number | { min?: number; max?: number };
  createdAfter?: Timestamp;
  createdBefore?: Timestamp;
  tags?: string[];
  search?: string;
}