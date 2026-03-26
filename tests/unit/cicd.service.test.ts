/**
 * CICDService 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('CICDService', () => {
  describe('实例创建', () => {
    it('应该创建 CICDService 实例', () => {
      const { createCICDService } = require('../../src/services/cicd.service');
      const cicd = createCICDService();

      expect(cicd).toBeDefined();
    });
  });

  describe('Pipeline 管理', () => {
    it('应该创建 Pipeline', async () => {
      const { createCICDService } = require('../../src/services/cicd.service');
      const cicd = createCICDService();

      const pipeline = await cicd.createPipeline({
        name: 'build-and-test',
        steps: ['install', 'build', 'test'],
        trigger: 'push',
      });

      expect(pipeline).toBeDefined();
      expect(pipeline.name).toBe('build-and-test');
      expect(pipeline.steps.length).toBe(3);
    });

    it('应该获取 Pipeline 状态', async () => {
      const { createCICDService } = require('../../src/services/cicd.service');
      const cicd = createCICDService();

      const created = await cicd.createPipeline({
        name: 'test-pipeline',
        steps: ['test'],
        trigger: 'manual',
      });

      const status = await cicd.getPipelineStatus(created.id);

      expect(status).toBeDefined();
      expect(status.status).toBe('idle');
    });
  });

  describe('Pipeline 执行', () => {
    it('应该执行 Pipeline', async () => {
      const { createCICDService } = require('../../src/services/cicd.service');
      const cicd = createCICDService();

      const pipeline = await cicd.createPipeline({
        name: 'test',
        steps: ['install', 'build'],
        trigger: 'manual',
      });

      const result = await cicd.runPipeline(pipeline.id);

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
    });

    it('应该取消 Pipeline 运行', async () => {
      const { createCICDService } = require('../../src/services/cicd.service');
      const cicd = createCICDService();

      const pipeline = await cicd.createPipeline({
        name: 'test',
        steps: ['sleep', 'build'],
        trigger: 'manual',
      });

      const run = await cicd.runPipeline(pipeline.id);
      const cancelled = await cicd.cancelRun(run.runId);

      expect(cancelled.success).toBe(true);
    });
  });

  describe('Webhook 管理', () => {
    it('应该创建 Webhook', async () => {
      const { createCICDService } = require('../../src/services/cicd.service');
      const cicd = createCICDService();

      const webhook = await cicd.createWebhook({
        name: 'github-push',
        events: ['push'],
        url: 'https://example.com/webhook',
      });

      expect(webhook).toBeDefined();
      expect(webhook.name).toBe('github-push');
    });

    it('应该触发 Webhook', async () => {
      const { createCICDService } = require('../../src/services/cicd.service');
      const cicd = createCICDService();

      const webhook = await cicd.createWebhook({
        name: 'test-webhook',
        events: ['push'],
        url: 'https://example.com/webhook',
      });

      const result = await cicd.triggerWebhook(webhook.id, {
        event: 'push',
        data: { branch: 'main' },
      });

      expect(result.triggered).toBe(true);
    });
  });

  describe('构建历史', () => {
    it('应该获取构建历史', async () => {
      const { createCICDService } = require('../../src/services/cicd.service');
      const cicd = createCICDService();

      const pipeline = await cicd.createPipeline({
        name: 'test',
        steps: ['build'],
        trigger: 'manual',
      });

      await cicd.runPipeline(pipeline.id);

      const history = await cicd.getBuildHistory(pipeline.id);

      expect(history).toBeDefined();
      expect(history.length).toBeGreaterThan(0);
    });
  });
});