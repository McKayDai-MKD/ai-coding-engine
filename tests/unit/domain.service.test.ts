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

  describe('依赖管理', () => {
    it('应该添加域依赖', async () => {
      const { createDomainService } = require('../../src/services/domain.service');
      const domain = createDomainService();

      const domainA = await domain.create({
        name: '域A',
        description: '基础域',
        priority: 1,
      });

      const domainB = await domain.create({
        name: '域B',
        description: '依赖域A',
        priority: 2,
      });

      const result = await domain.addDependency(domainB.domainId, domainA.domainId);

      expect(result.success).toBe(true);

      const updated = await domain.get(domainB.domainId);
      expect(updated.domain.dependencies).toContain(domainA.domainId);
    });

    it('应该检查依赖是否全部完成', async () => {
      const { createDomainService } = require('../../src/services/domain.service');
      const domainService = createDomainService();

      const domainA = await domainService.create({
        name: '域A',
        description: '基础域',
        priority: 1,
      });

      const domainB = await domainService.create({
        name: '域B',
        description: '依赖域A',
        priority: 2,
      });
      await domainService.addDependency(domainB.domainId, domainA.domainId);

      // 域A未完成时，域B不可开始
      const canStart1 = await domainService.canStart(domainB.domainId);
      expect(canStart1).toBe(false);

      // 域A完成后，域B可开始
      await domainService.updateStatus(domainA.domainId, 'completed');
      const canStart2 = await domainService.canStart(domainB.domainId);
      expect(canStart2).toBe(true);
    });
  });

  describe('域列表', () => {
    it('应该获取下一个可开发的域', async () => {
      const { createDomainService } = require('../../src/services/domain.service');
      const domainService = createDomainService();

      await domainService.create({ name: '域A', description: '优先级1', priority: 1 });
      await domainService.create({ name: '域B', description: '优先级2', priority: 2 });

      const next = await domainService.getNextDomain();

      expect(next).toBeDefined();
      expect(next.name).toBe('域A'); // 优先级最高
    });

    it('应该返回域统计信息', async () => {
      const { createDomainService } = require('../../src/services/domain.service');
      const domainService = createDomainService();

      await domainService.create({ name: '域A', description: '优先级1', priority: 1 });
      const domainB = await domainService.create({ name: '域B', description: '优先级2', priority: 2 });
      await domainService.updateStatus(domainB.domainId, 'completed');

      const stats = domainService.getStats();

      expect(stats.total).toBe(2);
      expect(stats.pending).toBe(1);
      expect(stats.completed).toBe(1);
    });

    it('应该返回所有域列表', async () => {
      const { createDomainService } = require('../../src/services/domain.service');
      const domainService = createDomainService();

      await domainService.create({ name: '域A', description: '优先级1', priority: 1 });
      await domainService.create({ name: '域B', description: '优先级2', priority: 2 });

      const domains = domainService.getAll();

      expect(domains.length).toBe(2);
      expect(domains[0].name).toBe('域A'); // 按优先级排序
    });
  });
});