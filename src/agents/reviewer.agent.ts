/**
 * ReviewerAgent - 代码审查 Agent
 *
 * 执行代码审查、检测问题、提供建议
 */

import { BaseAgent } from './base-agent';
import type { AgentContext, AgentResult } from '../types';

/**
 * 审查结果
 */
interface ReviewResult {
  success: boolean;
  issues: Array<{
    severity: 'error' | 'warning' | 'info';
    message: string;
    line?: number;
    file?: string;
  }>;
  suggestions: string[];
}

/**
 * ReviewerAgent 代码审查 Agent
 */
class ReviewerAgent extends BaseAgent {
  constructor() {
    super('reviewer');
  }

  async execute(context: AgentContext): Promise<AgentResult> {
    const code = context.input?.code as string;
    if (!code) {
      return this.createFailureResult('review', 'Missing code to review');
    }

    const result = await this.review({ code });
    if (result.success) {
      return this.createSuccessResult('review', 'Code review completed', {
        metrics: { issues: result.issues.length },
      });
    }
    return this.createFailureResult('review', 'Code review found issues', {
      error: `${result.issues.length} issues found`,
    });
  }

  async review(options: { code: string; language?: string }): Promise<ReviewResult> {
    const issues: ReviewResult['issues'] = [];
    const suggestions: string[] = [];
    const code = options.code;

    // 检测常见问题
    if (code.includes('eval(')) {
      issues.push({
        severity: 'error',
        message: '使用 eval() 存在安全风险',
      });
    }

    if (code.includes('var ')) {
      issues.push({
        severity: 'warning',
        message: '建议使用 let 或 const 代替 var',
      });
    }

    if (code.includes('console.log')) {
      issues.push({
        severity: 'info',
        message: '生产代码中应移除 console.log',
      });
    }

    // 安全检查
    if (code.match(/password\s*=\s*["']/i)) {
      issues.push({
        severity: 'error',
        message: '检测到硬编码密码，存在安全风险',
      });
    }

    if (code.includes('innerHTML')) {
      issues.push({
        severity: 'warning',
        message: '使用 innerHTML 可能导致 XSS 攻击',
      });
    }

    // 代码质量检查
    if (code.includes('TODO')) {
      issues.push({
        severity: 'info',
        message: '发现 TODO 注释，待完成',
      });
    }

    if (code.includes('FIXME')) {
      issues.push({
        severity: 'warning',
        message: '发现 FIXME 注释，需要修复',
      });
    }

    if (issues.length > 0) {
      suggestions.push('建议重构代码以解决检测到的问题');
    }

    return {
      success: issues.filter(i => i.severity === 'error').length === 0,
      issues,
      suggestions,
    };
  }

  async generateReport(reviewResult: ReviewResult): Promise<{
    summary: string;
    score: number;
    issues: ReviewResult['issues'];
    suggestions: string[];
  }> {
    const errorCount = reviewResult.issues.filter(i => i.severity === 'error').length;
    const warningCount = reviewResult.issues.filter(i => i.severity === 'warning').length;
    const infoCount = reviewResult.issues.filter(i => i.severity === 'info').length;

    // 计算分数 (100 - error*20 - warning*5 - info*2)
    const score = Math.max(0, 100 - errorCount * 20 - warningCount * 5 - infoCount * 2);

    const summary = `发现 ${errorCount} 个错误, ${warningCount} 个警告, ${infoCount} 个提示`;

    return {
      summary,
      score,
      issues: reviewResult.issues,
      suggestions: reviewResult.suggestions,
    };
  }
}

/**
 * 创建 ReviewerAgent 实例
 */
export function createReviewerAgent(): ReviewerAgent {
  return new ReviewerAgent();
}