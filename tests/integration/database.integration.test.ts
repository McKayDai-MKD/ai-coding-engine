/**
 * Database 集成测试
 *
 * 测试数据库操作
 */

describe('Database Integration', () => {
  describe('Database 连接', () => {
    it('应该获取数据库实例', () => {
      const { Database } = require('../../src/db/database');
      const db = Database.getInstance();

      expect(db).toBeDefined();
    });

    it('应该是单例模式', () => {
      const { Database } = require('../../src/db/database');
      const db1 = Database.getInstance();
      const db2 = Database.getInstance();

      expect(db1).toBe(db2);
    });
  });

  describe('Repository 操作', () => {
    it('应该获取 TaskRepository', () => {
      const { TaskRepository } = require('../../src/db/repositories/task.repository');
      const repo = new TaskRepository();

      expect(repo).toBeDefined();
    });

    it('应该获取 DomainRepository', () => {
      const { DomainRepository } = require('../../src/db/repositories/domain.repository');
      const repo = new DomainRepository();

      expect(repo).toBeDefined();
    });
  });
});