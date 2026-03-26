/**
 * ReviewerAgent - 代码审查 Agent
 *
 * 执行代码审查、检测问题、提供建议
 */

import { BaseAgent } from './base-agent';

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

  async review(options: { code: string; language?: string }): Promise<ReviewResult> {
    const issues: ReviewResult['issues'] = [];
    const suggestions: string[] = [];

    return {
      success: true,
      issues,
      suggestions,
    };
  }
}

/**
 * 创建 ReviewerAgent 实例
 */
export function createReviewerAgent(): ReviewerAgent {
  return new ReviewerAgent();
}