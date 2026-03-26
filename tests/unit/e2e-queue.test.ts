/**
 * E2E Queue Service - E2E 任务队列测试
 *
 * TDD: 测试设计文档中定义的 E2E 远程执行架构
 *
 * 设计文档 (design/architecture/Detailed-Design.md:418-577):
 * - E2E 任务队列
 * - E2E Runner 远程执行
 * - 结果写入
 */

import { E2EQueueService, E2ETask, E2ETaskStatus, E2EResult } from '../../src/services/e2e-queue.service';

describe('E2E Queue', () => {
  let service: E2EQueueService;

  beforeEach(() => {
    service = new E2EQueueService();
  });

  // ============================================
  // 测试 1: 任务入队
  // ============================================
  describe('任务入队', () => {
    it('Builder 完成后应创建 E2E 任务', async () => {
      const task = await service.enqueue({
        domainId: 'DOMAIN-001',
        triggeredBy: 'builder',
        priority: 1,
      });

      expect(task.id).toBeDefined();
      expect(task.status).toBe('pending');
      expect(task.domainId).toBe('DOMAIN-001');
    });

    it('任务应包含 domain ID 和优先级', async () => {
      const task = await service.enqueue({
        domainId: 'DOMAIN-002',
        triggeredBy: 'builder',
        priority: 2,
      });

      expect(task.domainId).toBe('DOMAIN-002');
      expect(task.priority).toBe(2);
    });

    it('高优先级任务应排在队列前面', async () => {
      await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 2 });
      await service.enqueue({ domainId: 'DOMAIN-002', triggeredBy: 'builder', priority: 1 });
      await service.enqueue({ domainId: 'DOMAIN-003', triggeredBy: 'builder', priority: 3 });

      const pending = await service.getPendingTasks();

      expect(pending[0].priority).toBe(1); // 最高优先级在前
      expect(pending[1].priority).toBe(2);
      expect(pending[2].priority).toBe(3);
    });

    it('同一 domain 不应重复入队', async () => {
      await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });

      const result = await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });

      // 应返回已存在的任务，而不是创建新的
      const pending = await service.getPendingTasks();
      expect(pending.length).toBe(1);
    });
  });

  // ============================================
  // 测试 2: 任务出队
  // ============================================
  describe('任务出队', () => {
    it('Runner 应能拉取 pending 任务', async () => {
      await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });

      const task = await service.dequeue({ runnerId: 'runner-01' });

      expect(task).toBeDefined();
      expect(task?.status).toBe('running');
      expect(task?.runnerId).toBe('runner-01');
    });

    it('任务状态应变更为 running', async () => {
      await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });

      await service.dequeue({ runnerId: 'runner-01' });

      const running = await service.getRunningTasks();
      expect(running.length).toBe(1);
      expect(running[0].status).toBe('running');
    });

    it('无 pending 任务时应返回 null', async () => {
      const task = await service.dequeue({ runnerId: 'runner-01' });

      expect(task).toBeNull();
    });

    it('应记录开始时间', async () => {
      await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });

      const task = await service.dequeue({ runnerId: 'runner-01' });

      expect(task?.startedAt).toBeDefined();
    });
  });

  // ============================================
  // 测试 3: 结果写入
  // ============================================
  describe('结果写入', () => {
    it('应记录测试结果', async () => {
      const task = await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.dequeue({ runnerId: 'runner-01' });

      const result = await service.reportResult({
        taskId: task.id,
        runnerId: 'runner-01',
        status: 'passed',
        summary: { total: 10, passed: 10, failed: 0, skipped: 0 },
      });

      expect(result.success).toBe(true);
      expect(result.status).toBe('passed');
    });

    it('应包含错误分析（失败时）', async () => {
      const task = await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.dequeue({ runnerId: 'runner-01' });

      const result = await service.reportResult({
        taskId: task.id,
        runnerId: 'runner-01',
        status: 'failed',
        summary: { total: 10, passed: 8, failed: 2, skipped: 0 },
        failures: [
          { test: '用户登录', error: 'AssertionError: Expected 200', file: 'login.test.ts', line: 45 },
        ],
      });

      expect(result.success).toBe(true);
      expect(result.status).toBe('failed');
      expect(result.failures).toBeDefined();
      expect(result.failures?.length).toBe(1);
    });

    it('应记录执行时间', async () => {
      const task = await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.dequeue({ runnerId: 'runner-01' });

      // 稍微等待确保有时间差
      await new Promise(resolve => setTimeout(resolve, 1));

      const result = await service.reportResult({
        taskId: task.id,
        runnerId: 'runner-01',
        status: 'passed',
        summary: { total: 10, passed: 10, failed: 0, skipped: 0 },
      });

      expect(result.duration).toBeGreaterThanOrEqual(0);
    });

    it('任务状态应变更为 completed', async () => {
      const task = await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.dequeue({ runnerId: 'runner-01' });

      await service.reportResult({
        taskId: task.id,
        runnerId: 'runner-01',
        status: 'passed',
        summary: { total: 10, passed: 10, failed: 0, skipped: 0 },
      });

      const completed = await service.getCompletedTasks();
      expect(completed.length).toBe(1);
      expect(completed[0].status).toBe('passed');
    });
  });

  // ============================================
  // 测试 4: 任务查询
  // ============================================
  describe('任务查询', () => {
    it('应能按 domain 查询任务', async () => {
      await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.enqueue({ domainId: 'DOMAIN-002', triggeredBy: 'builder', priority: 1 });

      const task = await service.getByDomainId('DOMAIN-001');

      expect(task).toBeDefined();
      expect(task?.domainId).toBe('DOMAIN-001');
    });

    it('应能获取所有 pending 任务', async () => {
      await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.enqueue({ domainId: 'DOMAIN-002', triggeredBy: 'builder', priority: 1 });

      const pending = await service.getPendingTasks();

      expect(pending.length).toBe(2);
    });

    it('应能获取所有 running 任务', async () => {
      await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.dequeue({ runnerId: 'runner-01' });

      const running = await service.getRunningTasks();

      expect(running.length).toBe(1);
    });

    it('应能获取所有已完成任务', async () => {
      const task = await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.dequeue({ runnerId: 'runner-01' });
      await service.reportResult({
        taskId: task.id,
        runnerId: 'runner-01',
        status: 'passed',
        summary: { total: 10, passed: 10, failed: 0, skipped: 0 },
      });

      const completed = await service.getCompletedTasks();

      expect(completed.length).toBe(1);
    });
  });

  // ============================================
  // 测试 5: Runner 管理
  // ============================================
  describe('Runner 管理', () => {
    it('应能注册 Runner', async () => {
      const runner = await service.registerRunner({
        id: 'runner-01',
        url: 'http://192.168.1.100:3000',
        capabilities: ['playwright', 'chrome'],
        maxConcurrency: 3,
      });

      expect(runner.id).toBe('runner-01');
      expect(runner.status).toBe('idle');
    });

    it('应能获取空闲 Runner', async () => {
      await service.registerRunner({
        id: 'runner-01',
        url: 'http://192.168.1.100:3000',
        capabilities: ['playwright', 'chrome'],
        maxConcurrency: 3,
      });

      const idle = await service.getIdleRunners();

      expect(idle.length).toBe(1);
    });

    it('忙碌 Runner 不应被分配任务', async () => {
      await service.registerRunner({
        id: 'runner-01',
        url: 'http://192.168.1.100:3000',
        capabilities: ['playwright', 'chrome'],
        maxConcurrency: 1,
      });

      await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.dequeue({ runnerId: 'runner-01' }); // 占用 runner

      await service.enqueue({ domainId: 'DOMAIN-002', triggeredBy: 'builder', priority: 1 });

      const idle = await service.getIdleRunners();
      expect(idle.length).toBe(0);
    });
  });

  // ============================================
  // 测试 6: 超时处理
  // ============================================
  describe('超时处理', () => {
    it('运行超时的任务应被标记为 timeout', async () => {
      const task = await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.dequeue({ runnerId: 'runner-01' });

      // 使用很小的超时值来触发超时
      // 由于任务刚刚开始，设置 0ms 超时会立即触发
      const timeoutResult = await service.checkTimeouts({
        timeoutMs: 0, // 0 毫秒超时 - 任何正在运行的任务都会超时
      });

      expect(timeoutResult.timedOut.length).toBe(1);
      expect(timeoutResult.timedOut[0].status).toBe('timeout');
    });

    it('未超时的任务不应被标记', async () => {
      await service.enqueue({ domainId: 'DOMAIN-001', triggeredBy: 'builder', priority: 1 });
      await service.dequeue({ runnerId: 'runner-01' });

      // 使用很大的超时值
      const timeoutResult = await service.checkTimeouts({
        timeoutMs: 24 * 60 * 60 * 1000, // 24 小时
      });

      expect(timeoutResult.timedOut.length).toBe(0);
    });
  });
});