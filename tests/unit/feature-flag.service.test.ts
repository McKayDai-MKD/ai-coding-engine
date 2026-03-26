/**
 * Feature Flag Service 测试
 *
 * 严格 TDD：一次一个测试
 */

import { FeatureFlagService, FeatureFlag } from '../../src/services/feature-flag.service';

describe('FeatureFlagService', () => {
  let service: FeatureFlagService;

  beforeEach(() => {
    service = new FeatureFlagService();
  });

  describe('实例创建', () => {
    it('应该创建 FeatureFlagService 实例', () => {
      expect(service).toBeDefined();
    });
  });

  describe('创建特性开关', () => {
    it('应该创建特性开关', async () => {
      const flag: FeatureFlag = {
        key: 'new-ui',
        name: 'New UI',
        description: 'Enable new user interface',
        enabled: false,
      };

      const result = await service.create(flag);

      expect(result.key).toBe('new-ui');
      expect(result.enabled).toBe(false);
    });

    it('应该拒绝重复的 key', async () => {
      await service.create({
        key: 'test-feature',
        name: 'Test Feature',
        enabled: false,
      });

      await expect(service.create({
        key: 'test-feature',
        name: 'Another Feature',
        enabled: true,
      })).rejects.toThrow('already exists');
    });
  });

  describe('获取特性开关', () => {
    beforeEach(async () => {
      await service.create({
        key: 'dark-mode',
        name: 'Dark Mode',
        enabled: true,
      });
    });

    it('应该获取特性开关', async () => {
      const flag = await service.get('dark-mode');

      expect(flag).toBeDefined();
      expect(flag?.key).toBe('dark-mode');
    });

    it('应该返回 null 如果不存在', async () => {
      const flag = await service.get('nonexistent');

      expect(flag).toBeNull();
    });
  });

  describe('更新特性开关', () => {
    beforeEach(async () => {
      await service.create({
        key: 'beta-feature',
        name: 'Beta Feature',
        enabled: false,
      });
    });

    it('应该更新特性开关状态', async () => {
      const updated = await service.update('beta-feature', { enabled: true });

      expect(updated?.enabled).toBe(true);
    });

    it('应该更新特性开关名称', async () => {
      const updated = await service.update('beta-feature', { name: 'New Name' });

      expect(updated?.name).toBe('New Name');
    });

    it('应该返回 null 如果不存在', async () => {
      const updated = await service.update('nonexistent', { enabled: true });

      expect(updated).toBeNull();
    });
  });

  describe('删除特性开关', () => {
    beforeEach(async () => {
      await service.create({
        key: 'temp-feature',
        name: 'Temp Feature',
        enabled: false,
      });
    });

    it('应该删除特性开关', async () => {
      const deleted = await service.delete('temp-feature');

      expect(deleted).toBe(true);
      expect(await service.get('temp-feature')).toBeNull();
    });

    it('应该返回 false 如果不存在', async () => {
      const deleted = await service.delete('nonexistent');

      expect(deleted).toBe(false);
    });
  });

  describe('检查特性开关状态', () => {
    beforeEach(async () => {
      await service.create({
        key: 'enabled-feature',
        name: 'Enabled Feature',
        enabled: true,
      });
      await service.create({
        key: 'disabled-feature',
        name: 'Disabled Feature',
        enabled: false,
      });
    });

    it('应该返回 true 如果启用', async () => {
      const isEnabled = await service.isEnabled('enabled-feature');

      expect(isEnabled).toBe(true);
    });

    it('应该返回 false 如果禁用', async () => {
      const isEnabled = await service.isEnabled('disabled-feature');

      expect(isEnabled).toBe(false);
    });

    it('应该返回 false 如果不存在', async () => {
      const isEnabled = await service.isEnabled('nonexistent');

      expect(isEnabled).toBe(false);
    });
  });

  describe('列出特性开关', () => {
    beforeEach(async () => {
      await service.create({ key: 'feature-a', name: 'Feature A', enabled: true });
      await service.create({ key: 'feature-b', name: 'Feature B', enabled: false });
      await service.create({ key: 'feature-c', name: 'Feature C', enabled: true });
    });

    it('应该列出所有特性开关', async () => {
      const flags = await service.list();

      expect(flags).toHaveLength(3);
    });

    it('应该只列出启用的特性开关', async () => {
      const flags = await service.list({ enabled: true });

      expect(flags).toHaveLength(2);
    });

    it('应该只列出禁用的特性开关', async () => {
      const flags = await service.list({ enabled: false });

      expect(flags).toHaveLength(1);
    });
  });

  describe('批量操作', () => {
    beforeEach(async () => {
      await service.create({ key: 'batch-1', name: 'Batch 1', enabled: false });
      await service.create({ key: 'batch-2', name: 'Batch 2', enabled: false });
      await service.create({ key: 'batch-3', name: 'Batch 3', enabled: false });
    });

    it('应该批量启用特性开关', async () => {
      await service.enableAll(['batch-1', 'batch-2']);

      expect(await service.isEnabled('batch-1')).toBe(true);
      expect(await service.isEnabled('batch-2')).toBe(true);
      expect(await service.isEnabled('batch-3')).toBe(false);
    });

    it('应该批量禁用特性开关', async () => {
      await service.update('batch-1', { enabled: true });
      await service.update('batch-2', { enabled: true });

      await service.disableAll(['batch-1', 'batch-2']);

      expect(await service.isEnabled('batch-1')).toBe(false);
      expect(await service.isEnabled('batch-2')).toBe(false);
    });
  });
});