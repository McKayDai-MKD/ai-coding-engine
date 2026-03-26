/**
 * 健康度服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('HealthService', () => {
  describe('实例创建', () => {
    it('应该创建健康度服务实例', () => {
      const { createHealthService } = require('../../src/services/health.service');
      const health = createHealthService();

      expect(health).toBeDefined();
    });
  });

  describe('健康度计算', () => {
    it('应该计算整体健康度分数', async () => {
      const { createHealthService } = require('../../src/services/health.service');
      const health = createHealthService();

      const report = await health.calculate({
        coverage: 85,
        complexity: 10,
        lintErrors: 2,
        securityIssues: 0,
      });

      expect(report.score).toBeGreaterThan(0);
      expect(report.score).toBeLessThanOrEqual(100);
    });
  });

  describe('质量门禁', () => {
    it('应该检查是否通过质量门禁', async () => {
      const { createHealthService } = require('../../src/services/health.service');
      const health = createHealthService();

      const report = await health.calculate({
        coverage: 85,
        complexity: 10,
        lintErrors: 0,
        securityIssues: 0,
      });

      const passed = health.checkGates(report, {
        minCoverage: 80,
        maxComplexity: 15,
        maxLintErrors: 0,
        maxSecurityIssues: 0,
      });

      expect(passed).toBe(true);
    });

    it('应该检测未通过的质量门禁', async () => {
      const { createHealthService } = require('../../src/services/health.service');
      const health = createHealthService();

      const report = await health.calculate({
        coverage: 70, // 低于阈值
        complexity: 10,
        lintErrors: 0,
        securityIssues: 0,
      });

      const passed = health.checkGates(report, {
        minCoverage: 80,
        maxComplexity: 15,
        maxLintErrors: 0,
        maxSecurityIssues: 0,
      });

      expect(passed).toBe(false);
    });
  });
});