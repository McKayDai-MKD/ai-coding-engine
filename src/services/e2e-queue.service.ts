/**
 * E2E Queue Service
 *
 * 实现 E2E 任务队列和远程执行架构
 *
 * 设计文档 (design/architecture/Detailed-Design.md:418-577):
 * - E2E 任务队列
 * - E2E Runner 远程执行
 * - 结果写入
 */

import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

const logger = createLogger('e2e-queue');

/**
 * E2E 任务状态
 */
export type E2ETaskStatus = 'pending' | 'running' | 'passed' | 'failed' | 'timeout';

/**
 * E2E 任务
 */
export interface E2ETask {
  id: string;
  domainId: string;
  triggeredBy: string;
  triggeredAt: string;
  priority: number;
  status: E2ETaskStatus;
  runnerId?: string;
  startedAt?: string;
  endedAt?: string;
  duration?: number;
}

/**
 * E2E 任务入队参数
 */
export interface EnqueueParams {
  domainId: string;
  triggeredBy: string;
  priority: number;
}

/**
 * E2E 任务出队参数
 */
export interface DequeueParams {
  runnerId: string;
}

/**
 * E2E 结果报告参数
 */
export interface ReportResultParams {
  taskId: string;
  runnerId: string;
  status: 'passed' | 'failed' | 'timeout';
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
  };
  failures?: Array<{
    test: string;
    error: string;
    file: string;
    line: number;
  }>;
}

/**
 * E2E 结果
 */
export interface E2EResult {
  success: boolean;
  taskId: string;
  status: E2ETaskStatus;
  summary?: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
  };
  failures?: Array<{
    test: string;
    error: string;
    file: string;
    line: number;
  }>;
  duration: number;
}

/**
 * E2E Runner
 */
export interface E2ERunner {
  id: string;
  url: string;
  status: 'idle' | 'busy' | 'offline';
  capabilities: string[];
  maxConcurrency: number;
  currentJobs: number;
}

/**
 * Runner 注册参数
 */
export interface RegisterRunnerParams {
  id: string;
  url: string;
  capabilities: string[];
  maxConcurrency: number;
}

/**
 * 超时检查结果
 */
export interface TimeoutCheckResult {
  timedOut: E2ETask[];
}

/**
 * E2E Queue Service 实现
 */
export class E2EQueueService {
  private pendingTasks: E2ETask[] = [];
  private runningTasks: E2ETask[] = [];
  private completedTasks: E2ETask[] = [];
  private results: Map<string, E2EResult> = new Map();
  private runners: Map<string, E2ERunner> = new Map();

  /**
   * 任务入队
   */
  async enqueue(params: EnqueueParams): Promise<E2ETask> {
    // 检查是否已存在同一 domain 的 pending 任务
    const existingTask = this.pendingTasks.find(t => t.domainId === params.domainId);
    if (existingTask) {
      logger.info('Task already exists for domain', { domainId: params.domainId });
      return existingTask;
    }

    const task: E2ETask = {
      id: `e2e-${uuidv4().substring(0, 8)}`,
      domainId: params.domainId,
      triggeredBy: params.triggeredBy,
      triggeredAt: new Date().toISOString(),
      priority: params.priority,
      status: 'pending',
    };

    this.pendingTasks.push(task);
    // 按优先级排序
    this.pendingTasks.sort((a, b) => a.priority - b.priority);

    logger.info('Task enqueued', { taskId: task.id, domainId: params.domainId });

    return task;
  }

  /**
   * 任务出队
   */
  async dequeue(params: DequeueParams): Promise<E2ETask | null> {
    if (this.pendingTasks.length === 0) {
      return null;
    }

    const task = this.pendingTasks.shift()!;
    task.status = 'running';
    task.runnerId = params.runnerId;
    task.startedAt = new Date().toISOString();

    this.runningTasks.push(task);

    // 更新 Runner 状态
    const runner = this.runners.get(params.runnerId);
    if (runner) {
      runner.currentJobs++;
      if (runner.currentJobs >= runner.maxConcurrency) {
        runner.status = 'busy';
      }
    }

    logger.info('Task dequeued', { taskId: task.id, runnerId: params.runnerId });

    return task;
  }

  /**
   * 报告结果
   */
  async reportResult(params: ReportResultParams): Promise<E2EResult> {
    const taskIndex = this.runningTasks.findIndex(t => t.id === params.taskId);
    if (taskIndex === -1) {
      throw new Error(`Task ${params.taskId} not found in running tasks`);
    }

    const task = this.runningTasks.splice(taskIndex, 1)[0];
    task.status = params.status;
    task.endedAt = new Date().toISOString();
    task.duration = new Date(task.endedAt).getTime() - new Date(task.startedAt!).getTime();

    this.completedTasks.push(task);

    // 记录结果
    const result: E2EResult = {
      success: true,
      taskId: params.taskId,
      status: params.status,
      summary: params.summary,
      failures: params.failures,
      duration: task.duration,
    };
    this.results.set(params.taskId, result);

    // 更新 Runner 状态
    const runner = this.runners.get(params.runnerId);
    if (runner) {
      runner.currentJobs--;
      if (runner.currentJobs < runner.maxConcurrency) {
        runner.status = 'idle';
      }
    }

    logger.info('Result reported', { taskId: params.taskId, status: params.status });

    return result;
  }

  /**
   * 按 domain ID 获取任务
   */
  async getByDomainId(domainId: string): Promise<E2ETask | null> {
    const allTasks = [...this.pendingTasks, ...this.runningTasks, ...this.completedTasks];
    return allTasks.find(t => t.domainId === domainId) || null;
  }

  /**
   * 获取所有 pending 任务
   */
  async getPendingTasks(): Promise<E2ETask[]> {
    return [...this.pendingTasks];
  }

  /**
   * 获取所有 running 任务
   */
  async getRunningTasks(): Promise<E2ETask[]> {
    return [...this.runningTasks];
  }

  /**
   * 获取所有已完成任务
   */
  async getCompletedTasks(): Promise<E2ETask[]> {
    return [...this.completedTasks];
  }

  /**
   * 注册 Runner
   */
  async registerRunner(params: RegisterRunnerParams): Promise<E2ERunner> {
    const runner: E2ERunner = {
      id: params.id,
      url: params.url,
      status: 'idle',
      capabilities: params.capabilities,
      maxConcurrency: params.maxConcurrency,
      currentJobs: 0,
    };

    this.runners.set(params.id, runner);

    logger.info('Runner registered', { runnerId: params.id });

    return runner;
  }

  /**
   * 获取空闲 Runner
   */
  async getIdleRunners(): Promise<E2ERunner[]> {
    return Array.from(this.runners.values()).filter(r => r.status === 'idle');
  }

  /**
   * 检查超时
   */
  async checkTimeouts(params: { timeoutMs: number }): Promise<TimeoutCheckResult> {
    const now = Date.now();
    const timedOut: E2ETask[] = [];

    for (let i = this.runningTasks.length - 1; i >= 0; i--) {
      const task = this.runningTasks[i];
      const startedAt = new Date(task.startedAt!).getTime();

      if (now - startedAt >= params.timeoutMs) {
        task.status = 'timeout';
        task.endedAt = new Date().toISOString();
        task.duration = now - startedAt;

        this.runningTasks.splice(i, 1);
        this.completedTasks.push(task);

        this.results.set(task.id, {
          success: false,
          taskId: task.id,
          status: 'timeout',
          duration: task.duration,
        });

        timedOut.push(task);

        logger.warn('Task timed out', { taskId: task.id, duration: task.duration });
      }
    }

    return { timedOut };
  }
}

/**
 * 创建 E2EQueueService 实例
 */
export function createE2EQueueService(): E2EQueueService {
  return new E2EQueueService();
}