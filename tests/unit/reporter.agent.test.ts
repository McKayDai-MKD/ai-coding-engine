/**
 * ReporterAgent 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('ReporterAgent', () => {
  describe('实例创建', () => {
    it('应该创建 ReporterAgent 实例', () => {
      const { createReporterAgent } = require('../../src/agents/reporter.agent');
      const reporter = createReporterAgent();

      expect(reporter).toBeDefined();
    });
  });

  describe('报告生成', () => {
    it('应该生成项目报告', async () => {
      const { createReporterAgent } = require('../../src/agents/reporter.agent');
      const reporter = createReporterAgent();

      const report = await reporter.generateReport({
        projectId: 'project-1',
        includeHealth: true,
        includeTasks: true,
      });

      expect(report).toBeDefined();
      expect(report.projectId).toBe('project-1');
      expect(report.generatedAt).toBeDefined();
    });

    it('应该生成健康报告', async () => {
      const { createReporterAgent } = require('../../src/agents/reporter.agent');
      const reporter = createReporterAgent();

      const report = await reporter.generateHealthReport({
        projectId: 'project-1',
      });

      expect(report).toBeDefined();
      expect(report.healthScore).toBeGreaterThanOrEqual(0);
      expect(report.healthScore).toBeLessThanOrEqual(100);
    });
  });

  describe('统计分析', () => {
    it('应该统计任务完成情况', async () => {
      const { createReporterAgent } = require('../../src/agents/reporter.agent');
      const reporter = createReporterAgent();

      const stats = await reporter.getTaskStats({
        projectId: 'project-1',
        period: 'week',
      });

      expect(stats).toBeDefined();
      expect(stats.total).toBeDefined();
      expect(stats.completed).toBeDefined();
      expect(stats.failed).toBeDefined();
    });

    it('应该统计 Agent 执行情况', async () => {
      const { createReporterAgent } = require('../../src/agents/reporter.agent');
      const reporter = createReporterAgent();

      const stats = await reporter.getAgentStats({
        projectId: 'project-1',
        period: 'month',
      });

      expect(stats).toBeDefined();
      expect(stats.byAgent).toBeDefined();
    });
  });

  describe('报告导出', () => {
    it('应该导出为 JSON 格式', async () => {
      const { createReporterAgent } = require('../../src/agents/reporter.agent');
      const reporter = createReporterAgent();

      const report = await reporter.generateReport({ projectId: 'project-1' });
      const exported = reporter.exportReport(report, 'json');

      expect(exported).toBeDefined();
      expect(() => JSON.parse(exported)).not.toThrow();
    });

    it('应该导出为 Markdown 格式', async () => {
      const { createReporterAgent } = require('../../src/agents/reporter.agent');
      const reporter = createReporterAgent();

      const report = await reporter.generateReport({ projectId: 'project-1' });
      const exported = reporter.exportReport(report, 'markdown');

      expect(exported).toBeDefined();
      expect(exported).toContain('#');
    });
  });
});