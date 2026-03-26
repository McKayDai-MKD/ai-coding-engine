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
});