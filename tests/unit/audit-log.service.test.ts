/**
 * Audit Log Service 测试
 *
 * 严格 TDD：一次一个测试
 */

import { AuditLogService, AuditEntry, AuditQuery } from '../../src/services/audit-log.service';

describe('AuditLogService', () => {
  let service: AuditLogService;

  beforeEach(() => {
    service = new AuditLogService();
  });

  describe('实例创建', () => {
    it('应该创建 AuditLogService 实例', () => {
      expect(service).toBeDefined();
    });
  });

  describe('记录审计日志', () => {
    it('应该记录审计条目', async () => {
      const entry: AuditEntry = {
        action: 'user.login',
        userId: 'user-123',
        resource: 'session',
        resourceId: 'session-456',
        details: { ip: '192.168.1.1' },
      };

      const result = await service.log(entry);

      expect(result.id).toBeDefined();
      expect(result.action).toBe('user.login');
      expect(result.timestamp).toBeDefined();
    });

    it('应该自动添加时间戳', async () => {
      const entry: AuditEntry = {
        action: 'file.create',
        userId: 'user-123',
        resource: 'file',
        resourceId: 'file-789',
      };

      const result = await service.log(entry);

      expect(result.timestamp).toBeDefined();
      expect(new Date(result.timestamp)).toBeInstanceOf(Date);
    });

    it('应该生成唯一 ID', async () => {
      const entry1 = await service.log({ action: 'test', userId: '1', resource: 'test', resourceId: '1' });
      const entry2 = await service.log({ action: 'test', userId: '1', resource: 'test', resourceId: '2' });

      expect(entry1.id).not.toBe(entry2.id);
    });
  });

  describe('查询审计日志', () => {
    beforeEach(async () => {
      // 添加测试数据
      await service.log({ action: 'user.create', userId: 'admin', resource: 'user', resourceId: 'user-1' });
      await service.log({ action: 'user.update', userId: 'admin', resource: 'user', resourceId: 'user-1' });
      await service.log({ action: 'file.delete', userId: 'user-1', resource: 'file', resourceId: 'file-1' });
    });

    it('应该查询所有日志', async () => {
      const logs = await service.query({});

      expect(logs.items).toHaveLength(3);
      expect(logs.total).toBe(3);
    });

    it('应该按 action 过滤', async () => {
      const logs = await service.query({ action: 'user.create' });

      expect(logs.items).toHaveLength(1);
      expect(logs.items[0].action).toBe('user.create');
    });

    it('应该按 userId 过滤', async () => {
      const logs = await service.query({ userId: 'user-1' });

      expect(logs.items).toHaveLength(1);
      expect(logs.items[0].userId).toBe('user-1');
    });

    it('应该按 resource 过滤', async () => {
      const logs = await service.query({ resource: 'user' });

      expect(logs.items).toHaveLength(2);
    });

    it('应该支持分页', async () => {
      const page1 = await service.query({ limit: 2, offset: 0 });
      const page2 = await service.query({ limit: 2, offset: 2 });

      expect(page1.items).toHaveLength(2);
      expect(page2.items).toHaveLength(1);
    });

    it('应该按时间倒序排列', async () => {
      const logs = await service.query({});

      // 最新记录在前
      const timestamps = logs.items.map(l => new Date(l.timestamp).getTime());
      expect(timestamps[0]).toBeGreaterThanOrEqual(timestamps[1]);
    });
  });

  describe('获取审计日志详情', () => {
    it('应该返回指定日志', async () => {
      const entry = await service.log({
        action: 'test.action',
        userId: 'user-1',
        resource: 'test',
        resourceId: 'test-1',
      });

      const found = await service.getById(entry.id);

      expect(found).toBeDefined();
      expect(found?.id).toBe(entry.id);
    });

    it('应该返回 null 如果不存在', async () => {
      const found = await service.getById('nonexistent-id');

      expect(found).toBeNull();
    });
  });

  describe('统计', () => {
    beforeEach(async () => {
      await service.log({ action: 'user.create', userId: 'admin', resource: 'user', resourceId: '1' });
      await service.log({ action: 'user.create', userId: 'admin', resource: 'user', resourceId: '2' });
      await service.log({ action: 'user.delete', userId: 'admin', resource: 'user', resourceId: '3' });
      await service.log({ action: 'file.create', userId: 'user-1', resource: 'file', resourceId: '1' });
    });

    it('应该返回按 action 分组的统计', async () => {
      const stats = await service.getStats();

      expect(stats['user.create']).toBe(2);
      expect(stats['user.delete']).toBe(1);
      expect(stats['file.create']).toBe(1);
    });
  });
});