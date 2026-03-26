/**
 * 基础类型定义
 */
export type ID = string;
export type Timestamp = string; // ISO 8601
export type Duration = number; // milliseconds

/**
 * 通用状态枚举
 */
export enum Status {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  DEV_COMPLETE = 'dev_complete',
  VERIFYING = 'verifying',
  HEALING = 'healing',
  DONE = 'done',
  BLOCKED = 'blocked',
  CANCELLED = 'cancelled',
}

/**
 * 严重程度枚举
 */
export enum Severity {
  CRITICAL = 'critical',
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

/**
 * 任务类型枚举
 */
export enum TaskType {
  DOMAIN = 'domain',
  FIX = 'fix',
  TECHDEBT = 'techdebt',
  REVIEW = 'review',
}

/**
 * Agent 类型枚举
 */
export enum AgentType {
  ORCHESTRATOR = 'orchestrator',
  BUILDER = 'builder',
  VERIFIER = 'verifier',
  HEALER = 'healer',
}

/**
 * 知识类型枚举
 */
export enum KnowledgeType {
  TECHNICAL = 'technical',
  BUSINESS = 'business',
  DECISION = 'decision',
  PATTERN = 'pattern',
}

/**
 * 人类交互类型枚举
 */
export enum HumanActionType {
  CHOICE = 'choice',
  INPUT = 'input',
  RESOURCE = 'resource',
  DECISION = 'decision',
  CLARIFICATION = 'clarification',
  FIX_FAILED = 'fix_failed',
}

/**
 * 复杂度等级
 */
export enum ComplexityLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

/**
 * 趋势枚举
 */
export enum Trend {
  IMPROVING = 'improving',
  STABLE = 'stable',
  DECLINING = 'declining',
  DECLINING_FAST = 'declining_fast',
}

/**
 * 健康度状态
 */
export enum HealthStatus {
  EXCELLENT = 'excellent',
  GOOD = 'good',
  WARNING = 'warning',
  POOR = 'poor',
  CRITICAL = 'critical',
}

/**
 * 会话结果
 */
export enum SessionOutcome {
  SUCCESS = 'success',
  FAILURE = 'failure',
  PARTIAL = 'partial',
  PAUSED = 'paused',
}

/**
 * 修复结果
 */
export enum FixResult {
  FIXED = 'fixed',
  FAILED = 'failed',
  PARTIAL = 'partial',
}

/**
 * 问题状态
 */
export enum IssueStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
  WONTFIX = 'wontfix',
}

/**
 * 问题类型
 */
export enum IssueType {
  E2E_FAILURE = 'e2e_failure',
  SECURITY = 'security',
  COVERAGE = 'coverage',
  COMPLEXITY = 'complexity',
  TYPE_ERROR = 'type_error',
  LINT = 'lint',
  ARCHITECTURE = 'architecture',
}

/**
 * 知识状态
 */
export enum KnowledgeStatus {
  DRAFT = 'draft',
  VERIFIED = 'verified',
  ACTIVE = 'active',
  DEPRECATED = 'deprecated',
  ARCHIVED = 'archived',
}

/**
 * 时间范围
 */
export interface TimeRange {
  start: Timestamp;
  end: Timestamp;
}

/**
 * 分页参数
 */
export interface Pagination {
  page: number;
  pageSize: number;
}

/**
 * 分页结果
 */
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * 位置信息
 */
export interface Location {
  file: string;
  line?: number;
  function?: string;
}

/**
 * 文件信息
 */
export interface FileInfo {
  source: string[];
  tests: string[];
  docs: string[];
}

/**
 * 尝试记录
 */
export interface Attempt {
  attemptId: number;
  type: 'implementation_retry' | 'fix_retry' | 'verify_retry';
  approach: string;
  result: FixResult;
  error?: string;
  duration: Duration;
  timestamp: Timestamp;
}