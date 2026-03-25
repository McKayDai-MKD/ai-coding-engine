import { BaseAgent } from './base-agent';
import type {
  AgentContext,
  AgentResult,
  VerifierOutput,
} from '../types';

/**
 * Verifier Agent - 验证者
 *
 * 职责：
 * - 运行 E2E 测试
 * - 健康度扫描
 * - 生成验证报告
 * - 判断是否可交付
 */
export class VerifierAgent extends BaseAgent {
  constructor() {
    super('verifier', {
      maxRetries: 2,
      timeout: 600000, // 10 minutes for E2E
    });
  }

  /**
   * 执行验证流程
   */
  async execute(context: AgentContext): Promise<AgentResult> {
    this.log('info', 'Starting verifier verification cycle');

    // 检查当前任务
    if (!context.queue.currentTask) {
      return this.createFailureResult('PAUSE', 'No current task to verify');
    }

    const task = context.queue.currentTask;
    const domain = context.domains.find(d => d.taskId === task.id);

    if (!domain) {
      return this.createFailureResult('PAUSE', 'No domain found for task', {
        target: task.id,
      });
    }

    this.log('info', 'Verifying domain', { domainId: domain.id, domainName: domain.name });

    // Phase 1: 准备
    await this.prepare(context, domain);

    // Phase 2: E2E 测试
    const e2eResult = await this.runE2ETests(context, domain);

    // Phase 3: 健康度扫描
    const healthResult = await this.healthScan(context, domain);

    // Phase 4: 生成报告
    const report = this.generateReport(domain, e2eResult, healthResult);

    // Phase 5: 分类问题
    const issues = this.classifyIssues(report);

    // Phase 6: 决定下一步
    const nextAgent = issues.critical.length > 0 || issues.high.length > 0
      ? 'healer'
      : 'orchestrator';

    const output: VerifierOutput = {
      status: issues.critical.length > 0 || issues.high.length > 0 ? 'needs_fix' : 'passed',
      domainId: domain.id,
      health: {
        score: report.overallScore,
        coverage: report.coverage,
        complexity: report.complexity,
        vulnerabilities: report.vulnerabilities,
        typeErrors: report.typeErrors,
        lintErrors: report.lintErrors,
      },
      issues,
      next: nextAgent === 'healer' ? 'Healer' : 'Orchestrator',
      message: this.formatOutputMessage(report, issues),
    };

    return this.createSuccessResult(
      'Verifier',
      output.message,
      {
        target: output.domainId,
        nextAgent: nextAgent as any,
        metrics: {
          healthScore: output.health.score,
          coverage: output.health.coverage,
          criticalIssues: output.issues.critical.length,
          highIssues: output.issues.high.length,
        },
      }
    );
  }

  /**
   * 准备验证环境
   */
  private async prepare(_context: AgentContext, domain: { id: string; files: unknown }): Promise<void> {
    this.log('info', 'Preparing verification environment', { domainId: domain.id });

    // TODO: 检查文件存在性
    // TODO: 检查测试环境
  }

  /**
   * 运行 E2E 测试
   */
  private async runE2ETests(
    _context: AgentContext,
    domain: { id: string; name: string }
  ): Promise<E2EResult> {
    this.log('info', 'Running E2E tests', { domainId: domain.id });

    // TODO: 实际的 E2E 测试执行
    // 1. 启动测试环境
    // 2. 运行 Playwright/Cypress
    // 3. 收集结果

    return {
      total: 10,
      passed: 10,
      failed: 0,
      duration: 120,
      failures: [],
    };
  }

  /**
   * 健康度扫描
   */
  private async healthScan(
    _context: AgentContext,
    domain: { id: string; name: string }
  ): Promise<HealthScanResult> {
    this.log('info', 'Running health scan', { domainId: domain.id });

    // TODO: 实际的健康度扫描
    // 1. 覆盖率检查
    // 2. 代码质量扫描
    // 3. 安全扫描
    // 4. 类型检查
    // 5. Lint 检查

    return {
      coverage: 85,
      complexity: 12,
      vulnerabilities: 0,
      typeErrors: 0,
      lintErrors: 0,
      codeSmells: 2,
    };
  }

  /**
   * 生成验证报告
   */
  private generateReport(
    domain: { id: string; name: string },
    e2eResult: E2EResult,
    healthResult: HealthScanResult
  ): VerificationReport {
    // 计算健康度分数
    const testScore = (e2eResult.passed / e2eResult.total) * 30;
    const coverageScore = Math.min(healthResult.coverage / 80, 1) * 25;
    const securityScore = (1 - Math.min(healthResult.vulnerabilities / 5, 1)) * 20;
    const qualityScore = (1 - Math.min(healthResult.complexity / 15, 1)) * 15;
    const lintScore = (1 - Math.min(healthResult.lintErrors / 10, 1)) * 10;

    const overallScore = Math.round(testScore + coverageScore + securityScore + qualityScore + lintScore);

    return {
      domainId: domain.id,
      domainName: domain.name,
      overallScore,
      coverage: healthResult.coverage,
      complexity: healthResult.complexity,
      vulnerabilities: healthResult.vulnerabilities,
      typeErrors: healthResult.typeErrors,
      lintErrors: healthResult.lintErrors,
      e2ePassed: e2eResult.passed,
      e2eFailed: e2eResult.failed,
      e2eTotal: e2eResult.total,
    };
  }

  /**
   * 分类问题
   */
  private classifyIssues(report: VerificationReport): {
    critical: Array<{ id: string; title: string }>;
    high: Array<{ id: string; title: string }>;
    medium: Array<{ id: string; title: string }>;
    low: Array<{ id: string; title: string }>;
  } {
    const issues = {
      critical: [] as Array<{ id: string; title: string }>,
      high: [] as Array<{ id: string; title: string }>,
      medium: [] as Array<{ id: string; title: string }>,
      low: [] as Array<{ id: string; title: string }>,
    };

    // E2E 失败
    if (report.e2eFailed > 0) {
      issues.critical.push({
        id: `ISSUE-${report.domainId}-e2e`,
        title: `${report.e2eFailed} E2E 测试失败`,
      });
    }

    // 安全漏洞
    if (report.vulnerabilities > 0) {
      issues.critical.push({
        id: `ISSUE-${report.domainId}-security`,
        title: `${report.vulnerabilities} 安全漏洞`,
      });
    }

    // 类型错误
    if (report.typeErrors > 0) {
      issues.high.push({
        id: `ISSUE-${report.domainId}-types`,
        title: `${report.typeErrors} 类型错误`,
      });
    }

    // 覆盖率不达标
    if (report.coverage < 80) {
      issues.high.push({
        id: `ISSUE-${report.domainId}-coverage`,
        title: `覆盖率 ${report.coverage}% 低于阈值 80%`,
      });
    }

    // 复杂度过高
    if (report.complexity > 15) {
      issues.medium.push({
        id: `ISSUE-${report.domainId}-complexity`,
        title: `复杂度 ${report.complexity} 超过阈值 15`,
      });
    }

    // Lint 错误
    if (report.lintErrors > 0) {
      issues.low.push({
        id: `ISSUE-${report.domainId}-lint`,
        title: `${report.lintErrors} Lint 错误`,
      });
    }

    return issues;
  }

  /**
   * 格式化输出消息
   */
  private formatOutputMessage(
    report: VerificationReport,
    issues: ReturnType<typeof this.classifyIssues>
  ): string {
    const lines = [
      `STATUS: ${issues.critical.length > 0 || issues.high.length > 0 ? 'needs_fix' : 'passed'}`,
      `DOMAIN: ${report.domainId}`,
      '',
      'HEALTH:',
      `  score: ${report.overallScore}`,
      `  coverage: ${report.coverage}%`,
      `  complexity: ${report.complexity}`,
      `  vulnerabilities: ${report.vulnerabilities}`,
      `  typeErrors: ${report.typeErrors}`,
      `  lintErrors: ${report.lintErrors}`,
      '',
      'E2E:',
      `  passed: ${report.e2ePassed}`,
      `  failed: ${report.e2eFailed}`,
      '',
      'ISSUES:',
      `  critical: ${issues.critical.length}`,
      `  high: ${issues.high.length}`,
      `  medium: ${issues.medium.length}`,
      `  low: ${issues.low.length}`,
      '',
      `NEXT: ${issues.critical.length > 0 || issues.high.length > 0 ? 'Healer' : 'Orchestrator'}`,
    ];

    return lines.join('\n');
  }
}

/**
 * E2E 测试结果
 */
interface E2EResult {
  total: number;
  passed: number;
  failed: number;
  duration: number;
  failures: Array<{ test: string; error: string }>;
}

/**
 * 健康度扫描结果
 */
interface HealthScanResult {
  coverage: number;
  complexity: number;
  vulnerabilities: number;
  typeErrors: number;
  lintErrors: number;
  codeSmells: number;
}

/**
 * 验证报告
 */
interface VerificationReport {
  domainId: string;
  domainName: string;
  overallScore: number;
  coverage: number;
  complexity: number;
  vulnerabilities: number;
  typeErrors: number;
  lintErrors: number;
  e2ePassed: number;
  e2eFailed: number;
  e2eTotal: number;
}