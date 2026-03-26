/**
 * 日志工具
 *
 * 提供丰富的日志功能，支持：
 * - 多级别日志 (debug, info, warn, error)
 * - 上下文信息 (模块、方法、耗时)
 * - 格式化输出
 * - 日志级别过滤
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

export interface LogContext {
  module?: string;
  method?: string;
  traceId?: string;
  [key: string]: unknown;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
  data?: Record<string, unknown>;
  duration?: number;
  error?: Error;
}

/**
 * 日志配置
 */
export interface LoggerConfig {
  level: LogLevel;
  includeTimestamp: boolean;
  includeContext: boolean;
  includeData: boolean;
  colorize: boolean;
  prettyPrint: boolean;
}

const defaultConfig: LoggerConfig = {
  level: (process.env['LOG_LEVEL'] as LogLevel) || 'info',
  includeTimestamp: true,
  includeContext: true,
  includeData: true,
  colorize: process.env['NODE_ENV'] !== 'production',
  prettyPrint: process.env['NODE_ENV'] !== 'production',
};

/**
 * 日志颜色
 */
const colors = {
  reset: '\x1b[0m',
  debug: '\x1b[36m',  // cyan
  info: '\x1b[32m',   // green
  warn: '\x1b[33m',   // yellow
  error: '\x1b[31m',  // red
  dim: '\x1b[2m',
  bright: '\x1b[1m',
};

/**
 * 日志级别优先级
 */
const levelPriority: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  silent: 4,
};

/**
 * Logger 类
 */
export class Logger {
  private module: string;
  private config: LoggerConfig;
  private traceId?: string;

  constructor(module: string, config: Partial<LoggerConfig> = {}) {
    this.module = module;
    this.config = { ...defaultConfig, ...config };
  }

  /**
   * 设置追踪 ID
   */
  setTraceId(traceId: string): void {
    this.traceId = traceId;
  }

  /**
   * 创建子 Logger
   */
  child(subModule: string): Logger {
    const child = new Logger(`${this.module}:${subModule}`, this.config);
    if (this.traceId) {
      child.setTraceId(this.traceId);
    }
    return child;
  }

  /**
   * 调试日志
   */
  debug(message: string, context?: LogContext, data?: Record<string, unknown>): void {
    this.log('debug', message, context, data);
  }

  /**
   * 信息日志
   */
  info(message: string, context?: LogContext, data?: Record<string, unknown>): void {
    this.log('info', message, context, data);
  }

  /**
   * 警告日志
   */
  warn(message: string, context?: LogContext, data?: Record<string, unknown>): void {
    this.log('warn', message, context, data);
  }

  /**
   * 错误日志
   */
  error(message: string, error?: Error | unknown, context?: LogContext): void {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    this.log('error', message, context, undefined, errorObj);
  }

  /**
   * 计时日志
   */
  time<T>(label: string, fn: () => T | Promise<T>, context?: LogContext): T | Promise<T> {
    const startTime = Date.now();
    this.debug(`[START] ${label}`, context);

    try {
      const result = fn();

      // 处理 Promise
      if (result instanceof Promise) {
        return result
          .then((res) => {
            const duration = Date.now() - startTime;
            this.debug(`[END] ${label}`, { ...context, duration: `${duration}ms` });
            return res;
          })
          .catch((err) => {
            const duration = Date.now() - startTime;
            this.error(`[FAILED] ${label}`, err, { ...context, duration: `${duration}ms` });
            throw err;
          });
      }

      // 同步结果
      const duration = Date.now() - startTime;
      this.debug(`[END] ${label}`, { ...context, duration: `${duration}ms` });
      return result;

    } catch (err) {
      const duration = Date.now() - startTime;
      this.error(`[FAILED] ${label}`, err, { ...context, duration: `${duration}ms` });
      throw err;
    }
  }

  /**
   * 记录方法调用
   */
  method(methodName: string, args?: Record<string, unknown>): {
    end: (result?: unknown) => void;
    error: (err: Error) => void;
  } {
    const startTime = Date.now();
    this.debug(`→ ${methodName}`, undefined, args ? { args } : undefined);

    return {
      end: (result?: unknown) => {
        const duration = Date.now() - startTime;
        this.debug(`← ${methodName}`, { duration: `${duration}ms` }, result !== undefined ? { result: this.truncate(result) } : undefined);
      },
      error: (err: Error) => {
        const duration = Date.now() - startTime;
        this.error(`✗ ${methodName}`, err, { duration: `${duration}ms` });
      },
    };
  }

  /**
   * 核心日志方法
   */
  private log(
    level: LogLevel,
    message: string,
    context?: LogContext,
    data?: Record<string, unknown>,
    error?: Error
  ): void {
    // 检查日志级别
    if (levelPriority[level] < levelPriority[this.config.level]) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: {
        module: this.module,
        ...context,
        ...(this.traceId && { traceId: this.traceId }),
      },
      data,
      error,
    };

    // 格式化输出
    const output = this.format(entry);
    this.output(level, output);
  }

  /**
   * 格式化日志条目
   */
  private format(entry: LogEntry): string {
    const parts: string[] = [];

    // 时间戳
    if (this.config.includeTimestamp) {
      const ts = this.config.colorize
        ? `${colors.dim}${entry.timestamp}${colors.reset}`
        : entry.timestamp;
      parts.push(ts);
    }

    // 级别
    const levelStr = this.config.colorize
      ? `${colors[entry.level]}${entry.level.toUpperCase().padEnd(5)}${colors.reset}`
      : entry.level.toUpperCase().padEnd(5);
    parts.push(levelStr);

    // 模块
    if (entry.context?.module) {
      const moduleStr = this.config.colorize
        ? `${colors.bright}[${entry.context.module}]${colors.reset}`
        : `[${entry.context.module}]`;
      parts.push(moduleStr);
    }

    // 消息
    parts.push(entry.message);

    // 上下文
    if (this.config.includeContext && entry.context) {
      const contextStrs = Object.entries(entry.context)
        .filter(([k]) => k !== 'module')
        .map(([k, v]) => `${k}=${v}`);
      if (contextStrs.length > 0) {
        parts.push(`(${contextStrs.join(', ')})`);
      }
    }

    // 数据
    if (this.config.includeData && entry.data && Object.keys(entry.data).length > 0) {
      const dataStr = this.config.prettyPrint
        ? '\n' + JSON.stringify(entry.data, null, 2)
        : JSON.stringify(entry.data);
      parts.push(dataStr);
    }

    // 错误
    if (entry.error) {
      parts.push(`\n  Error: ${entry.error.message}`);
      if (entry.error.stack) {
        parts.push(`\n  ${entry.error.stack.split('\n').slice(1, 4).join('\n  ')}`);
      }
    }

    return parts.join(' ');
  }

  /**
   * 输出日志
   */
  private output(level: LogLevel, message: string): void {
    switch (level) {
      case 'debug':
        console.debug(message);
        break;
      case 'info':
        console.info(message);
        break;
      case 'warn':
        console.warn(message);
        break;
      case 'error':
        console.error(message);
        break;
    }
  }

  /**
   * 截断大数据
   */
  private truncate(data: unknown, maxLength = 200): unknown {
    const str = JSON.stringify(data);
    if (str.length > maxLength) {
      return str.substring(0, maxLength) + '...';
    }
    return data;
  }
}

/**
 * 创建 Logger 实例
 */
export function createLogger(module: string, config?: Partial<LoggerConfig>): Logger {
  return new Logger(module, config);
}

/**
 * 全局日志实例
 */
export const logger = createLogger('app');