/**
 * Services 集成测试
 *
 * 测试服务之间的协作
 */

describe('Services Integration', () => {
  describe('Queue-Domain 集成', () => {
    it('应该协调任务队列和领域管理', async () => {
      const { createQueueService } = require('../../src/services/queue.service');
      const { createDomainService } = require('../../src/services/domain.service');

      const queue = createQueueService();
      const domain = createDomainService();

      // 创建领域
      const frontendDomain = await domain.create({
        name: 'frontend',
        description: 'Frontend components',
        dependencies: [],
      });

      // 添加任务到队列
      await queue.addTask({
        type: 'feature',
        domain: 'frontend',
        description: 'Create button component',
        priority: 1,
      });

      const stats = await queue.getStats();
      expect(stats.total).toBe(1);
      expect(stats.pending).toBe(1);

      const domainStats = await domain.getStats();
      expect(domainStats.total).toBe(1);
    });
  });

  describe('Health-TestGenerator 集成', () => {
    it('应该根据健康检查生成测试', async () => {
      const { createHealthService } = require('../../src/services/health.service');
      const { createTestGeneratorService } = require('../../src/services/test-generator.service');

      const health = createHealthService();
      const testGen = createTestGeneratorService();

      // 扫描代码健康
      const scanResult = await health.scan({
        files: [{ path: 'src/example.ts', content: 'function add(a, b) { return a + b; }' }],
      });

      // 根据扫描结果生成测试
      const testResult = await testGen.generateUnit({
        functionName: 'add',
        parameters: ['a', 'b'],
        returnType: 'number',
        description: 'should add two numbers',
      });

      expect(testResult.success).toBe(true);
      expect(testResult.code).toContain('describe');
      expect(testResult.code).toContain('add');
    });
  });

  describe('Command-E2ERunner 集成', () => {
    it('应该执行命令并运行E2E测试', async () => {
      const { createCommandService } = require('../../src/services/command.service');
      const { createE2ERunnerService } = require('../../src/services/e2e-runner.service');

      const command = createCommandService();
      const e2e = createE2ERunnerService();

      // 执行简单命令
      const cmdResult = await command.execute('echo test');

      expect(cmdResult.success).toBe(true);

      // 运行E2E测试套件
      const e2eResult = await e2e.runSuite({
        name: 'smoke',
        tests: ['login', 'navigation'],
      });

      expect(e2eResult.success).toBe(true);
    });
  });
});