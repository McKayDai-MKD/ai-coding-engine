/**
 * 健康度服务
 *
 * 支持代码质量检查、测试覆盖率、安全扫描
 */

/**
 * 健康度报告
 */
interface HealthReport {
  score: number;
  coverage: number;
  complexity: number;
  lintErrors: number;
  securityIssues: number;
}

/**
 * 健康度服务
 */
class HealthService {
  async calculate(metrics: {
    coverage: number;
    complexity: number;
    lintErrors: number;
    securityIssues: number;
  }): Promise<HealthReport> {
    // 计算分数：覆盖率权重40%，复杂度权重20%，lint错误权重20%，安全问题权重20%
    let score = 100;

    // 覆盖率影响（目标80%）
    const coverageScore = Math.min(100, (metrics.coverage / 80) * 100);
    score = score * 0.4 + coverageScore * 0.4;

    // 复杂度影响（目标<15）
    const complexityScore = Math.max(0, 100 - (metrics.complexity / 15) * 50);
    score = score * 0.2 + complexityScore * 0.2;

    // Lint错误影响（每个错误扣2分）
    score -= metrics.lintErrors * 2;

    // 安全问题影响（每个问题扣10分）
    score -= metrics.securityIssues * 10;

    // 确保分数在0-100之间
    score = Math.max(0, Math.min(100, score));

    return {
      score: Math.round(score),
      coverage: metrics.coverage,
      complexity: metrics.complexity,
      lintErrors: metrics.lintErrors,
      securityIssues: metrics.securityIssues,
    };
  }

  checkGates(
    report: HealthReport,
    gates: {
      minCoverage: number;
      maxComplexity: number;
      maxLintErrors: number;
      maxSecurityIssues: number;
    }
  ): boolean {
    return (
      report.coverage >= gates.minCoverage &&
      report.complexity <= gates.maxComplexity &&
      report.lintErrors <= gates.maxLintErrors &&
      report.securityIssues <= gates.maxSecurityIssues
    );
  }
}

/**
 * 创建健康度服务实例
 */
export function createHealthService(): HealthService {
  return new HealthService();
}