import type { ID, Timestamp, Duration, Status } from './common';
import { AgentType } from './common';
export { AgentType };
import type { Decision, HumanActionNeeded } from './queue';
import type { Domain } from './domain';

/**
 * Agent 类型 (字符串联合类型)
 */
export type AgentTypeString = 'orchestrator' | 'builder' | 'verifier' | 'healer';

/**
 * Agent 配置
 */
export interface AgentConfig {
  maxRetries: number;
  timeout: Duration;
  enableKnowledgeBase: boolean;
  enableAutoCommit: boolean;
}

/**
 * Agent 上下文
 */
export interface AgentContext {
  // 项目配置
  projectConfig: ProjectConfig;

  // 当前状态
  queue: AgentQueueState;
  domains: Domain[];
  health: AgentHealthState;

  // 知识库
  knowledge: AgentKnowledgeState;

  // Git 状态
  git: AgentGitState;

  // 元数据
  sessionId: ID;
  startedAt: Timestamp;

  // 可选输入参数
  input?: Record<string, unknown>;
}

/**
 * Agent 队列状态
 */
export interface AgentQueueState {
  currentTask: {
    id: ID;
    type: string;
    name: string;
    status: Status;
    priority: number;
    requirements?: string;
  } | null;
  pendingTasks: Array<{
    id: ID;
    name: string;
    priority: number;
  }>;
  humanActionNeeded: HumanActionNeeded | null;
  lastDecision: Decision | null;
}

/**
 * Agent 健康状态
 */
export interface AgentHealthState {
  overallScore: number;
  status: string;
  trend: string;
  criticalIssues: number;
  highIssues: number;
}

/**
 * Agent 知识状态
 */
export interface AgentKnowledgeState {
  entries: Array<{
    id: ID;
    title: string;
    type: string;
    tags: string[];
  }>;
  searchIndex: Record<string, ID[]>;
}

/**
 * Agent Git 状态
 */
export interface AgentGitState {
  branch: string;
  status: 'clean' | 'dirty' | 'conflict';
  uncommittedFiles: string[];
  recentCommits: Array<{
    hash: string;
    message: string;
    date: Timestamp;
  }>;
}

/**
 * Agent 执行阶段
 */
export interface AgentPhase {
  name: string;
  startedAt: Timestamp;
  endedAt: Timestamp | null;
  status: 'running' | 'completed' | 'failed' | 'skipped';
  output?: Record<string, unknown>;
  error?: string;
}

/**
 * Agent 执行结果
 */
export interface AgentResult {
  success: boolean;
  action: string;
  target: ID | null;
  message: string;
  filesCreated: string[];
  filesModified: string[];
  metrics: Record<string, number | string>;
  nextAgent: string;
  humanActionNeeded?: HumanActionNeeded;
}

/**
 * Agent 会话记录
 */
export interface AgentSession {
  sessionId: ID;
  agentType: string;
  taskId: ID | null;
  domainId: ID | null;

  // 执行阶段
  phases: AgentPhase[];

  // 结果
  outcome: string;
  retryCount: number;
  actionTaken: string;
  reason: string;
  message: string;

  // 文件操作
  filesRead: string[];
  filesWritten: string[];

  // 时间
  startedAt: Timestamp;
  endedAt: Timestamp | null;
  durationSeconds: number | null;

  // 元数据
  metadata?: Record<string, unknown>;
}

/**
 * 项目配置
 */
export interface ProjectConfig {
  language: string;
  framework?: string;
  runtime?: string;

  paths: {
    source: string;
    tests: {
      unit: string;
      integration: string;
      e2e: string;
    };
    docs: string;
  };

  tools: {
    packageManager: string;
    testRunner: string;
    e2eRunner?: string;
    linter?: string;
    formatter?: string;
    typeChecker?: string;
  };

  gates: {
    coverage: number;
    complexity: number;
    typeErrors: number;
    lintErrors: number;
  };

  commands: {
    install: string;
    build?: string;
    test: string;
    testE2e?: string;
    lint?: string;
    typecheck?: string;
    coverage: string;
  };

  testFilePattern: {
    suffix: string;
    pattern: string;
  };
}

/**
 * Agent 决策规则
 */
export interface AgentDecisionRule {
  id: string;
  condition: string;
  action: string;
  priority: number;
  message?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Agent 工作流阶段
 */
export interface AgentWorkflowPhase {
  name: string;
  description?: string;
  steps: AgentWorkflowStep[];
  onFailure?: 'abort' | 'retry' | 'continue';
  maxRetries?: number;
}

/**
 * Agent 工作流步骤
 */
export interface AgentWorkflowStep {
  action: 'read' | 'write' | 'run' | 'check' | 'update' | 'conditional' | 'loop';
  params: Record<string, unknown>;
  onError?: 'skip' | 'abort' | 'retry';
}

/**
 * Orchestrator 输出
 */
export interface OrchestratorOutput {
  action: 'Builder' | 'Verifier' | 'Healer' | 'PAUSE';
  reason: string;
  target: ID | null;
  message: string;
  updates: {
    queue?: Record<string, unknown>;
    domains?: Record<string, unknown>;
  };
}

/**
 * Builder 输出
 */
export interface BuilderOutput {
  status: 'success' | 'blocked' | 'paused';
  domainId: ID;
  filesCreated: string[];
  filesModified: string[];
  coverage: number;
  complexity: number;
  retryCount: number;
  next: 'Verifier' | 'PAUSE';
  message: string;
  humanActionNeeded?: HumanActionNeeded;
}

/**
 * Verifier 输出
 */
export interface VerifierOutput {
  status: 'passed' | 'needs_fix' | 'blocked';
  domainId: ID;
  health: {
    score: number;
    coverage: number;
    complexity: number;
    vulnerabilities: number;
    typeErrors: number;
    lintErrors: number;
  };
  issues: {
    critical: Array<{ id: ID; title: string }>;
    high: Array<{ id: ID; title: string }>;
    medium: Array<{ id: ID; title: string }>;
    low: Array<{ id: ID; title: string }>;
  };
  next: 'Healer' | 'Orchestrator';
  message: string;
}

/**
 * Healer 输出
 */
export interface HealerOutput {
  status: 'fixed' | 'failed' | 'paused';
  domainId: ID | 'project';
  fixes: Array<{
    issue: ID;
    type: string;
    status: 'fixed' | 'failed';
    attempts: number;
    approach: string;
  }>;
  remainingIssues: Array<{
    issue: ID;
    severity: string;
    reason: string;
  }>;
  next: 'Verifier' | 'PAUSE';
  message: string;
  humanActionNeeded?: HumanActionNeeded;
}