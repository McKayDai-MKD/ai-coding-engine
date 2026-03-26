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
    // 计算各项分数
    // 覆盖率分数（目标80%，权重40%）
    const coverageScore = Math.min(100, (metrics.coverage / 80) * 100) * 0.4;

    // 复杂度分数（目标<15，权重20%）
    const complexityScore = Math.max(0, 100 - (metrics.complexity / 15) * 50) * 0.2;

    // 基础分（权重40%）
    const baseScore = 100 * 0.4;

    // Lint错误扣分（每个错误扣2分）
    const lintPenalty = metrics.lintErrors * 2;

    // 安全问题扣分（每个问题扣10分）
    const securityPenalty = metrics.securityIssues * 10;

    // 总分
    const score = Math.max(0, Math.min(100, Math.round(
      baseScore + coverageScore + complexityScore - lintPenalty - securityPenalty
    )));

    return {
      score,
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

  getGateFailures(
    report: HealthReport,
    gates: {
      minCoverage: number;
      maxComplexity: number;
      maxLintErrors: number;
      maxSecurityIssues: number;
    }
  ): Array<{ type: string; actual: number; expected: number; message: string }> {
    const failures: Array<{ type: string; actual: number; expected: number; message: string }> = [];

    if (report.coverage < gates.minCoverage) {
      failures.push({
        type: 'coverage',
        actual: report.coverage,
        expected: gates.minCoverage,
        message: `覆盖率 ${report.coverage}% 低于阈值 ${gates.minCoverage}%`,
      });
    }

    if (report.complexity > gates.maxComplexity) {
      failures.push({
        type: 'complexity',
        actual: report.complexity,
        expected: gates.maxComplexity,
        message: `复杂度 ${report.complexity} 超过阈值 ${gates.maxComplexity}`,
      });
    }

    if (report.lintErrors > gates.maxLintErrors) {
      failures.push({
        type: 'lint',
        actual: report.lintErrors,
        expected: gates.maxLintErrors,
        message: `Lint 错误 ${report.lintErrors} 超过阈值 ${gates.maxLintErrors}`,
      });
    }

    if (report.securityIssues > gates.maxSecurityIssues) {
      failures.push({
        type: 'security',
        actual: report.securityIssues,
        expected: gates.maxSecurityIssues,
        message: `安全问题 ${report.securityIssues} 超过阈值 ${gates.maxSecurityIssues}`,
      });
    }

    return failures;
  }

  getGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  }

  getSuggestions(report: HealthReport): string[] {
    const suggestions: string[] = [];

    if (report.coverage < 80) {
      suggestions.push(`覆盖率 ${report.coverage}% 低于目标 80%，建议增加测试用例`);
    }

    if (report.complexity > 15) {
      suggestions.push(`复杂度 ${report.complexity} 超过阈值 15，建议重构代码`);
    }

    if (report.lintErrors > 0) {
      suggestions.push(`存在 ${report.lintErrors} 个 Lint 错误，建议修复`);
    }

    if (report.securityIssues > 0) {
      suggestions.push(`存在 ${report.securityIssues} 个安全问题，建议立即处理`);
    }

    return suggestions;
  }

  async scan(projectPath: string): Promise<{
    report: HealthReport;
    grade: string;
    suggestions: string[];
  }> {
    // 模拟健康度扫描（实际项目中会调用真实工具）
    const report = await this.calculate({
      coverage: 85,
      complexity: 10,
      lintErrors: 0,
      securityIssues: 0,
    });

    return {
      report,
      grade: this.getGrade(report.score),
      suggestions: this.getSuggestions(report),
    };
  }
}

/**
 * 创建健康度服务实例
 */
export function createHealthService(): HealthService {
  return new HealthService();
}