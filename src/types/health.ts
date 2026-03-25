import type { ID, Timestamp, Severity, Trend, HealthStatus, IssueType } from './common';

/**
 * 指标值
 */
export interface MetricValue {
  value: number;
  target: number;
  status: 'pass' | 'warning' | 'fail';
  gap?: number;
}

/**
 * 测试健康度指标
 */
export interface TestHealthMetrics {
  unitCoverage: MetricValue;
  integrationCoverage: MetricValue;
  e2ePassRate: MetricValue;
  testStability: MetricValue; // flaky test rate
}

/**
 * 安全指标
 */
export interface SecurityMetrics {
  criticalVulnerabilities: MetricValue;
  highVulnerabilities: MetricValue;
  mediumVulnerabilities: MetricValue;
  secretLeaks: MetricValue;
  dependencyAge: MetricValue; // outdated dependencies percentage
}

/**
 * 代码质量指标
 */
export interface CodeQualityMetrics {
  maxComplexity: MetricValue;
  avgComplexity: MetricValue;
  codeDuplication: MetricValue;
  codeSmells: MetricValue;
  unusedCode: MetricValue;
}

/**
 * 架构指标
 */
export interface ArchitectureMetrics {
  circularDependencies: MetricValue;
  couplingScore: MetricValue;
  architectureViolations: MetricValue;
  moduleCohesion: MetricValue;
}

/**
 * 性能指标
 */
export interface PerformanceMetrics {
  bundleSize: MetricValue;
  firstContentfulPaint: MetricValue;
  apiResponseP95: MetricValue;
  memoryUsage: MetricValue;
}

/**
 * 健康度维度
 */
export interface HealthDimensions {
  testHealth: {
    score: number;
    status: 'pass' | 'warning' | 'fail';
    metrics: TestHealthMetrics;
  };
  security: {
    score: number;
    status: 'pass' | 'warning' | 'fail';
    metrics: SecurityMetrics;
  };
  codeQuality: {
    score: number;
    status: 'pass' | 'warning' | 'fail';
    metrics: CodeQualityMetrics;
  };
  architecture: {
    score: number;
    status: 'pass' | 'warning' | 'fail';
    metrics: ArchitectureMetrics;
  };
  performance: {
    score: number;
    status: 'pass' | 'warning' | 'fail';
    metrics: PerformanceMetrics;
  };
}

/**
 * 问题定义
 */
export interface Issue {
  id: ID; // ISSUE-xxx
  domainId?: ID;
  type: IssueType;
  severity: Severity;
  title: string;
  description: string;
  location: {
    file: string;
    line?: number;
    function?: string;
  };
  suggestion: string;
  status: 'open' | 'in_progress' | 'resolved' | 'wontfix';
  createdAt: Timestamp;
  resolvedAt?: Timestamp;
  metadata?: Record<string, unknown>;
}

/**
 * 健康度历史记录
 */
export interface HealthHistoryEntry {
  date: string; // YYYY-MM-DD
  score: number;
  domainId?: ID;
}

/**
 * 健康度预警
 */
export interface HealthAlert {
  id: ID;
  type: 'score_drop' | 'trend_declining' | 'critical_issue' | 'threshold_breach';
  severity: Severity;
  message: string;
  domainId?: ID;
  issueId?: ID;
  createdAt: Timestamp;
  acknowledged: boolean;
  acknowledgedAt?: Timestamp;
}

/**
 * 健康度报告（核心数据结构）
 */
export interface HealthReport {
  version: string;

  // 整体分数
  overallScore: number; // 0-100
  status: HealthStatus;

  // 各维度详情
  dimensions: HealthDimensions;

  // 问题列表
  issues: Issue[];

  // 历史趋势
  history: HealthHistoryEntry[];

  // 趋势方向
  trend: Trend;

  // 预警
  alerts: HealthAlert[];

  // 元数据
  lastUpdated: Timestamp;
  lastFullScan: Timestamp;
}

/**
 * 健康度权重配置
 */
export interface HealthWeights {
  testHealth: number;
  security: number;
  codeQuality: number;
  architecture: number;
  performance: number;
}

/**
 * 门禁配置
 */
export interface GateConfig {
  coverage: number;
  complexity: number;
  typeErrors: number;
  lintErrors: number;
  securityVulnerabilities: number;
}

/**
 * 门禁检查结果
 */
export interface GateCheckResult {
  gate: string;
  status: 'passed' | 'failed' | 'warning';
  actual: number | string;
  target: number | string;
  message: string;
  duration?: number;
}

/**
 * 门禁报告
 */
export interface GateReport {
  checkId: string;
  timestamp: Timestamp;
  trigger: 'pre-commit' | 'pre-push' | 'ci' | 'manual';
  results: GateCheckResult[];
  overall: 'passed' | 'failed';
  blockingGates: string[];
  duration: number;
}

/**
 * 健康度扫描参数
 */
export interface HealthScanParams {
  domainId?: ID;
  full: boolean;
  includeSecurity: boolean;
  includePerformance: boolean;
}

/**
 * 趋势分析结果
 */
export interface TrendAnalysis {
  trend: Trend;
  slope: number;
  confidence: number;
  prediction: {
    nextWeek: number;
    nextMonth: number;
  };
  alerts: string[];
}