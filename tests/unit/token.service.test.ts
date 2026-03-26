/**
 * TokenService 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('TokenService', () => {
  describe('实例创建', () => {
    it('应该创建 TokenService 实例', () => {
      const { createTokenService } = require('../../src/services/token.service');
      const token = createTokenService();

      expect(token).toBeDefined();
    });
  });

  describe('Token 预算', () => {
    it('应该设置预算', () => {
      const { createTokenService } = require('../../src/services/token.service');
      const token = createTokenService();

      token.setBudget('project-1', 100000);

      expect(token.getBudget('project-1')).toBe(100000);
    });

    it('应该检查预算是否超出', () => {
      const { createTokenService } = require('../../src/services/token.service');
      const token = createTokenService();

      token.setBudget('project-1', 100);
      token.recordUsage('project-1', 50);

      expect(token.isOverBudget('project-1')).toBe(false);

      token.recordUsage('project-1', 60);

      expect(token.isOverBudget('project-1')).toBe(true);
    });
  });

  describe('Token 使用记录', () => {
    it('应该记录 Token 使用', () => {
      const { createTokenService } = require('../../src/services/token.service');
      const token = createTokenService();

      token.recordUsage('project-1', 100);
      token.recordUsage('project-1', 200);

      const usage = token.getTotalUsage('project-1');

      expect(usage).toBe(300);
    });

    it('应该按模型记录使用', () => {
      const { createTokenService } = require('../../src/services/token.service');
      const token = createTokenService();

      token.recordUsage('project-1', 100, { model: 'gpt-4' });
      token.recordUsage('project-1', 50, { model: 'gpt-3.5' });

      const byModel = token.getUsageByModel('project-1');

      expect(byModel['gpt-4']).toBe(100);
      expect(byModel['gpt-3.5']).toBe(50);
    });
  });

  describe('Token 统计', () => {
    it('应该获取使用统计', () => {
      const { createTokenService } = require('../../src/services/token.service');
      const token = createTokenService();

      token.setBudget('project-1', 1000);
      token.recordUsage('project-1', 300);

      const stats = token.getStats('project-1');

      expect(stats.used).toBe(300);
      expect(stats.budget).toBe(1000);
      expect(stats.remaining).toBe(700);
      expect(stats.percentage).toBe(30);
    });

    it('应该重置使用统计', () => {
      const { createTokenService } = require('../../src/services/token.service');
      const token = createTokenService();

      token.setBudget('project-1', 1000);
      token.recordUsage('project-1', 500);
      token.resetUsage('project-1');

      expect(token.getTotalUsage('project-1')).toBe(0);
    });
  });

  describe('成本估算', () => {
    it('应该估算成本', () => {
      const { createTokenService } = require('../../src/services/token.service');
      const token = createTokenService();

      token.setPricing('gpt-4', { input: 0.03, output: 0.06 }); // per 1k tokens

      const cost = token.estimateCost(1000, 500, 'gpt-4');

      expect(cost).toBeCloseTo(0.06); // 1k input * 0.03 + 0.5k output * 0.06
    });
  });
});