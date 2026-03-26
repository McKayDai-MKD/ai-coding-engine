/**
 * Agent Runtime 服务
 *
 * 整合 LLM、文件、命令服务，提供统一的 Agent 执行环境
 */

import type {
  RuntimeConfig,
  RuntimeStatus,
  ExecutionContext,
  StepResult,
  RuntimeResult,
  RuntimeEvent,
  RuntimeListener,
  RuntimeStats,
} from '../types/runtime';
import type { AgentTypeString } from '../types/agent';
import type { ID } from '../types/common';
import type { LLMService } from './llm.service';
import type { FileService } from './file.service';
import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * 默认配置
 */
const DEFAULT_CONFIG: RuntimeConfig = {
  maxRetries: 3,
  timeout: 300000, // 5 minutes
  enableLogging: true,
  enableAutoSave: true,
  saveInterval: 30000, // 30 seconds
};

/**
 * 执行步骤定义
 */
interface ExecutionStep {
  action: 'llm' | 'read' | 'write' | 'run' | 'check';
  params: Record<string, unknown>;
  onError?: 'skip' | 'abort' | 'retry';
}

/**
 * 执行选项
 */
interface ExecutionOptions {
  steps: ExecutionStep[];
  retry?: {
    maxRetries: number;
    delay: number;
  };
}

/**
 * Agent Runtime 服务
 */
export class AgentRuntime {
  private config: RuntimeConfig;
  private llmService?: LLMService;
  private fileService?: FileService;
  private sessions: Map<string, ExecutionContext> = new Map();
  private listeners: Map<string, RuntimeListener[]> = new Map();
  private pausedSessions: Set<string> = new Set();
  private executionHistory: RuntimeResult[] = [];
  private logger = createLogger('agent-runtime');

  constructor(config: Partial<RuntimeConfig> & {
    llmService?: LLMService;
    fileService?: FileService;
  } = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.llmService = config.llmService;
    this.fileService = config.fileService;
  }

  /**
   * 创建执行会话
   */
  createSession(options: {
    agentType: AgentTypeString;
    taskId: ID | null;
    input: Record<string, unknown>;
  }): ExecutionContext {
    const sessionId = this.generateId();
    const session: ExecutionContext = {
      sessionId,
      agentType: options.agentType,
      taskId: options.taskId,
      input: options.input,
      startTime: new Date().toISOString(),
      status: 'idle',
    };

    this.sessions.set(sessionId, session);
    this.logger.info(`Session created`, { sessionId, agentType: options.agentType });

    return session;
  }

  /**
   * 获取会话
   */
  getSession(sessionId: string): ExecutionContext | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * 删除会话
   */
  deleteSession(sessionId: string): boolean {
    const deleted = this.sessions.delete(sessionId);
    if (deleted) {
      this.logger.info(`Session deleted`, { sessionId });
    }
    return deleted;
  }

  /**
   * 列出所有会话
   */
  listSessions(): ExecutionContext[] {
    return Array.from(this.sessions.values());
  }

  /**
   * 执行任务
   */
  async execute(sessionId: string, options: ExecutionOptions): Promise<RuntimeResult> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return this.createErrorResult(sessionId, 'Session not found');
    }

    const startTime = Date.now();
    const steps: StepResult[] = [];
    let retryCount = 0;

    // 更新状态
    session.status = 'running';
    this.emit('start', sessionId, { steps: options.steps.length });

    this.logger.info(`[${sessionId}] Execution started`, {
      steps: options.steps.length,
      agentType: session.agentType,
    });

    try {
      for (let i = 0; i < options.steps.length; i++) {
        // 检查是否暂停
        if (this.pausedSessions.has(sessionId)) {
          session.status = 'paused';
          this.pausedSessions.delete(sessionId);
          this.emit('pause', sessionId, { stepIndex: i });
          this.logger.info(`[${sessionId}] Execution paused at step ${i}`);
          return this.createResult(session, steps, 'paused', startTime, retryCount);
        }

        const step = options.steps[i];
        this.logger.debug(`[${sessionId}] Executing step ${i + 1}/${options.steps.length}`, {
          action: step.action,
        });

        const stepResult = await this.executeStepWithRetry(
          sessionId,
          step,
          options.retry || { maxRetries: this.config.maxRetries, delay: 1000 }
        );

        steps.push(stepResult);
        this.emit('step', sessionId, { stepIndex: i, result: stepResult });

        if (!stepResult.success) {
          if (step.onError === 'skip') {
            this.logger.warn(`[${sessionId}] Step ${i + 1} failed, skipping`);
            retryCount += stepResult.retryCount || 0;
            continue;
          }

          retryCount += stepResult.retryCount || 0;
          session.status = 'failed';
          this.emit('error', sessionId, { stepIndex: i, error: stepResult.error });
          this.logger.error(`[${sessionId}] Execution failed at step ${i + 1}`, undefined, {
            error: stepResult.error,
          });

          return this.createResult(session, steps, 'failed', startTime, retryCount, stepResult.error);
        }

        retryCount += stepResult.retryCount || 0;
      }

      session.status = 'completed';
      this.emit('complete', sessionId, { steps: steps.length });
      this.logger.info(`[${sessionId}] Execution completed`, {
        steps: steps.length,
        duration: `${Date.now() - startTime}ms`,
      });

      const result = this.createResult(session, steps, 'completed', startTime, retryCount);
      this.executionHistory.push(result);
      return result;

    } catch (error) {
      session.status = 'failed';
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`[${sessionId}] Unexpected error`, error);
      this.emit('error', sessionId, { error: errorMessage });

      return this.createResult(session, steps, 'failed', startTime, retryCount, errorMessage);
    }
  }

  /**
   * 执行步骤（带重试）
   */
  private async executeStepWithRetry(
    sessionId: string,
    step: ExecutionStep,
    retryConfig: { maxRetries: number; delay: number }
  ): Promise<StepResult & { retryCount?: number }> {
    let lastError: string | undefined;
    let retriesAttempted = 0;

    for (let attempt = 0; attempt <= retryConfig.maxRetries; attempt++) {
      const result = await this.executeStep(sessionId, step);

      if (result.success) {
        return { ...result, retryCount: retriesAttempted };
      }

      lastError = result.error;

      // Only count as retry if we're going to retry again
      if (attempt < retryConfig.maxRetries) {
        retriesAttempted++;
        this.logger.debug(`[${sessionId}] Retrying step (attempt ${retriesAttempted}/${retryConfig.maxRetries})`);
        await this.sleep(retryConfig.delay);
      }
    }

    return {
      stepId: this.generateStepId(),
      action: step.action,
      success: false,
      error: lastError,
      duration: 0,
      retryCount: retriesAttempted,
    };
  }

  /**
   * 执行单个步骤
   */
  private async executeStep(sessionId: string, step: ExecutionStep): Promise<StepResult> {
    const stepId = this.generateStepId();
    const startTime = Date.now();

    try {
      let output: unknown;
      let success = false;
      let error: string | undefined;

      switch (step.action) {
        case 'llm':
          const llmResult = await this.executeLLMStep(step.params);
          success = llmResult.success;
          output = llmResult.data;
          error = llmResult.error;
          break;

        case 'read':
          const readResult = await this.executeReadStep(step.params);
          success = readResult.success;
          output = readResult.data;
          error = readResult.error;
          break;

        case 'write':
          const writeResult = await this.executeWriteStep(step.params);
          success = writeResult.success;
          output = writeResult.data;
          error = writeResult.error;
          break;

        case 'run':
          // 命令执行将在后续集成
          output = { message: 'Command execution not yet integrated' };
          success = true;
          break;

        case 'check':
          output = { message: 'Check step completed' };
          success = true;
          break;

        default:
          return {
            stepId,
            action: step.action,
            success: false,
            error: `Unknown action: ${step.action}`,
            duration: Date.now() - startTime,
          };
      }

      return {
        stepId,
        action: step.action,
        success,
        output,
        error,
        duration: Date.now() - startTime,
      };

    } catch (error) {
      return {
        stepId,
        action: step.action,
        success: false,
        error: error instanceof Error ? error.message : String(error),
        duration: Date.now() - startTime,
      };
    }
  }

  /**
   * 执行 LLM 步骤
   */
  private async executeLLMStep(params: Record<string, unknown>): Promise<{ success: boolean; data?: unknown; error?: string }> {
    if (!this.llmService) {
      return { success: false, error: 'LLM service not configured' };
    }

    const messages = params.messages || [
      { role: 'user', content: params.prompt || 'No prompt provided' },
    ];

    try {
      const result = await this.llmService.complete(messages as any, params.config as any);
      // 如果 LLM 服务返回失败结果，抛出错误以触发重试
      if (!result.success) {
        throw new Error(result.error || 'LLM call failed');
      }
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * 执行读取步骤
   */
  private async executeReadStep(params: Record<string, unknown>): Promise<{ success: boolean; data?: unknown; error?: string }> {
    if (!this.fileService) {
      return { success: false, error: 'File service not configured' };
    }

    const path = params.path as string;
    if (!path) {
      return { success: false, error: 'Path is required' };
    }

    return await this.fileService.readFile(path, params.options as any);
  }

  /**
   * 执行写入步骤
   */
  private async executeWriteStep(params: Record<string, unknown>): Promise<{ success: boolean; data?: unknown; error?: string }> {
    if (!this.fileService) {
      return { success: false, error: 'File service not configured' };
    }

    const path = params.path as string;
    const content = params.content as string;

    if (!path || content === undefined) {
      return { success: false, error: 'Path and content are required' };
    }

    return await this.fileService.writeFile(path, content, params.options as any);
  }

  /**
   * 暂停执行
   */
  pause(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (session && session.status === 'running') {
      this.pausedSessions.add(sessionId);
      this.logger.info(`[${sessionId}] Pause requested`);
      return true;
    }
    return false;
  }

  /**
   * 恢复执行
   */
  resume(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (session && session.status === 'paused') {
      session.status = 'running';
      this.emit('resume', sessionId, {});
      this.logger.info(`[${sessionId}] Resumed`);
      return true;
    }
    return false;
  }

  /**
   * 注册事件监听器
   */
  on(event: string, listener: RuntimeListener): void {
    const listeners = this.listeners.get(event) || [];
    listeners.push(listener);
    this.listeners.set(event, listeners);
  }

  /**
   * 移除事件监听器
   */
  off(event: string, listener: RuntimeListener): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * 获取统计信息
   */
  getStats(): RuntimeStats {
    const totalSessions = this.executionHistory.length;
    const successfulSessions = this.executionHistory.filter(r => r.success).length;
    const failedSessions = this.executionHistory.filter(r => !r.success).length;
    const totalDuration = this.executionHistory.reduce((sum, r) => sum + r.duration, 0);
    const totalSteps = this.executionHistory.reduce((sum, r) => sum + r.steps.length, 0);

    return {
      totalSessions,
      successfulSessions,
      failedSessions,
      averageDuration: totalSessions > 0 ? totalDuration / totalSessions : 0,
      totalSteps,
      averageStepsPerSession: totalSessions > 0 ? totalSteps / totalSessions : 0,
    };
  }

  /**
   * 获取执行历史
   */
  getHistory(): RuntimeResult[] {
    return [...this.executionHistory];
  }

  /**
   * 清除历史
   */
  clearHistory(): void {
    this.executionHistory = [];
    this.logger.info('Execution history cleared');
  }

  /**
   * 发送事件
   */
  private emit(type: RuntimeEvent['type'], sessionId: string, data?: unknown): void {
    const event: RuntimeEvent = {
      type,
      sessionId,
      timestamp: new Date().toISOString(),
      data,
    };

    const listeners = this.listeners.get(type) || [];
    for (const listener of listeners) {
      try {
        listener(event);
      } catch (error) {
        this.logger.error('Listener error', error);
      }
    }
  }

  /**
   * 创建结果对象
   */
  private createResult(
    session: ExecutionContext,
    steps: StepResult[],
    status: RuntimeStatus,
    startTime: number,
    retryCount: number,
    error?: string
  ): RuntimeResult {
    return {
      success: status === 'completed',
      sessionId: session.sessionId,
      agentType: session.agentType,
      status,
      steps,
      error,
      duration: Date.now() - startTime,
      retryCount,
    };
  }

  /**
   * 创建错误结果
   */
  private createErrorResult(sessionId: string, error: string): RuntimeResult {
    return {
      success: false,
      sessionId,
      agentType: 'builder',
      status: 'failed',
      steps: [],
      error,
      duration: 0,
      retryCount: 0,
    };
  }

  /**
   * 生成 ID
   */
  private generateId(): string {
    return `session-${uuidv4().substring(0, 8)}`;
  }

  /**
   * 生成步骤 ID
   */
  private generateStepId(): string {
    return `step-${uuidv4().substring(0, 8)}`;
  }

  /**
   * 延迟函数
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * 创建 Agent Runtime 实例
 */
export function createAgentRuntime(config: Partial<RuntimeConfig> & {
  llmService?: LLMService;
  fileService?: FileService;
} = {}): AgentRuntime {
  return new AgentRuntime(config);
}