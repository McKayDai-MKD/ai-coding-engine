import type {
  AgentConfig,
  AgentContext,
  AgentResult,
  AgentSession,
  HumanActionNeeded,
} from '../types';
import { v4 as uuidv4 } from 'uuid';

/**
 * Agent 基类
 */
export abstract class BaseAgent {
  protected type: string;
  protected config: AgentConfig;
  protected sessionId: string;
  protected startTime: Date;
  protected filesRead: string[] = [];
  protected filesWritten: string[] = [];

  constructor(type: string, config: Partial<AgentConfig> = {}) {
    this.type = type;
    this.config = {
      maxRetries: config.maxRetries ?? 3,
      timeout: config.timeout ?? 300000, // 5 minutes
      enableKnowledgeBase: config.enableKnowledgeBase ?? true,
      enableAutoCommit: config.enableAutoCommit ?? true,
    };
    this.sessionId = `SESSION-${uuidv4().substring(0, 8).toUpperCase()}`;
    this.startTime = new Date();
  }

  /**
   * 执行 Agent
   */
  abstract execute(context: AgentContext): Promise<AgentResult>;

  /**
   * 获取 Agent 类型
   */
  getType(): string {
    return this.type;
  }

  /**
   * 获取会话 ID
   */
  getSessionId(): string {
    return this.sessionId;
  }

  /**
   * 记录读取的文件
   */
  protected recordFileRead(path: string): void {
    if (!this.filesRead.includes(path)) {
      this.filesRead.push(path);
    }
  }

  /**
   * 记录写入的文件
   */
  protected recordFileWritten(path: string): void {
    if (!this.filesWritten.includes(path)) {
      this.filesWritten.push(path);
    }
  }

  /**
   * 创建成功结果
   */
  protected createSuccessResult(
    action: string,
    message: string,
    options: {
      target?: string;
      filesCreated?: string[];
      filesModified?: string[];
      metrics?: Record<string, number | string>;
      nextAgent?: string;
      humanActionNeeded?: HumanActionNeeded;
    } = {}
  ): AgentResult {
    return {
      success: true,
      action,
      target: options.target || null,
      message,
      filesCreated: options.filesCreated || [],
      filesModified: options.filesModified || [],
      metrics: options.metrics || {},
      nextAgent: options.nextAgent || 'PAUSE',
      humanActionNeeded: options.humanActionNeeded,
    };
  }

  /**
   * 创建失败结果
   */
  protected createFailureResult(
    action: string,
    message: string,
    options: {
      target?: string;
      error?: string;
      humanActionNeeded?: HumanActionNeeded;
    } = {}
  ): AgentResult {
    return {
      success: false,
      action,
      target: options.target || null,
      message: options.error ? `${message}: ${options.error}` : message,
      filesCreated: [],
      filesModified: [],
      metrics: {},
      nextAgent: 'PAUSE',
      humanActionNeeded: options.humanActionNeeded,
    };
  }

  /**
   * 创建需要人类介入的结果
   */
  protected createHumanNeededResult(
    action: string,
    humanAction: HumanActionNeeded
  ): AgentResult {
    return {
      success: false,
      action,
      target: null,
      message: humanAction.title,
      filesCreated: [],
      filesModified: [],
      metrics: {},
      nextAgent: 'PAUSE',
      humanActionNeeded: humanAction,
    };
  }

  /**
   * 创建会话记录
   */
  createSession(outcome: 'success' | 'failure' | 'partial' | 'paused', metadata?: Record<string, unknown>): AgentSession {
    const now = new Date();
    return {
      sessionId: this.sessionId,
      agentType: this.type,
      taskId: null,
      domainId: null,
      phases: [],
      outcome,
      retryCount: 0,
      actionTaken: '',
      reason: '',
      message: '',
      filesRead: this.filesRead,
      filesWritten: this.filesWritten,
      startedAt: this.startTime.toISOString(),
      endedAt: now.toISOString(),
      durationSeconds: Math.floor((now.getTime() - this.startTime.getTime()) / 1000),
      metadata,
    };
  }

  /**
   * 日志
   */
  protected log(level: 'info' | 'warn' | 'error', message: string, data?: Record<string, unknown>): void {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${this.type.toUpperCase()}]`;
    const logMessage = data ? `${prefix} ${message} ${JSON.stringify(data)}` : `${prefix} ${message}`;

    switch (level) {
      case 'error':
        console.error(logMessage);
        break;
      case 'warn':
        console.warn(logMessage);
        break;
      default:
        console.info(logMessage);
    }
  }
}