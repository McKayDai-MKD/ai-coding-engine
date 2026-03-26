/**
 * 命令执行服务
 *
 * 提供安全的命令执行能力，包含超时、日志等功能
 */

import { spawn, ChildProcess } from 'child_process';
import type {
  ExecuteOptions,
  ExecuteResult,
  CommandRecord,
  CommandServiceConfig,
} from '../types/command';
import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * 默认配置
 */
const DEFAULT_CONFIG: CommandServiceConfig = {
  defaultTimeout: 60000, // 60 seconds
  defaultShell: true,
  maxConcurrent: 10,
  enableLogging: true,
};

/**
 * 命令执行服务
 */
export class CommandService {
  private config: CommandServiceConfig;
  private history: CommandRecord[] = [];
  private runningProcesses: Map<string, ChildProcess> = new Map();
  private logger = createLogger('command-service');

  constructor(config: Partial<CommandServiceConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * 执行命令
   */
  async execute(
    command: string,
    args: string[] = [],
    options: ExecuteOptions = {}
  ): Promise<ExecuteResult> {
    const operationId = this.generateId();
    const startTime = Date.now();
    const timeout = options.timeout ?? this.config.defaultTimeout;

    this.logger.info(`[${operationId}] Executing command`, {
      command,
      args,
      cwd: options.cwd || this.config.defaultCwd,
      timeout,
    });

    return new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;
      let completed = false;

      // 准备环境变量
      const env = {
        ...process.env,
        ...options.env,
      };

      // 启动进程
      const childProcess = spawn(command, args, {
        cwd: options.cwd || this.config.defaultCwd,
        env,
        shell: options.shell ?? this.config.defaultShell,
        timeout,
      });

      this.runningProcesses.set(operationId, childProcess);

      // 记录 PID
      this.logger.debug(`[${operationId}] Process started`, { pid: childProcess.pid });

      // 处理 stdout
      childProcess.stdout?.on('data', (data: Buffer) => {
        const chunk = data.toString(options.encoding || 'utf-8');
        stdout += chunk;
        this.logger.debug(`[${operationId}] stdout`, undefined, {
          bytes: chunk.length,
        });
      });

      // 处理 stderr
      childProcess.stderr?.on('data', (data: Buffer) => {
        const chunk = data.toString(options.encoding || 'utf-8');
        stderr += chunk;
        this.logger.debug(`[${operationId}] stderr`, undefined, {
          bytes: chunk.length,
        });
      });

      // 处理 stdin 输入
      if (options.input && childProcess.stdin) {
        childProcess.stdin.write(options.input);
        childProcess.stdin.end();
      }

      // 设置超时
      const timeoutId = setTimeout(() => {
        if (!completed) {
          timedOut = true;
          this.logger.warn(`[${operationId}] Command timed out, killing process`);
          childProcess.kill('SIGKILL');
        }
      }, timeout);

      // 处理进程结束
      childProcess.on('close', (exitCode) => {
        if (completed) return;
        completed = true;
        clearTimeout(timeoutId);

        const duration = Date.now() - startTime;
        const result: ExecuteResult = {
          success: exitCode === 0,
          exitCode: exitCode ?? -1,
          stdout: stdout.trim(),
          stderr: stderr.trim(),
          duration,
          command: `${command} ${args.join(' ')}`.trim(),
          timedOut,
        };

        // 记录历史
        this.history.push({
          id: operationId,
          command,
          args,
          options,
          result,
          timestamp: new Date().toISOString(),
        });

        // 清理
        this.runningProcesses.delete(operationId);

        // 日志
        if (result.success) {
          this.logger.info(`[${operationId}] Command completed`, {
            duration: `${duration}ms`,
            exitCode,
          });
        } else {
          this.logger.error(`[${operationId}] Command failed`, undefined, {
            exitCode,
            stderr: stderr.substring(0, 200),
            timedOut,
          });
        }

        resolve(result);
      });

      // 处理错误
      childProcess.on('error', (error) => {
        if (completed) return;
        completed = true;
        clearTimeout(timeoutId);

        const duration = Date.now() - startTime;
        const result: ExecuteResult = {
          success: false,
          exitCode: -1,
          stdout: stdout.trim(),
          stderr: error.message,
          duration,
          command: `${command} ${args.join(' ')}`.trim(),
          timedOut: false,
        };

        this.history.push({
          id: operationId,
          command,
          args,
          options,
          result,
          error: error.message,
          timestamp: new Date().toISOString(),
        });

        this.runningProcesses.delete(operationId);
        this.logger.error(`[${operationId}] Command error`, error);

        resolve(result);
      });
    });
  }

  /**
   * 执行脚本
   */
  async executeScript(
    script: string,
    options: ExecuteOptions = {}
  ): Promise<ExecuteResult> {
    this.logger.info('Executing script', { length: script.length });

    // 使用 bash -c 执行脚本
    return this.execute('bash', ['-c', script], options);
  }

  /**
   * 检查命令是否存在
   */
  async commandExists(command: string): Promise<boolean> {
    const result = await this.execute(`which ${command}`, [], {
      timeout: 5000,
    });
    return result.success && result.exitCode === 0;
  }

  /**
   * 获取运行中的进程
   */
  getRunningProcesses(): Array<{ id: string; pid: number; command: string }> {
    const processes: Array<{ id: string; pid: number; command: string }> = [];

    for (const [id, proc] of this.runningProcesses) {
      if (proc.pid) {
        processes.push({
          id,
          pid: proc.pid,
          command: proc.spawnargs.join(' '),
        });
      }
    }

    return processes;
  }

  /**
   * 终止进程
   */
  killProcess(id: string, signal: NodeJS.Signals = 'SIGTERM'): boolean {
    const proc = this.runningProcesses.get(id);
    if (proc) {
      this.logger.info(`Killing process`, { id, signal });
      proc.kill(signal);
      return true;
    }
    return false;
  }

  /**
   * 终止所有进程
   */
  killAll(signal: NodeJS.Signals = 'SIGTERM'): number {
    let count = 0;
    for (const [id, proc] of this.runningProcesses) {
      this.logger.info(`Killing process`, { id, signal });
      proc.kill(signal);
      count++;
    }
    return count;
  }

  /**
   * 获取执行历史
   */
  getHistory(): CommandRecord[] {
    return [...this.history];
  }

  /**
   * 清除历史
   */
  clearHistory(): void {
    this.history = [];
    this.logger.info('Command history cleared');
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    totalCommands: number;
    successful: number;
    failed: number;
    averageDuration: number;
    currentlyRunning: number;
  } {
    const totalCommands = this.history.length;
    const successful = this.history.filter(r => r.result?.success).length;
    const failed = this.history.filter(r => !r.result?.success).length;
    const totalDuration = this.history
      .filter(r => r.result)
      .reduce((sum, r) => sum + (r.result?.duration || 0), 0);

    return {
      totalCommands,
      successful,
      failed,
      averageDuration: totalCommands > 0 ? totalDuration / totalCommands : 0,
      currentlyRunning: this.runningProcesses.size,
    };
  }

  /**
   * 生成 ID
   */
  private generateId(): string {
    return `cmd-${uuidv4().substring(0, 8)}`;
  }
}

/**
 * 创建命令服务实例
 */
export function createCommandService(config: Partial<CommandServiceConfig> = {}): CommandService {
  return new CommandService(config);
}