/**
 * 域服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('DomainService', () => {
  describe('实例创建', () => {
    it('应该创建域服务实例', () => {
      const { createDomainService } = require('../../src/services/domain.service');
      const domain = createDomainService();

      expect(domain).toBeDefined();
    });
  });
});