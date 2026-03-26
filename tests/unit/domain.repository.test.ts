/**
 * DomainRepository 单元测试
 *
 * 严格 TDD：一次一个测试
 */

import { DomainRepository } from '../../src/db/repositories/domain.repository';
import type { Database } from '../../src/db/database';

describe('DomainRepository', () => {
  let repository: DomainRepository;
  let mockDb: jest.Mocked<Database>;

  const mockDomainRow = {
    id: 'DOMAIN-TEST123',
    task_id: 'TASK-001',
    name: 'Test Domain',
    description: 'Test description',
    status: 'pending',
    passes: 0,
    health_score: 0,
    coverage: null,
    complexity: null,
    source_files: '[]',
    test_files: '[]',
    doc_files: '[]',
    blockers: '[]',
    created_at: new Date(),
    updated_at: new Date(),
    last_scan_at: null,
  };

  beforeEach(() => {
    mockDb = {
      insert: jest.fn(),
      update: jest.fn(),
      query: jest.fn(),
      queryOne: jest.fn(),
      findAll: jest.fn(),
      count: jest.fn(),
      findById: jest.fn(),
    } as unknown as jest.Mocked<Database>;

    repository = new DomainRepository(mockDb);
  });

  describe('create', () => {
    it('应该创建域', async () => {
      mockDb.insert.mockResolvedValue(undefined);
      mockDb.findById.mockResolvedValue(mockDomainRow);

      const domain = await repository.create({
        taskId: 'TASK-001',
        name: 'Test Domain',
        description: 'Test description',
      });

      expect(mockDb.insert).toHaveBeenCalled();
      expect(domain.name).toBe('Test Domain');
    });
  });

  describe('update', () => {
    it('应该更新域状态', async () => {
      mockDb.update.mockResolvedValue(undefined);
      mockDb.findById.mockResolvedValue({
        ...mockDomainRow,
        status: 'completed',
      });

      const domain = await repository.update('DOMAIN-TEST123', { status: 'completed' });

      expect(mockDb.update).toHaveBeenCalled();
      expect(domain?.status).toBe('completed');
    });
  });

  describe('findByTaskId', () => {
    it('应该返回任务的所有域', async () => {
      mockDb.findAll.mockResolvedValue([
        { ...mockDomainRow, id: 'DOMAIN-1', name: 'Domain 1' },
        { ...mockDomainRow, id: 'DOMAIN-2', name: 'Domain 2' },
      ]);

      const domains = await repository.findByTaskId('TASK-001');

      expect(mockDb.findAll).toHaveBeenCalledWith('domains', {
        where: 'task_id = ?',
        params: ['TASK-001'],
        orderBy: 'created_at ASC',
      });
      expect(domains).toHaveLength(2);
    });
  });

  describe('findByStatus', () => {
    it('应该返回指定状态的域', async () => {
      mockDb.findAll.mockResolvedValue([
        { ...mockDomainRow, id: 'DOMAIN-1', status: 'blocked' },
      ]);

      const domains = await repository.findByStatus('blocked');

      expect(mockDb.findAll).toHaveBeenCalledWith('domains', {
        where: 'status = ?',
        params: ['blocked'],
        orderBy: 'updated_at DESC',
      });
      expect(domains).toHaveLength(1);
    });
  });

  describe('getBlockedDomains', () => {
    it('应该返回阻塞状态的域', async () => {
      mockDb.findAll.mockResolvedValue([
        { ...mockDomainRow, id: 'DOMAIN-1', status: 'blocked' },
      ]);

      const domains = await repository.getBlockedDomains();

      expect(domains).toHaveLength(1);
    });
  });

  describe('getStatistics', () => {
    it('应该返回域统计', async () => {
      mockDb.query.mockResolvedValue([
        { status: 'pending', count: 5 },
        { status: 'done', count: 3 },
      ]);
      mockDb.queryOne.mockResolvedValue({ avg: 75.5 });

      const stats = await repository.getStatistics();

      expect(stats.total).toBe(8);
      expect(stats.byStatus.pending).toBe(5);
      expect(stats.byStatus.done).toBe(3);
      expect(stats.averageHealth).toBe(75.5);
    });
  });
});