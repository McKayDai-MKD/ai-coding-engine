/**
 * TokenService - Token 管理服务
 *
 * 提供 Token 预算、使用记录、成本估算功能
 */

/**
 * 定价信息
 */
interface Pricing {
  input: number;  // 每1k tokens 价格
  output: number;
}

/**
 * TokenService Token 管理服务
 */
class TokenService {
  private budgets: Map<string, number> = new Map();
  private usage: Map<string, number> = new Map();
  private usageByModel: Map<string, Record<string, number>> = new Map();
  private pricing: Map<string, Pricing> = new Map();

  setBudget(projectId: string, budget: number): void {
    this.budgets.set(projectId, budget);
  }

  getBudget(projectId: string): number {
    return this.budgets.get(projectId) || 0;
  }

  recordUsage(projectId: string, tokens: number, options?: { model?: string }): void {
    // 记录总使用
    const current = this.usage.get(projectId) || 0;
    this.usage.set(projectId, current + tokens);

    // 按模型记录
    if (options?.model) {
      if (!this.usageByModel.has(projectId)) {
        this.usageByModel.set(projectId, {});
      }
      const byModel = this.usageByModel.get(projectId)!;
      byModel[options.model] = (byModel[options.model] || 0) + tokens;
    }
  }

  getTotalUsage(projectId: string): number {
    return this.usage.get(projectId) || 0;
  }

  getUsageByModel(projectId: string): Record<string, number> {
    return this.usageByModel.get(projectId) || {};
  }

  isOverBudget(projectId: string): boolean {
    const usage = this.getTotalUsage(projectId);
    const budget = this.getBudget(projectId);
    return usage > budget;
  }

  getStats(projectId: string): {
    used: number;
    budget: number;
    remaining: number;
    percentage: number;
  } {
    const used = this.getTotalUsage(projectId);
    const budget = this.getBudget(projectId);

    return {
      used,
      budget,
      remaining: Math.max(0, budget - used),
      percentage: budget > 0 ? Math.round((used / budget) * 100) : 0,
    };
  }

  resetUsage(projectId: string): void {
    this.usage.set(projectId, 0);
    this.usageByModel.set(projectId, {});
  }

  setPricing(model: string, pricing: Pricing): void {
    this.pricing.set(model, pricing);
  }

  estimateCost(inputTokens: number, outputTokens: number, model: string): number {
    const pricing = this.pricing.get(model);
    if (!pricing) {
      return 0;
    }

    const inputCost = (inputTokens / 1000) * pricing.input;
    const outputCost = (outputTokens / 1000) * pricing.output;

    return inputCost + outputCost;
  }
}

/**
 * 创建 TokenService 实例
 */
export function createTokenService(): TokenService {
  return new TokenService();
}