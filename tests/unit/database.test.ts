/**
 * Database 单元测试
 *
 * 严格 TDD：一次一个测试
 */

import { Database } from '../../src/db/database';

// Mock mysql2/promise
jest.mock('mysql2/promise', () => ({
  createPool: jest.fn(),
}));

describe('Database', () => {
  let database: Database;
  let mockPool: { getConnection: jest.Mock; end: jest.Mock; ping: jest.Mock };

  beforeEach(() => {
    mockPool = {
      getConnection: jest.fn(),
      end: jest.fn(),
      ping: jest.fn(),
    };

    const mysql = require('mysql2/promise');
    mysql.createPool.mockReturnValue(mockPool);

    database = new Database({
      host: 'localhost',
      port: 3306,
      database: 'test_db',
      user: 'test_user',
      password: 'test_pass',
      poolMin: 2,
      poolMax: 10,
    });
  });

  afterEach(async () => {
    // Reset singleton
    (Database as unknown as { instance: Database | null }).instance = null;
  });

  describe('getInstance', () => {
    it('应该返回单例实例', () => {
      const instance1 = Database.getInstance();
      const instance2 = Database.getInstance();

      expect(instance1).toBe(instance2);
    });
  });

  describe('connect', () => {
    it('应该创建连接池', async () => {
      const mockConnection = {
        ping: jest.fn(),
        release: jest.fn(),
      };
      mockPool.getConnection.mockResolvedValue(mockConnection);

      await database.connect();

      expect(mockPool.getConnection).toHaveBeenCalled();
      expect(mockConnection.ping).toHaveBeenCalled();
      expect(mockConnection.release).toHaveBeenCalled();
    });
  });

  describe('disconnect', () => {
    it('应该关闭连接池', async () => {
      const mockConnection = {
        ping: jest.fn(),
        release: jest.fn(),
      };
      mockPool.getConnection.mockResolvedValue(mockConnection);

      await database.connect();
      await database.disconnect();

      expect(mockPool.end).toHaveBeenCalled();
    });
  });

  describe('close', () => {
    it('应该等同于 disconnect', async () => {
      const mockConnection = {
        ping: jest.fn(),
        release: jest.fn(),
      };
      mockPool.getConnection.mockResolvedValue(mockConnection);

      await database.connect();
      await database.close();

      expect(mockPool.end).toHaveBeenCalled();
    });
  });
});