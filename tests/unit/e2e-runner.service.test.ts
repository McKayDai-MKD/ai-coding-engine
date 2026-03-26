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
});