import type { ID, Timestamp, Severity, KnowledgeType, AgentType, KnowledgeStatus } from './common';

/**
 * 知识条目定义
 */
export interface KnowledgeEntry {
  id: ID; // TEC-001, BUS-001, ADR-001, PAT-001
  type: KnowledgeType;
  title: string;
  summary: string;
  content: string; // Markdown content

  // 分类
  tags: string[];
  severity?: Severity;

  // 问题与解决方案
  problem: string;
  solution: string;
  failedAttempts?: FailedAttempt[];
  codeExample?: string;
  lessonsLearned?: string[];

  // 关联
  relatedDomains: ID[];
  relatedIssues?: ID[];

  // 来源
  sourceAgent: AgentType;
  triggerReason: string;
  retryCount?: number;
  sessionId?: ID;

  // 使用统计
  usageCount: number;
  helpfulnessScore: number; // 0-5

  // 状态
  status: KnowledgeStatus;

  // 时间
  createdAt: Timestamp;
  updatedAt: Timestamp;
  lastUsedAt?: Timestamp;
}

/**
 * 失败尝试记录
 */
export interface FailedAttempt {
  approach: string;
  reason: string;
  timestamp: Timestamp;
}

/**
 * 知识索引
 */
export interface KnowledgeIndex {
  version: string;
  lastUpdated: Timestamp;

  // 统计
  statistics: {
    totalEntries: number;
    byType: Record<KnowledgeType, number>;
    byAgent: Record<AgentType, number>;
    averageHelpfulness: number;
  };

  // 最近条目
  recentEntries: Array<{
    id: ID;
    title: string;
    type: KnowledgeType;
    createdAt: Timestamp;
    relatedDomains: ID[];
    tags: string[];
  }>;

  // 搜索索引
  searchIndex: Record<string, ID[]>;
}

/**
 * 知识反馈
 */
export interface KnowledgeFeedback {
  id: ID;
  knowledgeId: ID;
  sessionId?: ID;
  helpful: boolean;
  rating?: number; // 1-5
  comment?: string;
  createdAt: Timestamp;
}

/**
 * 知识触发器
 */
export interface KnowledgeTrigger {
  id: string;
  name: string;
  condition: string;
  check: {
    file: string;
    path?: string;
    method?: 'aggregate' | 'compare' | 'filter' | 'file_created' | 'simple';
    operator?: '==' | '!=' | '>' | '>=' | '<' | '<=' | 'contains' | 'exists';
    value?: unknown;
    query?: string;
  };
  action: 'create_knowledge_entry' | 'alert';
  knowledgeType: KnowledgeType;
  priority: 'critical' | 'high' | 'medium' | 'low';
  message: string;
}

/**
 * 触发结果
 */
export interface TriggerResult {
  matched: boolean;
  trigger: KnowledgeTrigger;
  actualValue?: unknown;
  expectedValue?: unknown;
  details?: Record<string, unknown>;
}

/**
 * 知识创建参数
 */
export interface CreateKnowledgeParams {
  type: KnowledgeType;
  title: string;
  problem: string;
  solution: string;
  tags: string[];
  severity?: Severity;
  failedAttempts?: FailedAttempt[];
  codeExample?: string;
  lessonsLearned?: string[];
  relatedDomains?: ID[];
  sourceAgent: AgentType;
  triggerReason: string;
  retryCount?: number;
  sessionId?: ID;
}

/**
 * 知识搜索参数
 */
export interface KnowledgeSearchParams {
  query?: string;
  type?: KnowledgeType | KnowledgeType[];
  tags?: string[];
  severity?: Severity | Severity[];
  sourceAgent?: AgentType;
  relatedDomain?: ID;
  minHelpfulness?: number;
  status?: KnowledgeStatus | KnowledgeStatus[];
  createdAfter?: Timestamp;
  createdBefore?: Timestamp;
  limit?: number;
  offset?: number;
}

/**
 * 知识搜索结果
 */
export interface KnowledgeSearchResult {
  entries: Array<{
    id: ID;
    title: string;
    type: KnowledgeType;
    summary: string;
    tags: string[];
    helpfulnessScore: number;
    relevanceScore: number;
  }>;
  total: number;
  query: string;
  filters: Record<string, unknown>;
}

/**
 * 知识统计
 */
export interface KnowledgeStatistics {
  totalEntries: number;
  entriesByType: Record<KnowledgeType, number>;
  entriesByAgent: Record<AgentType, number>;
  entriesBySeverity: Record<Severity, number>;
  averageUsageCount: number;
  averageHelpfulness: number;
  topTags: Array<{ tag: string; count: number }>;
  recentGrowth: {
    weekly: number;
    monthly: number;
  };
  staleEntries: number;
  duplicateRate: number;
}

/**
 * 知识健康度
 */
export interface KnowledgeHealth {
  healthScore: number;
  metrics: KnowledgeStatistics;
  recommendations: string[];
}

/**
 * 知识学习指标
 */
export interface KnowledgeLearningMetrics {
  knowledgeReuseCount: number;
  avoidedMistakes: number;
  timeSavedMinutes: number;
  topUsedKnowledge: Array<{
    id: ID;
    title: string;
    usageCount: number;
  }>;
}