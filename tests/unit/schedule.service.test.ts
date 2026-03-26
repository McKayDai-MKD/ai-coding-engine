/**
 * Schedule Service 测试
 *
 * 严格 TDD：一次一个测试
 */

import { ScheduleService, ScheduleJob, ScheduleOptions } from '../../src/services/schedule.service';

describe('ScheduleService', () => {
  let service: ScheduleService;

  beforeEach(() => {
    service = new ScheduleService();
  });

  afterEach(() => {
    service.stopAll();
  });

  describe('实例创建', () => {
    it('应该创建 ScheduleService 实例', () => {
      expect(service).toBeDefined();
    });
  });

  describe('调度任务', () => {
    it('应该创建一次性任务', async () => {
      const job = await service.schedule({
        name: 'test-job',
        type: 'once',
        delay: 1000,
        handler: jest.fn(),
      });

      expect(job.id).toBeDefined();
      expect(job.name).toBe('test-job');
      expect(job.status).toBe('scheduled');
    });

    it('应该创建周期性任务', async () => {
      const job = await service.schedule({
        name: 'recurring-job',
        type: 'interval',
        interval: 5000,
        handler: jest.fn(),
      });

      expect(job.type).toBe('interval');
      expect(job.status).toBe('scheduled');
    });

    it('应该创建 cron 任务', async () => {
      const job = await service.schedule({
        name: 'cron-job',
        type: 'cron',
        cron: '0 9 * * *',
        handler: jest.fn(),
      });

      expect(job.type).toBe('cron');
    });

    it('应该拒绝重复的任务名称', async () => {
      await service.schedule({
        name: 'duplicate-job',
        type: 'once',
        delay: 1000,
        handler: jest.fn(),
      });

      await expect(service.schedule({
        name: 'duplicate-job',
        type: 'once',
        delay: 1000,
        handler: jest.fn(),
      })).rejects.toThrow('already exists');
    });
  });

  describe('取消任务', () => {
    it('应该取消任务', async () => {
      const job = await service.schedule({
        name: 'cancel-job',
        type: 'once',
        delay: 60000,
        handler: jest.fn(),
      });

      const cancelled = await service.cancel(job.id);

      expect(cancelled).toBe(true);
      expect((await service.get(job.id))?.status).toBe('cancelled');
    });

    it('应该返回 false 如果任务不存在', async () => {
      const cancelled = await service.cancel('nonexistent');

      expect(cancelled).toBe(false);
    });
  });

  describe('暂停和恢复任务', () => {
    let jobId: string;

    beforeEach(async () => {
      const job = await service.schedule({
        name: 'pause-job',
        type: 'interval',
        interval: 1000,
        handler: jest.fn(),
      });
      jobId = job.id;
    });

    it('应该暂停任务', async () => {
      const paused = await service.pause(jobId);

      expect(paused).toBe(true);
      expect((await service.get(jobId))?.status).toBe('paused');
    });

    it('应该恢复任务', async () => {
      await service.pause(jobId);
      const resumed = await service.resume(jobId);

      expect(resumed).toBe(true);
      expect((await service.get(jobId))?.status).toBe('scheduled');
    });
  });

  describe('获取任务', () => {
    it('应该获取任务详情', async () => {
      const created = await service.schedule({
        name: 'get-job',
        type: 'once',
        delay: 1000,
        handler: jest.fn(),
      });

      const job = await service.get(created.id);

      expect(job).toBeDefined();
      expect(job?.name).toBe('get-job');
    });

    it('应该返回 null 如果不存在', async () => {
      const job = await service.get('nonexistent');

      expect(job).toBeNull();
    });
  });

  describe('列出任务', () => {
    beforeEach(async () => {
      await service.schedule({ name: 'job-1', type: 'once', delay: 1000, handler: jest.fn() });
      await service.schedule({ name: 'job-2', type: 'interval', interval: 5000, handler: jest.fn() });
      await service.schedule({ name: 'job-3', type: 'cron', cron: '* * * * *', handler: jest.fn() });
    });

    it('应该列出所有任务', async () => {
      const jobs = await service.list();

      expect(jobs).toHaveLength(3);
    });

    it('应该按类型过滤', async () => {
      const jobs = await service.list({ type: 'once' });

      expect(jobs).toHaveLength(1);
      expect(jobs[0].type).toBe('once');
    });

    it('应该按状态过滤', async () => {
      await service.pause((await service.list())[0].id);
      const jobs = await service.list({ status: 'paused' });

      expect(jobs).toHaveLength(1);
    });
  });

  describe('停止所有任务', () => {
    beforeEach(async () => {
      await service.schedule({ name: 'stop-1', type: 'interval', interval: 1000, handler: jest.fn() });
      await service.schedule({ name: 'stop-2', type: 'interval', interval: 1000, handler: jest.fn() });
    });

    it('应该停止所有任务', async () => {
      service.stopAll();

      const jobs = await service.list({ status: 'scheduled' });
      expect(jobs).toHaveLength(0);
    });
  });

  describe('执行任务', () => {
    it('应该执行一次性任务', async () => {
      const handler = jest.fn();
      await service.schedule({
        name: 'execute-once',
        type: 'once',
        delay: 10,
        handler,
      });

      // 等待执行
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(handler).toHaveBeenCalled();
    });

    it('应该更新任务状态为 completed', async () => {
      const job = await service.schedule({
        name: 'complete-job',
        type: 'once',
        delay: 10,
        handler: jest.fn(),
      });

      await new Promise(resolve => setTimeout(resolve, 50));

      const updated = await service.get(job.id);
      expect(updated?.status).toBe('completed');
    });
  });
});