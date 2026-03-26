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

    it('应该验证 API Key', () => {
      const { createAuthService } = require('../../src/services/auth.service');
      const auth = createAuthService();

      const apiKey = auth.generateApiKey('user-1', ['read', 'write']);
      const result = auth.validateApiKey(apiKey);

      expect(result.valid).toBe(true);
      expect(result.userId).toBe('user-1');
      expect(result.permissions).toContain('read');
    });

    it('应该拒绝无效的 API Key', () => {
      const { createAuthService } = require('../../src/services/auth.service');
      const auth = createAuthService();

      const result = auth.validateApiKey('invalid-key');

      expect(result.valid).toBe(false);
    });

    it('应该撤销 API Key', () => {
      const { createAuthService } = require('../../src/services/auth.service');
      const auth = createAuthService();

      const apiKey = auth.generateApiKey('user-1', ['read']);
      auth.revokeApiKey(apiKey);

      const result = auth.validateApiKey(apiKey);
      expect(result.valid).toBe(false);
    });
  });

  describe('权限检查', () => {
    it('应该检查权限', () => {
      const { createAuthService } = require('../../src/services/auth.service');
      const auth = createAuthService();

      const apiKey = auth.generateApiKey('user-1', ['read', 'write']);

      expect(auth.hasPermission(apiKey, 'read')).toBe(true);
      expect(auth.hasPermission(apiKey, 'delete')).toBe(false);
    });
  });

  describe('JWT Token 管理', () => {
    it('应该生成 JWT Token', () => {
      const { createAuthService } = require('../../src/services/auth.service');
      const auth = createAuthService();

      const token = auth.generateToken({ userId: 'user-1', role: 'admin' });

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
    });

    it('应该验证 JWT Token', () => {
      const { createAuthService } = require('../../src/services/auth.service');
      const auth = createAuthService();

      const token = auth.generateToken({ userId: 'user-1', role: 'admin' });
      const result = auth.verifyToken(token);

      expect(result.valid).toBe(true);
      expect(result.userId).toBe('user-1');
      expect(result.role).toBe('admin');
    });

    it('应该拒绝无效的 Token', () => {
      const { createAuthService } = require('../../src/services/auth.service');
      const auth = createAuthService();

      const result = auth.verifyToken('invalid-token');

      expect(result.valid).toBe(false);
    });
  });
});