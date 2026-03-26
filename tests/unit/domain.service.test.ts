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

  describe('域创建', () => {
    it('应该创建新域', async () => {
      const { createDomainService } = require('../../src/services/domain.service');
      const domain = createDomainService();

      const result = await domain.create({
        name: '用户认证域',
        description: '处理用户登录、注册、登出',
        priority: 1,
      });

      expect(result.success).toBe(true);
      expect(result.domainId).toBeDefined();
    });
  });

  describe('域获取', () => {
    it('应该通过ID获取域', async () => {
      const { createDomainService } = require('../../src/services/domain.service');
      const domain = createDomainService();

      const created = await domain.create({
        name: '测试域',
        description: '测试描述',
        priority: 1,
      });

      const result = await domain.get(created.domainId);

      expect(result.success).toBe(true);
      expect(result.domain.name).toBe('测试域');
    });
  });

  describe('状态流转', () => {
    it('应该更新域状态', async () => {
      const { createDomainService } = require('../../src/services/domain.service');
      const domain = createDomainService();

      const created = await domain.create({
        name: '测试域',
        description: '测试描述',
        priority: 1,
      });

      const result = await domain.updateStatus(created.domainId, 'in_dev');

      expect(result.success).toBe(true);

      const updated = await domain.get(created.domainId);
      expect(updated.domain.status).toBe('in_dev');
    });
  });
});