/**
 * 项目配置服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('ProjectConfigService', () => {
  describe('实例创建', () => {
    it('应该创建项目配置服务实例', () => {
      const { createProjectConfigService } = require('../../src/services/project-config.service');
      const config = createProjectConfigService();

      expect(config).toBeDefined();
    });
  });

  describe('项目检测', () => {
    it('应该检测项目语言', async () => {
      const { createProjectConfigService } = require('../../src/services/project-config.service');
      const config = createProjectConfigService();

      const result = await config.detect('/home/mckay/ai-coding');

      expect(result.language).toBe('typescript');
    });

    it('应该检测包管理器', async () => {
      const { createProjectConfigService } = require('../../src/services/project-config.service');
      const config = createProjectConfigService();

      const result = await config.detect('/home/mckay/ai-coding');

      expect(result.packageManager).toBeDefined();
    });

    it('应该检测测试运行器', async () => {
      const { createProjectConfigService } = require('../../src/services/project-config.service');
      const config = createProjectConfigService();

      const result = await config.detect('/home/mckay/ai-coding');

      expect(result.testRunner).toBeDefined();
    });

    it('应该检测框架', async () => {
      const { createProjectConfigService } = require('../../src/services/project-config.service');
      const config = createProjectConfigService();

      const result = await config.detect('/home/mckay/ai-coding');

      expect(result.framework).toBeDefined();
    });
  });

  describe('配置获取', () => {
    it('应该获取完整项目配置', async () => {
      const { createProjectConfigService } = require('../../src/services/project-config.service');
      const config = createProjectConfigService();

      const result = await config.getConfig('/home/mckay/ai-coding');

      expect(result.language).toBeDefined();
      expect(result.paths).toBeDefined();
      expect(result.commands).toBeDefined();
    });

    it('应该返回工具配置', async () => {
      const { createProjectConfigService } = require('../../src/services/project-config.service');
      const config = createProjectConfigService();

      const result = await config.getConfig('/home/mckay/ai-coding');

      expect(result.tools).toBeDefined();
      expect(result.tools.linter).toBeDefined();
      expect(result.tools.formatter).toBeDefined();
    });

    it('应该返回质量门禁配置', async () => {
      const { createProjectConfigService } = require('../../src/services/project-config.service');
      const config = createProjectConfigService();

      const result = await config.getConfig('/home/mckay/ai-coding');

      expect(result.gates).toBeDefined();
      expect(result.gates.coverage).toBeDefined();
    });
  });
});