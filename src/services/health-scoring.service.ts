/**
 * Health Scoring Service
 *
 * 实现健康度评分系统
 *
 * 设计文档 (design/architecture/Detailed-Design.md:581-684):
 * - 5 维度加权计算
 * - 状态判定
 * - 趋势检测
 */

import { createLogger } from '../utils/logger';

const logger = createLogger('health-scoring');

/**
 * 健康度状态
 */
export type HealthStatus = 'excellent' | 'good' | 'warning' | 'poor' | 'critical';

/**
 * 健康度趋势
 */
export type TrendType = 'declining_fast' | 'declining' | 'stable' | 'improving' | 'insufficient_data';

/**
 * 维度类型
 */
export type DimensionType = 'testHealth' | 'security' | 'codeQuality' | 'architecture' | 'performance';

/**
 * 维度评分结果
 */
export interface HealthDimension {
  score: number;
  status: HealthStatus;
  metrics: Record<string, { value: number; target: number; status: 'pass' | 'warning' | 'fail' }>;
  hasCritical?: boolean;
  hasHigh?: boolean;
}

/**
 * 健康度分数
 */
export interface HealthScore {
  score: number;
  status: HealthStatus;
  dimensions: Record<DimensionType, HealthDimension>;
  issues: HealthIssue[];
  timestamp: string;
}

/**
 * 健康度问题
 */
export interface HealthIssue {
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  location?: { file: string; line?: number };
}

/**
 * 趋势检测结果
 */
export interface HealthTrend {
  trend: TrendType;
  slope: number;
  severity: 'critical' | 'warning' | 'info';
  message: string;
}

/**
 * 维度权重配置
 */
const DIMENSION_WEIGHTS: Record<DimensionType, number> = {
  testHealth: 0.30,
  security: 0.25,
  codeQuality: 0.20,
  architecture: 0.15,
  performance: 0.10,
};

/**
 * 维度指标配置
 */
const METRIC_CONFIG: Record<string, Record<string, { weight: number; target: number; critical?: boolean; higherIsBetter?: boolean }>> = {
  testHealth: {
    unitCoverage: { weight: 0.4, target: 80, higherIsBetter: true },
    integrationCoverage: { weight: 0.2, target: 60, higherIsBetter: true },
    e2ePassRate: { weight: 0.4, target: 100, higherIsBetter: true },
  },
  security: {
    criticalVulnerabilities: { weight: 0.5, target: 0, critical: true },
    highVulnerabilities: { weight: 0.3, target: 0 },
    mediumVulnerabilities: { weight: 0.2, target: 3 },
    secretLeaks: { weight: 0.0, target: 0, critical: true },
  },
  codeQuality: {
    maxComplexity: { weight: 0.3, target: 15 },
    avgComplexity: { weight: 0.2, target: 10 },
    codeDuplication: { weight: 0.2, target: 3 },
    codeSmells: { weight: 0.3, target: 5 },
  },
  architecture: {
    circularDependencies: { weight: 0.4, target: 0 },
    couplingScore: { weight: 0.4, target: 30 },
    unusedCode: { weight: 0.2, target: 5 },
  },
  performance: {
    bundleSize: { weight: 0.3, target: 200 },
    firstContentfulPaint: { weight: 0.4, target: 2 },
    apiResponseP95: { weight: 0.3, target: 500 },
  },
};

/**
 * Health Scoring Service 实现
 */
export class HealthScoringService {
  /**
   * 计算单个维度分数
   */
  async calculateDimension(
    dimension: DimensionType,
    metrics: Record<string, number>
  ): Promise<HealthDimension & { success: boolean }> {
    const config = METRIC_CONFIG[dimension];
    if (!config) {
      return {
        score: 0,
        status: 'critical',
        metrics: {},
        success: false,
      };
    }

    let weightedScoreSum = 0;
    let weightSum = 0;
    let hasCritical = false;
    let hasHigh = false;
    const metricResults: HealthDimension['metrics'] = {};

    for (const [metricName, metricConfig] of Object.entries(config)) {
      const value = metrics[metricName] ?? 0;
      const { weight, target, critical } = metricConfig;

      // 计算指标分数
      let metricScore = 100;
      let metricStatus: 'pass' | 'warning' | 'fail' = 'pass';

      // 特殊处理：secret leaks
      if (metricName === 'secretLeaks' && value > 0) {
        hasCritical = true;
        metricScore = 0;
        metricStatus = 'fail';
      }
      // 特殊处理：critical vulnerabilities
      else if (metricName === 'criticalVulnerabilities' && value > 0) {
        hasCritical = true;
        metricScore = 0;
        metricStatus = 'fail';
      }
      // 特殊处理：high vulnerabilities
      else if (metricName === 'highVulnerabilities' && value > 0) {
        hasHigh = true;
        metricScore = 0;
        metricStatus = 'fail';
      }
      // 正常指标计算
      else {
        const higherIsBetter = metricConfig.higherIsBetter ?? false;

        if (higherIsBetter) {
          // 对于覆盖率等，值越高越好
          if (value >= target) {
            metricScore = 100;
            metricStatus = 'pass';
          } else {
            const deviation = (target - value) / target;
            metricScore = Math.max(0, 100 - deviation * 100);
            metricStatus = metricScore >= 80 ? 'pass' : metricScore >= 60 ? 'warning' : 'fail';
          }
        } else {
          // 对于复杂度等，值越低越好
          if (value <= target) {
            metricScore = 100;
            metricStatus = 'pass';
          } else {
            const deviation = (value - target) / target;
            metricScore = Math.max(0, 100 - deviation * 100);
            metricStatus = metricScore >= 80 ? 'pass' : metricScore >= 60 ? 'warning' : 'fail';
          }
        }
      }

      // 特殊处理：high vulnerabilities
      if (metricName === 'highVulnerabilities' && value > 0) {
        hasHigh = true;
      }

      metricResults[metricName] = {
        value,
        target,
        status: metricStatus,
      };

      weightedScoreSum += metricScore * weight;
      weightSum += weight;
    }

    // 如果有 critical 问题，分数为 0
    const score = hasCritical ? 0 : Math.round(weightedScoreSum / (weightSum || 1));

    return {
      score,
      status: this.determineStatus(score),
      metrics: metricResults,
      hasCritical,
      hasHigh,
      success: true,
    };
  }

  /**
   * 计算总分
   */
  async calculateOverallScore(
    dimensions: Record<DimensionType, { score: number; hasCritical?: boolean; hasHigh?: boolean }>
  ): Promise<{ score: number; status: HealthStatus }> {
    let totalScore = 0;
    let hasAnyCritical = false;
    let highPenalty = 0;

    for (const [dimension, data] of Object.entries(dimensions)) {
      const weight = DIMENSION_WEIGHTS[dimension as DimensionType] || 0;
      totalScore += data.score * weight;

      if (data.hasCritical) {
        hasAnyCritical = true;
      }
      if (data.hasHigh) {
        highPenalty += 30 * weight;
      }
    }

    let finalScore = Math.round(totalScore - highPenalty);
    if (hasAnyCritical) {
      finalScore = Math.min(finalScore, 59);
    }

    finalScore = Math.max(0, Math.min(100, finalScore));

    return {
      score: finalScore,
      status: this.determineStatus(finalScore),
    };
  }

  /**
   * 判定状态
   */
  determineStatus(score: number): HealthStatus {
    if (score >= 90) return 'excellent';
    if (score >= 80) return 'good';
    if (score >= 70) return 'warning';
    if (score >= 60) return 'poor';
    return 'critical';
  }

  /**
   * 检测趋势
   */
  detectTrend(history: Array<{ date: string; score: number }>): HealthTrend {
    if (history.length < 3) {
      return {
        trend: 'insufficient_data',
        slope: 0,
        severity: 'info',
        message: `需要至少 3 天数据，当前 ${history.length} 天`,
      };
    }

    // 使用线性回归计算斜率
    const n = history.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const y = history.map(h => h.score);

    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((acc, xi, i) => acc + xi * y[i], 0);
    const sumX2 = x.reduce((acc, xi) => acc + xi * xi, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

    if (slope < -2) {
      return {
        trend: 'declining_fast',
        slope,
        severity: 'critical',
        message: '健康度快速下降，需要立即关注',
      };
    }
    if (slope < -0.5) {
      return {
        trend: 'declining',
        slope,
        severity: 'warning',
        message: '健康度呈下降趋势',
      };
    }
    if (slope > 0.5) {
      return {
        trend: 'improving',
        slope,
        severity: 'info',
        message: '健康度正在改善',
      };
    }
    return {
      trend: 'stable',
      slope,
      severity: 'info',
      message: '健康度保持稳定',
    };
  }

  /**
   * 生成完整健康度报告
   */
  async generateReport(
    metrics: Record<DimensionType, Record<string, number>>
  ): Promise<HealthScore> {
    const dimensions: Record<DimensionType, HealthDimension> = {} as any;
    const issues: HealthIssue[] = [];

    // 计算各维度分数
    for (const dimension of Object.keys(metrics) as DimensionType[]) {
      const result = await this.calculateDimension(dimension, metrics[dimension]);
      dimensions[dimension] = {
        score: result.score,
        status: result.status,
        metrics: result.metrics,
        hasCritical: result.hasCritical,
        hasHigh: result.hasHigh,
      };

      // 收集问题
      for (const [metricName, metricData] of Object.entries(result.metrics)) {
        if (metricData.status === 'fail') {
          issues.push({
            type: dimension,
            severity: result.hasCritical ? 'critical' : result.hasHigh ? 'high' : 'medium',
            title: `${dimension} - ${metricName} 不达标`,
            description: `当前值 ${metricData.value}，目标值 ${metricData.target}`,
          });
        }
      }
    }

    // 计算总分
    const overall = await this.calculateOverallScore(dimensions);

    return {
      score: overall.score,
      status: overall.status,
      dimensions,
      issues,
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * 创建 HealthScoringService 实例
 */
export function createHealthScoringService(): HealthScoringService {
  return new HealthScoringService();
}