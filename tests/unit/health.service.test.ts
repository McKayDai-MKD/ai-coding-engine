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

  describe('门禁失败详情', () => {
    it('应该返回门禁失败的详细信息', async () => {
      const { createHealthService } = require('../../src/services/health.service');
      const health = createHealthService();

      const report = await health.calculate({
        coverage: 70,
        complexity: 20, // 超过阈值
        lintErrors: 5,
        securityIssues: 1,
      });

      const failures = health.getGateFailures(report, {
        minCoverage: 80,
        maxComplexity: 15,
        maxLintErrors: 0,
        maxSecurityIssues: 0,
      });

      expect(failures.length).toBeGreaterThan(0);
      expect(failures).toContainEqual(expect.objectContaining({ type: 'coverage' }));
      expect(failures).toContainEqual(expect.objectContaining({ type: 'complexity' }));
      expect(failures).toContainEqual(expect.objectContaining({ type: 'security' }));
    });
  });

  describe('健康度等级', () => {
    it('应该根据分数返回健康度等级', async () => {
      const { createHealthService } = require('../../src/services/health.service');
      const health = createHealthService();

      // 高分 -> A
      const reportHigh = await health.calculate({
        coverage: 95,
        complexity: 5,
        lintErrors: 0,
        securityIssues: 0,
      });
      expect(health.getGrade(reportHigh.score)).toBe('A');

      // 中等分数 -> B (覆盖率70%)
      const reportMedium = await health.calculate({
        coverage: 70,
        complexity: 10,
        lintErrors: 0,
        securityIssues: 0,
      });
      expect(health.getGrade(reportMedium.score)).toBe('B');

      // 低分 -> F
      const reportLow = await health.calculate({
        coverage: 50,
        complexity: 15,
        lintErrors: 10,
        securityIssues: 2,
      });
      expect(health.getGrade(reportLow.score)).toBe('F');
    });
  });

  describe('改进建议', () => {
    it('应该返回改进建议', async () => {
      const { createHealthService } = require('../../src/services/health.service');
      const health = createHealthService();

      const report = await health.calculate({
        coverage: 60,
        complexity: 20,
        lintErrors: 5,
        securityIssues: 1,
      });

      const suggestions = health.getSuggestions(report);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.includes('覆盖率'))).toBe(true);
      expect(suggestions.some(s => s.includes('复杂度'))).toBe(true);
    });
  });

  describe('健康度扫描', () => {
    it('应该执行完整健康度扫描', async () => {
      const { createHealthService } = require('../../src/services/health.service');
      const health = createHealthService();

      const result = await health.scan('/home/mckay/ai-coding');

      expect(result.report).toBeDefined();
      expect(result.report.score).toBeGreaterThanOrEqual(0);
      expect(result.grade).toBeDefined();
    });
  });
});