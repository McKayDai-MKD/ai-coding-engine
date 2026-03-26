/**
 * AuthService 认证服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('AuthService', () => {
  describe('实例创建', () => {
    it('应该创建 AuthService 实例', () => {
      const { createAuthService } = require('../../src/services/auth.service');
      const auth = createAuthService();

      expect(auth).toBeDefined();
    });
  });

  describe('API Key 管理', () => {
    it('应该生成 API Key', () => {
      const { createAuthService } = require('../../src/services/auth.service');
      const auth = createAuthService();

      const apiKey = auth.generateApiKey('user-1', ['read', 'write']);

      expect(apiKey).toBeDefined();
      expect(typeof apiKey).toBe('string');
      expect(apiKey.length).toBeGreaterThan(20);
    });
  });
});