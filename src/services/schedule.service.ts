/**
 * Schedule Service - 任务调度服务
 *
 * 支持一次性、周期性、cron 任务调度
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * 任务类型
 */
export type ScheduleType = 'once' | 'interval' | 'cron';

/**
 * 任务状态
 */
export type ScheduleStatus = 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled';

/**
 * 任务处理器
 */
export type ScheduleHandler = () => void | Promise<void>;

/**
 * 调度选项
 */
export interface ScheduleOptions {
  name: string;
  type: ScheduleType;
  delay?: number;
  interval?: number;
  cron?: string;
  handler: ScheduleHandler;
}

/**
 * 调度任务
 */
export interface ScheduleJob {
  id: string;
  name: string;
  type: ScheduleType;
  status: ScheduleStatus;
  delay?: number;
  interval?: number;
  cron?: string;
  nextRun?: string;
  lastRun?: string;
  createdAt: string;
}

/**
 * 内部任务记录
 */
interface JobRecord extends ScheduleJob {
  handler: ScheduleHandler;
  timerId?: ReturnType<typeof setTimeout>;
  intervalId?: ReturnType<typeof setInterval>;
}

/**
 * 查询选项
 */
interface ListOptions {
  type?: ScheduleType;
  status?: ScheduleStatus;
}

/**
 * Schedule Service
 */
export class ScheduleService {
  private jobs: Map<string, JobRecord> = new Map();
  private names: Set<string> = new Set();

  /**
   * 创建调度任务
   */
  async schedule(options: ScheduleOptions): Promise<ScheduleJob> {
    if (this.names.has(options.name)) {
      throw new Error(`Job '${options.name}' already exists`);
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    const job: JobRecord = {
      id,
      name: options.name,
      type: options.type,
      status: 'scheduled',
      delay: options.delay,
      interval: options.interval,
      cron: options.cron,
      handler: options.handler,
      createdAt: now,
    };

    // 设置定时器
    this.setupTimer(job);

    this.jobs.set(id, job);
    this.names.add(options.name);

    // 返回不含 handler 的副本
    return this.toJob(job);
  }

  /**
   * 取消任务
   */
  async cancel(id: string): Promise<boolean> {
    const job = this.jobs.get(id);

    if (!job) {
      return false;
    }

    this.clearTimer(job);
    job.status = 'cancelled';
    this.names.delete(job.name);

    return true;
  }

  /**
   * 暂停任务
   */
  async pause(id: string): Promise<boolean> {
    const job = this.jobs.get(id);

    if (!job) {
      return false;
    }

    this.clearTimer(job);
    job.status = 'paused';

    return true;
  }

  /**
   * 恢复任务
   */
  async resume(id: string): Promise<boolean> {
    const job = this.jobs.get(id);

    if (!job || job.status !== 'paused') {
      return false;
    }

    job.status = 'scheduled';
    this.setupTimer(job);

    return true;
  }

  /**
   * 获取任务
   */
  async get(id: string): Promise<ScheduleJob | null> {
    const job = this.jobs.get(id);
    return job ? this.toJob(job) : null;
  }

  /**
   * 列出任务
   */
  async list(options?: ListOptions): Promise<ScheduleJob[]> {
    let jobs = Array.from(this.jobs.values());

    if (options?.type) {
      jobs = jobs.filter(j => j.type === options.type);
    }
    if (options?.status) {
      jobs = jobs.filter(j => j.status === options.status);
    }

    return jobs.map(j => this.toJob(j));
  }

  /**
   * 停止所有任务
   */
  stopAll(): void {
    for (const job of this.jobs.values()) {
      this.clearTimer(job);
      job.status = 'cancelled';
    }
    this.names.clear();
  }

  /**
   * 设置定时器
   */
  private setupTimer(job: JobRecord): void {
    const execute = async () => {
      try {
        job.status = 'running';
        job.lastRun = new Date().toISOString();
        await job.handler();

        if (job.type === 'once') {
          job.status = 'completed';
        } else {
          job.status = 'scheduled';
          job.nextRun = this.calculateNextRun(job);
        }
      } catch (error) {
        console.error(`[Schedule] Job ${job.name} failed:`, error);
        job.status = 'scheduled';
      }
    };

    if (job.type === 'once' && job.delay) {
      job.timerId = setTimeout(execute, job.delay);
      job.nextRun = new Date(Date.now() + job.delay).toISOString();
    } else if (job.type === 'interval' && job.interval) {
      job.intervalId = setInterval(execute, job.interval);
      job.nextRun = new Date(Date.now() + job.interval).toISOString();
    } else if (job.type === 'cron') {
      // 简化版 cron：仅设置下一次运行时间
      job.nextRun = new Date(Date.now() + 60000).toISOString();
    }
  }

  /**
   * 清除定时器
   */
  private clearTimer(job: JobRecord): void {
    if (job.timerId) {
      clearTimeout(job.timerId);
    }
    if (job.intervalId) {
      clearInterval(job.intervalId);
    }
  }

  /**
   * 计算下一次运行时间
   */
  private calculateNextRun(job: JobRecord): string {
    if (job.type === 'interval' && job.interval) {
      return new Date(Date.now() + job.interval).toISOString();
    }
    return new Date(Date.now() + 60000).toISOString();
  }

  /**
   * 转换为公开的任务结构
   */
  private toJob(job: JobRecord): ScheduleJob {
    return {
      id: job.id,
      name: job.name,
      type: job.type,
      status: job.status,
      delay: job.delay,
      interval: job.interval,
      cron: job.cron,
      nextRun: job.nextRun,
      lastRun: job.lastRun,
      createdAt: job.createdAt,
    };
  }
}

/**
 * 工厂函数
 */
export function createScheduleService(): ScheduleService {
  return new ScheduleService();
}