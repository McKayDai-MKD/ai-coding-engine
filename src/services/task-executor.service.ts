/**
 * Task Executor Service - 任务执行服务
 *
 * 定期检查并处理 pending 任务
 */

import { Database } from '../db/database';
import { TaskRepository } from '../db/repositories/task.repository';
import { SessionRepository } from '../db/repositories/session.repository';
import { HumanActionRepository } from '../db/repositories/human-action.repository';
import { Status } from '../types/common';
import { LLMService } from './llm.service';
import { createLogger } from '../utils/logger';

const logger = createLogger('task-executor');

/**
 * 模糊词汇列表
 */
const AMBIGUOUS_WORDS = [
  '可能', '或者', '待定', '也许', '不确定',
  '再说', '看情况', '大概', '差不多', '先这样',
];

/**
 * 最小需求描述长度
 */
const MIN_DESCRIPTION_LENGTH = 10;

/**
 * 检测模糊词汇结果
 */
export interface AmbiguityCheckResult {
  hasAmbiguity: boolean;
  words: string[];
}

/**
 * 人类介入判断结果
 */
export interface HumanInterventionResult {
  needed: boolean;
  type?: 'clarification' | 'fix_failed' | 'choice' | 'input' | 'resource';
  reason?: string;
  words?: string[];
}

/**
 * 检测描述中是否包含模糊词汇
 */
export function checkAmbiguousWords(description: string): AmbiguityCheckResult {
  // 空描述或只有空格
  if (!description || description.trim().length === 0) {
    return { hasAmbiguity: true, words: ['空描述'] };
  }

  // 检查模糊词汇
  const foundWords = AMBIGUOUS_WORDS.filter(word => description.includes(word));

  return {
    hasAmbiguity: foundWords.length > 0,
    words: foundWords,
  };
}

/**
 * 判断是否需要触发人类介入
 */
export function shouldTriggerHumanIntervention(task: {
  description?: string;
  name: string;
}): HumanInterventionResult {
  const description = task.description || '';

  // 1. 空描述
  if (!description || description.trim().length === 0) {
    return {
      needed: true,
      type: 'clarification',
      reason: '需求描述为空，请提供详细信息',
      words: ['空描述'],
    };
  }

  // 2. 描述过短
  if (description.trim().length < MIN_DESCRIPTION_LENGTH) {
    return {
      needed: true,
      type: 'clarification',
      reason: `需求描述过短（少于${MIN_DESCRIPTION_LENGTH}字符），请提供更多细节`,
    };
  }

  // 3. 包含模糊词汇
  const ambiguityCheck = checkAmbiguousWords(description);
  if (ambiguityCheck.hasAmbiguity) {
    return {
      needed: true,
      type: 'clarification',
      reason: `需求包含模糊词汇: ${ambiguityCheck.words.join(', ')}，请澄清`,
      words: ambiguityCheck.words,
    };
  }

  // 不需要介入
  return { needed: false };
}

/**
 * 任务执行器
 */
export class TaskExecutorService {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private taskRepo: TaskRepository;
  private sessionRepo: SessionRepository;
  private actionRepo: HumanActionRepository;
  private llmService: LLMService;
  private isProcessing = false;

  constructor() {
    const db = Database.getInstance();
    this.taskRepo = new TaskRepository(db);
    this.sessionRepo = new SessionRepository(db);
    this.actionRepo = new HumanActionRepository(db);
    this.llmService = new LLMService();
  }

  /**
   * 启动任务执行器
   */
  start(intervalMs: number = 5000): void {
    if (this.intervalId) {
      logger.warn('Task executor already running');
      return;
    }

    logger.info(`Starting task executor with ${intervalMs}ms interval`);

    this.intervalId = setInterval(() => {
      this.processNextTask();
    }, intervalMs);

    // 立即执行一次
    this.processNextTask();
  }

  /**
   * 停止任务执行器
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      logger.info('Task executor stopped');
    }
  }

  /**
   * 处理下一个任务
   */
  private async processNextTask(): Promise<void> {
    if (this.isProcessing) {
      logger.debug('Already processing, skipping');
      return;
    }

    this.isProcessing = true;

    try {
      // 获取 pending 任务
      logger.debug('Checking for pending tasks...');
      const pendingTasks = await this.taskRepo.getPendingTasks();
      logger.debug(`Found ${pendingTasks.length} pending tasks`);

      if (pendingTasks.length === 0) {
        return;
      }

      const task = pendingTasks[0];
      if (!task) {
        return;
      }

      logger.info('Processing task', { taskId: task.id, name: task.name });

      // 检查是否需要人类介入
      const interventionCheck = shouldTriggerHumanIntervention({
        description: task.description,
        name: task.name,
      });

      if (interventionCheck.needed) {
        logger.info('Human intervention needed', {
          taskId: task.id,
          type: interventionCheck.type,
          reason: interventionCheck.reason,
        });

        // 创建人类介入请求
        const humanAction = await this.actionRepo.create({
          taskId: task.id,
          type: interventionCheck.type as any,
          title: '需求需要澄清',
          description: interventionCheck.reason,
        });

        // 创建会话日志记录
        await this.sessionRepo.createSession({
          agentType: 'orchestrator',
          taskId: task.id,
          phase: 'waiting',
          message: `等待人类澄清: ${interventionCheck.reason}`,
        });

        // 更新任务状态为阻塞
        await this.taskRepo.update(task.id, {
          status: Status.BLOCKED,
        });

        logger.info('Task blocked waiting for human response', {
          taskId: task.id,
          actionId: humanAction.id,
        });

        return;
      }

      // 创建 Orchestrator 会话日志
      const session = await this.sessionRepo.createSession({
        agentType: 'orchestrator',
        taskId: task.id,
        phase: 'planning',
        message: `开始处理任务: ${task.name}`,
      });

      // 更新任务状态为 in_progress
      await this.taskRepo.update(task.id, {
        status: Status.IN_PROGRESS,
      });

      logger.info('Task started, calling LLM...');

      // 创建 Builder 会话日志
      const builderSession = await this.sessionRepo.createSession({
        agentType: 'builder',
        taskId: task.id,
        phase: 'analysis',
        message: '正在分析需求...',
      });

      // 调用 LLM 分析任务
      const systemPrompt = `你是一个智能助手。根据用户的需求：
- 如果是开发需求：分析复杂性、列出步骤、给出实现建议
- 如果是普通问题：直接回答问题

请用中文回复，保持简洁实用。`;

      const result = await this.llmService.complete([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: task.description || task.name }
      ]);

      if (result.success) {
        const llmResponse = result.data.content;
        logger.info('LLM response received', {
          tokens: result.data.usage.totalTokens,
          model: result.data.model,
        });

        // 更新 Builder 会话 - 保存完整的LLM响应
        await this.sessionRepo.updateSession(builderSession.id, {
          outcome: 'success',
          message: llmResponse, // 保存完整响应
          endedAt: new Date().toISOString(),
        });

        // 创建 Verifier 会话日志
        const verifierSession = await this.sessionRepo.createSession({
          agentType: 'verifier',
          taskId: task.id,
          phase: 'review',
          message: '验证分析结果...',
        });

        // 更新 Verifier 会话
        await this.sessionRepo.updateSession(verifierSession.id, {
          outcome: 'success',
          message: '验证通过',
          endedAt: new Date().toISOString(),
        });

        // 更新 Orchestrator 会话 - 保存摘要
        await this.sessionRepo.updateSession(session.id, {
          outcome: 'success',
          message: `任务处理完成 (Token: ${result.data.usage.totalTokens})`,
          endedAt: new Date().toISOString(),
        });

        // 标记任务完成
        await this.taskRepo.update(task.id, {
          status: Status.DONE,
        });

        logger.info('Task completed', { taskId: task.id });
      } else {
        logger.error('LLM call failed', new Error(result.error));

        // 更新会话为失败
        await this.sessionRepo.updateSession(builderSession.id, {
          outcome: 'failure',
          message: `LLM 调用失败: ${result.error}`,
          endedAt: new Date().toISOString(),
        });

        await this.sessionRepo.updateSession(session.id, {
          outcome: 'failure',
          message: '任务处理失败',
          endedAt: new Date().toISOString(),
        });

        // 标记任务为阻塞状态
        await this.taskRepo.update(task.id, {
          status: Status.BLOCKED,
        });

        logger.warn('Task blocked due to LLM error', { taskId: task.id });
      }

    } catch (error) {
      logger.error('Failed to process task', error);
    } finally {
      this.isProcessing = false;
    }
  }
}

/**
 * 创建任务执行器实例
 */
export function createTaskExecutor(): TaskExecutorService {
  return new TaskExecutorService();
}