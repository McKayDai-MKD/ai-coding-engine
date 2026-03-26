/**
 * Health Scoring Service - 健康度评分测试
 *
 * TDD: 测试设计文档中定义的健康度评分系统
 *
 * 设计文档 (design/architecture/Detailed-Design.md:581-684):
 * - 5 维度加权计算
 * - 状态判定
 * - 趋势检测
 */

import { HealthScoringService, HealthScore, HealthDimension, HealthTrend } from '../../src/services/health-scoring.service';

describe('HealthScoringService', () => {
  let service: HealthScoringService;

  beforeEach(() => {
    service = new HealthScoringService();
  });

  // ============================================
  // 测试 1: 维度评分 - testHealth
  // ============================================
  describe('维度评分 - testHealth', () => {
    it('应基于覆盖率计算 testHealth 分数', async () => {
      const metrics = {
        unitCoverage: 85,
        integrationCoverage: 70,
        e2ePassRate: 100,
      };

      const result = await service.calculateDimension('testHealth', metrics);

      expect(result.success).toBe(true);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('覆盖率 >= 80% 应通过', async () => {
      const metrics = {
        unitCoverage: 82,
        integrationCoverage: 65,
        e2ePassRate: 100,
      };

      const result = await service.calculateDimension('testHealth', metrics);

      // 维度分数 >= 80 应为 good 或 excellent
      expect(result.score).toBeGreaterThanOrEqual(80);
    });

    it('E2E 失败应降低分数', async () => {
      const metricsPass = {
        unitCoverage: 80,
        integrationCoverage: 60,
        e2ePassRate: 100,
      };

      const metricsFail = {
        unitCoverage: 80,
        integrationCoverage: 60,
        e2ePassRate: 0,
      };

      const resultPass = await service.calculateDimension('testHealth', metricsPass);
      const resultFail = await service.calculateDimension('testHealth', metricsFail);

      expect(resultFail.score).toBeLessThan(resultPass.score);
    });
  });

  // ============================================
  // 测试 2: 维度评分 - security
  // ============================================
  describe('维度评分 - security', () => {
    it('应基于漏洞扫描结果计算 security 分数', async () => {
      const metrics = {
        criticalVulnerabilities: 0,
        highVulnerabilities: 0,
        mediumVulnerabilities: 1,
        secretLeaks: 0,
      };

      const result = await service.calculateDimension('security', metrics);

      expect(result.success).toBe(true);
      expect(result.score).toBeGreaterThan(80);
    });

    it('Critical 漏洞应使分数归零', async () => {
      const metrics = {
        criticalVulnerabilities: 1,
        highVulnerabilities: 0,
        mediumVulnerabilities: 0,
        secretLeaks: 0,
      };

      const result = await service.calculateDimension('security', metrics);

      expect(result.score).toBe(0);
      expect(result.status).toBe('critical');
    });

    it('secret leaks 应严重扣分', async () => {
      const metricsNoLeak = {
        criticalVulnerabilities: 0,
        highVulnerabilities: 0,
        mediumVulnerabilities: 0,
        secretLeaks: 0,
      };

      const metricsLeak = {
        criticalVulnerabilities: 0,
        highVulnerabilities: 0,
        mediumVulnerabilities: 0,
        secretLeaks: 1,
      };

      const resultNoLeak = await service.calculateDimension('security', metricsNoLeak);
      const resultLeak = await service.calculateDimension('security', metricsLeak);

      expect(resultLeak.score).toBeLessThan(resultNoLeak.score);
    });
  });

  // ============================================
  // 测试 3: 维度评分 - codeQuality
  // ============================================
  describe('维度评分 - codeQuality', () => {
    it('应基于复杂度和重复度计算 codeQuality 分数', async () => {
      const metrics = {
        maxComplexity: 12,
        avgComplexity: 6,
        codeDuplication: 2.0,
        codeSmells: 2,
      };

      const result = await service.calculateDimension('codeQuality', metrics);

      expect(result.success).toBe(true);
      expect(result.score).toBeGreaterThan(60);
    });

    it('复杂度超标应扣分', async () => {
      const metricsGood = {
        maxComplexity: 10,
        avgComplexity: 5,
        codeDuplication: 2.0,
        codeSmells: 2,
      };

      const metricsBad = {
        maxComplexity: 25,
        avgComplexity: 15,
        codeDuplication: 2.0,
        codeSmells: 2,
      };

      const resultGood = await service.calculateDimension('codeQuality', metricsGood);
      const resultBad = await service.calculateDimension('codeQuality', metricsBad);

      expect(resultBad.score).toBeLessThan(resultGood.score);
    });
  });

  // ============================================
  // 测试 4: 维度评分 - architecture
  // ============================================
  describe('维度评分 - architecture', () => {
    it('应基于循环依赖和耦合度计算 architecture 分数', async () => {
      const metrics = {
        circularDependencies: 0,
        couplingScore: 20,
        unusedCode: 2,
      };

      const result = await service.calculateDimension('architecture', metrics);

      expect(result.success).toBe(true);
      expect(result.score).toBeGreaterThan(70);
    });

    it('循环依赖应扣分', async () => {
      const metricsNoCircular = {
        circularDependencies: 0,
        couplingScore: 25,
        unusedCode: 3,
      };

      const metricsCircular = {
        circularDependencies: 3,
        couplingScore: 25,
        unusedCode: 3,
      };

      const resultNoCircular = await service.calculateDimension('architecture', metricsNoCircular);
      const resultCircular = await service.calculateDimension('architecture', metricsCircular);

      expect(resultCircular.score).toBeLessThan(resultNoCircular.score);
    });
  });

  // ============================================
  // 测试 5: 维度评分 - performance
  // ============================================
  describe('维度评分 - performance', () => {
    it('应基于构建大小和响应时间计算 performance 分数', async () => {
      const metrics = {
        bundleSize: 150,
        firstContentfulPaint: 1.5,
        apiResponseP95: 300,
      };

      const result = await service.calculateDimension('performance', metrics);

      expect(result.success).toBe(true);
      expect(result.score).toBeGreaterThan(60);
    });
  });

  // ============================================
  // 测试 6: 总分计算
  // ============================================
  describe('总分计算', () => {
    it('应使用加权平均计算总分', async () => {
      const dimensions = {
        testHealth: { score: 85 },
        security: { score: 95 },
        codeQuality: { score: 75 },
        architecture: { score: 90 },
        performance: { score: 80 },
      };

      const result = await service.calculateOverallScore(dimensions);

      expect(result.score).toBeGreaterThan(0);
      expect(result.score).toBeLessThanOrEqual(100);
      // 权重: testHealth 30%, security 25%, codeQuality 20%, architecture 15%, performance 10%
      // 85*0.3 + 95*0.25 + 75*0.2 + 90*0.15 + 80*0.1 ≈ 85
      expect(result.score).toBeCloseTo(85, -1);
    });

    it('Critical 问题应使维度分数归零', async () => {
      const dimensions = {
        testHealth: { score: 0, hasCritical: true },
        security: { score: 95 },
        codeQuality: { score: 75 },
        architecture: { score: 90 },
        performance: { score: 80 },
      };

      const result = await service.calculateOverallScore(dimensions);

      expect(result.status).toBe('critical');
    });

    it('High 问题应扣除 30 分', async () => {
      const dimensionsNoHigh = {
        testHealth: { score: 85 },
        security: { score: 95 },
        codeQuality: { score: 75 },
        architecture: { score: 90 },
        performance: { score: 80 },
      };

      const dimensionsHigh = {
        testHealth: { score: 85 },
        security: { score: 95, hasHigh: true },
        codeQuality: { score: 75 },
        architecture: { score: 90 },
        performance: { score: 80 },
      };

      const resultNoHigh = await service.calculateOverallScore(dimensionsNoHigh);
      const resultHigh = await service.calculateOverallScore(dimensionsHigh);

      expect(resultHigh.score).toBeLessThan(resultNoHigh.score);
    });
  });

  // ============================================
  // 测试 7: 状态判定
  // ============================================
  describe('状态判定', () => {
    it('90-100 应为 excellent', () => {
      expect(service.determineStatus(95)).toBe('excellent');
      expect(service.determineStatus(90)).toBe('excellent');
    });

    it('80-89 应为 good', () => {
      expect(service.determineStatus(85)).toBe('good');
      expect(service.determineStatus(80)).toBe('good');
    });

    it('70-79 应为 warning', () => {
      expect(service.determineStatus(75)).toBe('warning');
      expect(service.determineStatus(70)).toBe('warning');
    });

    it('60-69 应为 poor', () => {
      expect(service.determineStatus(65)).toBe('poor');
      expect(service.determineStatus(60)).toBe('poor');
    });

    it('0-59 应为 critical', () => {
      expect(service.determineStatus(50)).toBe('critical');
      expect(service.determineStatus(0)).toBe('critical');
    });
  });

  // ============================================
  // 测试 8: 趋势检测
  // ============================================
  describe('趋势检测', () => {
    it('slope < -2 应为 declining_fast', () => {
      const history = [
        { date: '2024-01-01', score: 90 },
        { date: '2024-01-02', score: 85 },
        { date: '2024-01-03', score: 75 },
        { date: '2024-01-04', score: 60 },
        { date: '2024-01-05', score: 40 },
      ];

      const trend = service.detectTrend(history);

      expect(trend.trend).toBe('declining_fast');
      expect(trend.severity).toBe('critical');
    });

    it('slope < -0.5 应为 declining', () => {
      const history = [
        { date: '2024-01-01', score: 85 },
        { date: '2024-01-02', score: 84 },
        { date: '2024-01-03', score: 82 },
        { date: '2024-01-04', score: 80 },
        { date: '2024-01-05', score: 78 },
      ];

      const trend = service.detectTrend(history);

      expect(trend.trend).toBe('declining');
      expect(trend.severity).toBe('warning');
    });

    it('slope > 0.5 应为 improving', () => {
      const history = [
        { date: '2024-01-01', score: 70 },
        { date: '2024-01-02', score: 72 },
        { date: '2024-01-03', score: 75 },
        { date: '2024-01-04', score: 78 },
        { date: '2024-01-05', score: 82 },
      ];

      const trend = service.detectTrend(history);

      expect(trend.trend).toBe('improving');
      expect(trend.severity).toBe('info');
    });

    it('其他情况应为 stable', () => {
      const history = [
        { date: '2024-01-01', score: 80 },
        { date: '2024-01-02', score: 81 },
        { date: '2024-01-03', score: 80 },
        { date: '2024-01-04', score: 79 },
        { date: '2024-01-05', score: 80 },
      ];

      const trend = service.detectTrend(history);

      expect(trend.trend).toBe('stable');
    });

    it('数据点不足时应返回 insufficient_data', () => {
      const history = [
        { date: '2024-01-01', score: 80 },
      ];

      const trend = service.detectTrend(history);

      expect(trend.trend).toBe('insufficient_data');
    });
  });

  // ============================================
  // 测试 9: 完整健康度报告
  // ============================================
  describe('完整健康度报告', () => {
    it('应生成完整的健康度报告', async () => {
      const metrics = {
        testHealth: {
          unitCoverage: 82,
          integrationCoverage: 65,
          e2ePassRate: 100,
        },
        security: {
          criticalVulnerabilities: 0,
          highVulnerabilities: 0,
          mediumVulnerabilities: 2,
          secretLeaks: 0,
        },
        codeQuality: {
          maxComplexity: 12,
          avgComplexity: 6,
          codeDuplication: 2.5,
          codeSmells: 3,
        },
        architecture: {
          circularDependencies: 0,
          couplingScore: 25,
          unusedCode: 2,
        },
        performance: {
          bundleSize: 180,
          firstContentfulPaint: 1.8,
          apiResponseP95: 350,
        },
      };

      const report = await service.generateReport(metrics);

      expect(report.score).toBeGreaterThanOrEqual(0);
      expect(report.score).toBeLessThanOrEqual(100);
      expect(report.status).toBeDefined();
      expect(report.dimensions).toHaveProperty('testHealth');
      expect(report.dimensions).toHaveProperty('security');
      expect(report.dimensions).toHaveProperty('codeQuality');
      expect(report.dimensions).toHaveProperty('architecture');
      expect(report.dimensions).toHaveProperty('performance');
    });
  });
});