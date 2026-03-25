import type { ID, Timestamp, Status, FileInfo, Attempt } from './common';

/**
 * 健康度快照
 */
export interface HealthSnapshot {
  score: number; // 0-100
  coverage: number; // percentage
  complexity: number; // max cyclomatic complexity
  lastScan: Timestamp | null;
  details?: HealthDimensionScores;
}

/**
 * 健康度维度分数
 */
export interface HealthDimensionScores {
  testHealth: number;
  security: number;
  codeQuality: number;
  architecture: number;
  performance: number;
}

/**
 * 会话阶段记录
 */
export interface SessionPhase {
  phase: string;
  startedAt: Timestamp;
  endedAt: Timestamp | null;
  outcome: 'success' | 'failure' | 'partial';
  retryCount?: number;
  details?: Record<string, unknown>;
}

/**
 * 修复历史记录
 */
export interface FixHistoryEntry {
  issueId: ID;
  attempt: number;
  approach: string;
  result: 'fixed' | 'failed';
  startedAt: Timestamp;
  endedAt: Timestamp;
  error?: string;
}

/**
 * 知识引用
 */
export interface KnowledgeReference {
  id: ID;
  relevance: string;
  helpfulness?: number; // 1-5
}

/**
 * 域定义（核心数据结构）
 */
export interface Domain {
  id: ID; // DOMAIN-001
  taskId: ID;
  name: string;
  description: string;

  // 状态
  status: Status;
  passes: boolean; // 是否通过验证

  // 文件信息
  files: FileInfo;

  // 健康度
  health: HealthSnapshot;

  // 会话历史
  sessions: SessionPhase[];

  // 修复历史
  fixHistory: FixHistoryEntry[];

  // 相关知识
  relatedKnowledge: KnowledgeReference[];

  // 阻塞信息
  blockers: string[];

  // 时间戳
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/**
 * 域状态统计
 */
export interface DomainStatistics {
  totalDomains: number;
  byStatus: Record<Status, number>;
  averageHealthScore: number;
  totalFiles: number;
  totalTests: number;
}

/**
 * 域列表
 */
export interface DomainList {
  version: string;
  domains: Domain[];
  statistics: DomainStatistics;
}

/**
 * 域创建参数
 */
export interface CreateDomainParams {
  taskId: ID;
  name: string;
  description: string;
  estimatedComplexity?: 'low' | 'medium' | 'high';
}

/**
 * 域更新参数
 */
export interface UpdateDomainParams {
  status?: Status;
  passes?: boolean;
  files?: Partial<FileInfo>;
  health?: Partial<HealthSnapshot>;
  blockers?: string[];
  addFixHistory?: FixHistoryEntry;
  addSession?: SessionPhase;
  addRelatedKnowledge?: KnowledgeReference;
}

/**
 * 域过滤器
 */
export interface DomainFilter {
  status?: Status | Status[];
  taskId?: ID;
  passes?: boolean;
  minHealthScore?: number;
  maxHealthScore?: number;
  search?: string;
}

/**
 * 域进度
 */
export interface DomainProgress {
  domainId: ID;
  domainName: string;
  status: Status;
  passes: boolean;
  healthScore: number;
  progress: number; // 0-100
  currentPhase: string | null;
  issues: number;
  lastUpdated: Timestamp;
}

/**
 * 域验证结果
 */
export interface DomainVerificationResult {
  domainId: ID;
  passed: boolean;
  score: number;
  issues: DomainIssue[];
  recommendations: string[];
}

/**
 * 域问题
 */
export interface DomainIssue {
  id: ID;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  location: {
    file: string;
    line?: number;
  };
  suggestion: string;
}

/**
 * 域依赖关系
 */
export interface DomainDependency {
  from: ID;
  to: ID;
  type: 'requires' | 'blocks' | 'relates_to';
  status: 'pending' | 'satisfied' | 'blocked';
}