/**
 * E2E 测试执行器服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('E2ERunnerService', () => {
  describe('实例创建', () => {
    it('应该创建 E2E 测试执行器实例', () => {
      const { createE2ERunnerService } = require('../../src/services/e2e-runner.service');
      const runner = createE2ERunnerService();

      expect(runner).toBeDefined();
    });
  });

  describe('测试执行', () => {
    it('应该运行测试套件', async () => {
      const { createE2ERunnerService } = require('../../src/services/e2e-runner.service');
      const runner = createE2ERunnerService();

      const result = await runner.runSuite({
        name: '用户登录流程',
        tests: ['登录成功', '登录失败'],
      });

      expect(result.success).toBeDefined();
      expect(result.passed).toBeDefined();
      expect(result.failed).toBeDefined();
      expect(result.duration).toBeDefined();
    });
  });

  describe('运行状态', () => {
    it('应该获取当前运行状态', async () => {
      const { createE2ERunnerService } = require('../../src/services/e2e-runner.service');
      const runner = createE2ERunnerService();

      const status = runner.getStatus();

      expect(status.isRunning).toBeDefined();
      expect(status.currentSuite).toBeDefined();
    });
  });

  describe('测试历史', () => {
    it('应该记录测试运行历史', async () => {
      const { createE2ERunnerService } = require('../../src/services/e2e-runner.service');
      const runner = createE2ERunnerService();

      await runner.runSuite({
        name: '测试套件A',
        tests: ['测试1', '测试2'],
      });

      const history = runner.getHistory();

      expect(history.length).toBeGreaterThan(0);
      expect(history[0].suiteName).toBe('测试套件A');
    });
  });

  describe('测试取消', () => {
    it('应该取消正在运行的测试', async () => {
      const { createE2ERunnerService } = require('../../src/services/e2e-runner.service');
      const runner = createE2ERunnerService();

      const result = await runner.cancel();

      expect(result.success).toBe(true);
    });
  });

  describe('测试统计', () => {
    it('应该返回测试运行统计', async () => {
      const { createE2ERunnerService } = require('../../src/services/e2e-runner.service');
      const runner = createE2ERunnerService();

      await runner.runSuite({
        name: '测试套件A',
        tests: ['测试1', '测试2'],
      });

      await runner.runSuite({
        name: '测试套件B',
        tests: ['测试3', '测试4', '测试5'],
      });

      const stats = runner.getStats();

      expect(stats.totalRuns).toBe(2);
      expect(stats.totalTests).toBe(5);
      expect(stats.totalPassed).toBe(5);
    });
  });

  describe('历史清理', () => {
    it('应该清理历史记录', async () => {
      const { createE2ERunnerService } = require('../../src/services/e2e-runner.service');
      const runner = createE2ERunnerService();

      await runner.runSuite({
        name: '测试套件A',
        tests: ['测试1'],
      });

      runner.clearHistory();

      const history = runner.getHistory();
      expect(history.length).toBe(0);
    });
  });
});