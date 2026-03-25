import { BaseAgent } from './base-agent';
import type {
  AgentContext,
  AgentResult,
  HealerOutput,
  HumanActionNeeded,
  Issue,
} from '../types';

/**
 * 修复策略
 */
type FixStrategy =
  | 'e2e_failure'
  | 'security_vulnerability'
  | 'complexity'
  | 'coverage'
  | 'type_error'
  | 'lint_error';

/**
 * Healer Agent - 修复者
 *
 * 职责：
 * - 分析问题根因
 * - 尝试自动修复
 * - 验证修复效果
 * - 清理技术债
 * - 失败后请求人类介入
 */
export class HealerAgent extends BaseAgent {
  private maxAttempts: number = 3;

  constructor() {
    super('healer', {
      maxRetries: 3,
      timeout: 300000, // 5 minutes
    });
  }

  /**
   * 执行修复流程
   */
  async execute(context: AgentContext): Promise<AgentResult> {
    this.log('info', 'Starting healer repair cycle');

    // 获取问题列表
    const issues = await this.getIssues(context);

    if (issues.length === 0) {
      return this.createSuccessResult(
        'Healer',
        'No issues to fix',
        { nextAgent: 'orchestrator' }
      );
    }

    this.log('info', 'Issues to fix', { count: issues.length });

    // 按严重程度排序
    const sortedIssues = this.sortIssuesBySeverity(issues);

    // 尝试修复每个问题
    const fixes: HealerOutput['fixes'] = [];
    const remainingIssues: HealerOutput['remainingIssues'] = [];

    for (const issue of sortedIssues) {
      const fixResult = await this.attemptFix(context, issue);

      fixes.push({
        issue: issue.id,
        type: issue.type,
        status: fixResult.success ? 'fixed' : 'failed',
        attempts: fixResult.attempts,
        approach: fixResult.approach,
      });

      if (!fixResult.success) {
        remainingIssues.push({
          issue: issue.id,
          severity: issue.severity,
          reason: fixResult.error || '修复失败',
        });
      }
    }

    // 检查是否有未解决的 Critical/High 问题
    const unresolvedCritical = remainingIssues.filter(
      i => i.severity === 'critical' || i.severity === 'high'
    );

    // 决定下一步
    let nextAgent: 'verifier' | 'orchestrator' | 'PAUSE' = 'verifier';
    let humanAction: HumanActionNeeded | undefined;

    if (unresolvedCritical.length > 0) {
      // 有未解决的高优先级问题
      if (this.hasExceededMaxAttempts(fixes)) {
        // 已达到最大尝试次数，请求人类介入
        humanAction = {
          required: true,
          type: 'fix_failed',
          title: `${unresolvedCritical.length}个高优先级问题无法自动修复`,
          description: remainingIssues
            .filter(i => i.severity === 'critical' || i.severity === 'high')
            .map(i => `- ${i.issue}: ${i.reason}`)
            .join('\n'),
          createdAt: new Date().toISOString(),
        };
        nextAgent = 'PAUSE';
      }
    }

    const output: HealerOutput = {
      status: unresolvedCritical.length === 0 ? 'fixed' : (humanAction ? 'paused' : 'failed'),
      domainId: 'project',
      fixes,
      remainingIssues,
      next: nextAgent === 'verifier' ? 'Verifier' : 'PAUSE',
      message: this.formatOutputMessage(fixes, remainingIssues),
      humanActionNeeded: humanAction,
    };

    return this.createSuccessResult(
      'Healer',
      output.message,
      {
        nextAgent: nextAgent,
        metrics: {
          fixedCount: fixes.filter(f => f.status === 'fixed').length,
          failedCount: fixes.filter(f => f.status === 'failed').length,
          totalAttempts: fixes.reduce((sum, f) => sum + f.attempts, 0),
        },
        humanActionNeeded: humanAction,
      }
    );
  }

  /**
   * 获取问题列表
   */
  private async getIssues(_context: AgentContext): Promise<Issue[]> {
    // TODO: 从 health.json 或数据库获取问题列表
    // 这里返回模拟数据
    return [];
  }

  /**
   * 按严重程度排序问题
   */
  private sortIssuesBySeverity(issues: Issue[]): Issue[] {
    const severityOrder: Record<string, number> = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
    };

    return [...issues].sort(
      (a, b) => (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3)
    );
  }

  /**
   * 尝试修复问题
   */
  private async attemptFix(
    context: AgentContext,
    issue: Issue
  ): Promise<{
    success: boolean;
    attempts: number;
    approach: string;
    error?: string;
  }> {
    this.log('info', 'Attempting to fix issue', {
      issueId: issue.id,
      type: issue.type,
      severity: issue.severity,
    });

    const strategy = this.determineStrategy(issue);
    let attempts = 0;
    let lastError: string | undefined;

    while (attempts < this.maxAttempts) {
      attempts++;

      const result = await this.applyFixStrategy(context, issue, strategy, attempts);

      if (result.success) {
        this.log('info', 'Issue fixed', { issueId: issue.id, attempts });
        return {
          success: true,
          attempts,
          approach: strategy,
        };
      }

      lastError = result.error;
      this.log('warn', 'Fix attempt failed', {
        issueId: issue.id,
        attempt: attempts,
        error: result.error,
      });
    }

    return {
      success: false,
      attempts,
      approach: strategy,
      error: lastError,
    };
  }

  /**
   * 确定修复策略
   */
  private determineStrategy(issue: Issue): FixStrategy {
    switch (issue.type) {
      case 'e2e_failure':
        return 'e2e_failure';
      case 'security':
        return 'security_vulnerability';
      case 'complexity':
        return 'complexity';
      case 'coverage':
        return 'coverage';
      case 'type_error':
        return 'type_error';
      case 'lint':
        return 'lint_error';
      default:
        return 'e2e_failure';
    }
  }

  /**
   * 应用修复策略
   */
  private async applyFixStrategy(
    context: AgentContext,
    issue: Issue,
    strategy: FixStrategy,
    attempt: number
  ): Promise<{ success: boolean; error?: string }> {
    this.log('info', 'Applying fix strategy', {
      strategy,
      issueId: issue.id,
      attempt,
    });

    switch (strategy) {
      case 'e2e_failure':
        return this.fixE2EFailure(context, issue, attempt);

      case 'security_vulnerability':
        return this.fixSecurityVulnerability(context, issue, attempt);

      case 'complexity':
        return this.fixComplexity(context, issue, attempt);

      case 'coverage':
        return this.fixCoverage(context, issue, attempt);

      case 'type_error':
        return this.fixTypeError(context, issue, attempt);

      case 'lint_error':
        return this.fixLintError(context, issue, attempt);

      default:
        return { success: false, error: `Unknown strategy: ${strategy}` };
    }
  }

  /**
   * 修复 E2E 失败
   */
  private async fixE2EFailure(
    _context: AgentContext,
    _issue: Issue,
    _attempt: number
  ): Promise<{ success: boolean; error?: string }> {
    // TODO: 实际的 E2E 修复逻辑
    // 1. 分析失败原因
    // 2. 读取相关源代码
    // 3. 修改代码修复问题
    // 4. 重新运行 E2E 测试验证

    return { success: true };
  }

  /**
   * 修复安全漏洞
   */
  private async fixSecurityVulnerability(
    _context: AgentContext,
    _issue: Issue,
    _attempt: number
  ): Promise<{ success: boolean; error?: string }> {
    // TODO: 实际的安全漏洞修复逻辑
    // 1. 识别受影响的依赖
    // 2. 升级到安全版本
    // 3. 处理破坏性变更
    // 4. 重新运行安全扫描验证

    return { success: true };
  }

  /**
   * 修复复杂度问题
   */
  private async fixComplexity(
    _context: AgentContext,
    _issue: Issue,
    _attempt: number
  ): Promise<{ success: boolean; error?: string }> {
    // TODO: 实际的复杂度修复逻辑
    // 1. 分析高复杂度函数
    // 2. 应用重构模式（提取子函数、消除嵌套等）
    // 3. 重新计算复杂度

    return { success: true };
  }

  /**
   * 修复覆盖率问题
   */
  private async fixCoverage(
    _context: AgentContext,
    _issue: Issue,
    _attempt: number
  ): Promise<{ success: boolean; error?: string }> {
    // TODO: 实际的覆盖率修复逻辑
    // 1. 识别未覆盖的代码路径
    // 2. 补充测试用例
    // 3. 重新运行覆盖率检查

    return { success: true };
  }

  /**
   * 修复类型错误
   */
  private async fixTypeError(
    _context: AgentContext,
    _issue: Issue,
    _attempt: number
  ): Promise<{ success: boolean; error?: string }> {
    // TODO: 实际的类型错误修复逻辑
    // 1. 分析类型错误
    // 2. 添加或修正类型注解
    // 3. 重新运行类型检查

    return { success: true };
  }

  /**
   * 修复 Lint 错误
   */
  private async fixLintError(
    _context: AgentContext,
    _issue: Issue,
    _attempt: number
  ): Promise<{ success: boolean; error?: string }> {
    // TODO: 实际的 Lint 错误修复逻辑
    // 1. 尝试自动修复（--fix）
    // 2. 如果自动修复失败，手动修复
    // 3. 重新运行 Lint 检查

    return { success: true };
  }

  /**
   * 检查是否超过最大尝试次数
   */
  private hasExceededMaxAttempts(fixes: HealerOutput['fixes']): boolean {
    return fixes.some(f => f.attempts >= this.maxAttempts && f.status === 'failed');
  }

  /**
   * 格式化输出消息
   */
  private formatOutputMessage(
    fixes: HealerOutput['fixes'],
    remainingIssues: HealerOutput['remainingIssues']
  ): string {
    const lines = [
      `STATUS: ${remainingIssues.length === 0 ? 'fixed' : 'failed'}`,
      '',
      'FIXES:',
    ];

    for (const fix of fixes) {
      lines.push(`  - issue: ${fix.issue}`);
      lines.push(`    type: ${fix.type}`);
      lines.push(`    status: ${fix.status}`);
      lines.push(`    attempts: ${fix.attempts}`);
    }

    if (remainingIssues.length > 0) {
      lines.push('', 'REMAINING_ISSUES:');
      for (const issue of remainingIssues) {
        lines.push(`  - issue: ${issue.issue}`);
        lines.push(`    severity: ${issue.severity}`);
        lines.push(`    reason: ${issue.reason}`);
      }
    }

    lines.push('', `NEXT: ${remainingIssues.length === 0 ? 'Verifier' : 'PAUSE'}`);

    return lines.join('\n');
  }
}