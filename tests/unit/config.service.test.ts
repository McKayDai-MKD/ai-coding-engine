/**
 * ConfigService 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('ConfigService', () => {
  describe('实例创建', () => {
    it('应该创建 ConfigService 实例', () => {
      const { createConfigService } = require('../../src/services/config.service');
      const config = createConfigService();

      expect(config).toBeDefined();
    });
  });

  describe('配置读取', () => {
    it('应该读取配置值', () => {
      const { createConfigService } = require('../../src/services/config.service');
      const config = createConfigService();

      config.set('app.port', 3000);
      config.set('app.host', 'localhost');

      expect(config.get('app.port')).toBe(3000);
      expect(config.get('app.host')).toBe('localhost');
    });

    it('应该返回默认值', () => {
      const { createConfigService } = require('../../src/services/config.service');
      const config = createConfigService();

      expect(config.get('nonexistent', 'default')).toBe('default');
    });
  });

  describe('配置验证', () => {
    it('应该验证配置', () => {
      const { createConfigService } = require('../../src/services/config.service');
      const config = createConfigService();

      config.set('port', 3000);

      const result = config.validate({
        port: { type: 'number', required: true },
      });

      expect(result.valid).toBe(true);
    });

    it('应该检测缺失的必需配置', () => {
      const { createConfigService } = require('../../src/services/config.service');
      const config = createConfigService();

      const result = config.validate({
        missing: { type: 'string', required: true },
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('missing is required');
    });
  });

  describe('环境变量加载', () => {
    it('应该从环境变量加载配置', () => {
      const { createConfigService } = require('../../src/services/config.service');
      const config = createConfigService();

      process.env.TEST_VALUE = 'from-env';
      config.loadFromEnv('TEST_', 'test');

      expect(config.get('test.value')).toBe('from-env');

      delete process.env.TEST_VALUE;
    });
  });

  describe('配置合并', () => {
    it('应该合并配置对象', () => {
      const { createConfigService } = require('../../src/services/config.service');
      const config = createConfigService();

      config.set('app', { port: 3000 });
      config.merge({ app: { host: 'localhost' } });

      const appConfig = config.get('app');
      expect(appConfig.port).toBe(3000);
      expect(appConfig.host).toBe('localhost');
    });
  });

  describe('配置监听', () => {
    it('应该监听配置变化', () => {
      const { createConfigService } = require('../../src/services/config.service');
      const config = createConfigService();

      let changed = false;
      config.onChange('app.port', () => {
        changed = true;
      });

      config.set('app.port', 4000);
      expect(changed).toBe(true);
    });
  });
});