/**
 * CLI 服务
 *
 * 提供命令行交互界面
 */

import type {
  CLICommand,
  CLIOptions,
  CLIResult,
  CLIConfig,
  ParsedCommand,
} from '../types/cli';
import type { AgentRuntime } from './agent-runtime.service';
import type { AgentTypeString } from '../types/agent';
import { createLogger } from '../utils/logger';

/**
 * 默认配置
 */
const DEFAULT_CONFIG: CLIConfig = {
  prompt: 'ai-coding>',
  historySize: 100,
  enableColors: true,
  enableCompletion: true,
};

/**
 * 命令历史记录
 */
interface CommandHistoryEntry {
  command: string;
  timestamp: string;
  result: CLIResult;
}

/**
 * CLI 服务
 */
export class CLIService {
  private config: CLIConfig;
  private runtime: AgentRuntime;
  private commandHistory: CommandHistoryEntry[] = [];
  private isInteractive = false;
  private logger = createLogger('cli');

  constructor(options: {
    runtime: AgentRuntime;
    enableColors?: boolean;
    prompt?: string;
  }) {
    this.config = {
      ...DEFAULT_CONFIG,
      enableColors: options.enableColors ?? DEFAULT_CONFIG.enableColors,
      prompt: options.prompt ?? DEFAULT_CONFIG.prompt,
    };
    this.runtime = options.runtime;
  }

  /**
   * 解析命令
   */
  parseCommand(input: string): ParsedCommand {
    const trimmed = input.trim();
    const parts = trimmed.split(/\s+/);
    const commandStr = parts[0]?.toLowerCase() || '';

    // 解析命令
    let command: CLICommand;
    switch (commandStr) {
      case 'run':
        command = 'run';
        break;
      case 'status':
        command = 'status';
        break;
      case 'config':
        command = 'config';
        break;
      case 'help':
      case '?':
        command = 'help';
        break;
      case 'exit':
      case 'quit':
      case 'q':
        command = 'exit';
        break;
      case 'history':
        command = 'history';
        break;
      case 'clear':
        command = 'clear';
        break;
      default:
        command = 'help';
    }

    // 解析选项
    const options: CLIOptions = {};
    const args: string[] = [];

    for (let i = 1; i < parts.length; i++) {
      const part = parts[i];

      if (part === '--agent' || part === '-a') {
        options.agentType = parts[++i] as AgentTypeString;
      } else if (part === '--task' || part === '-t') {
        // 处理引号包裹的任务描述
        let task = parts[++i];
        if (task?.startsWith('"') && !task.endsWith('"')) {
          // 合并引号内的内容
          while (i < parts.length && !parts[i]?.endsWith('"')) {
            task += ' ' + parts[++i];
          }
          task = task?.replace(/^"|"$/g, '');
        } else {
          task = task?.replace(/^"|"$/g, '');
        }
        options.task = task;
      } else if (part === '--input' || part === '-i') {
        options.inputFile = parts[++i];
      } else if (part === '--output' || part === '-o') {
        options.outputFile = parts[++i];
      } else if (part === '--verbose' || part === '-v') {
        options.verbose = true;
      } else if (part === '--config' || part === '-c') {
        options.config = parts[++i];
      } else if (part?.startsWith('-')) {
        // 跳过未知选项的值
        i++;
      } else if (part) {
        args.push(part);
      }
    }

    return { command, args, options };
  }

  /**
   * 执行命令
   */
  async executeCommand(input: string): Promise<CLIResult> {
    const parsed = this.parseCommand(input);
    const startTime = Date.now();

    this.logger.debug('Executing command', { command: parsed.command, options: parsed.options });

    let result: CLIResult;

    try {
      switch (parsed.command) {
        case 'run':
          result = await this.executeRun(parsed.options);
          break;
        case 'status':
          result = await this.executeStatus();
          break;
        case 'config':
          result = await this.executeConfig(parsed.options);
          break;
        case 'help':
          result = this.executeHelp(parsed.args[0]);
          break;
        case 'exit':
          result = this.executeExit();
          break;
        case 'history':
          result = this.executeHistory();
          break;
        case 'clear':
          result = this.executeClear();
          break;
        default:
          result = this.executeHelp();
      }
    } catch (error) {
      result = {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }

    // 记录历史
    this.commandHistory.push({
      command: input,
      timestamp: new Date().toISOString(),
      result,
    });

    // 限制历史大小
    if (this.commandHistory.length > this.config.historySize) {
      this.commandHistory.shift();
    }

    this.logger.debug('Command executed', {
      command: parsed.command,
      success: result.success,
      duration: `${Date.now() - startTime}ms`,
    });

    return result;
  }

  /**
   * 执行 run 命令
   */
  private async executeRun(options: CLIOptions): Promise<CLIResult> {
    if (!options.agentType) {
      return {
        success: false,
        error: 'Missing required option: --agent (-a). Valid values: orchestrator, builder, verifier, healer',
      };
    }

    if (!options.task) {
      return {
        success: false,
        error: 'Missing required option: --task (-t)',
      };
    }

    this.logger.info('Creating session', { agentType: options.agentType, task: options.task });

    const session = this.runtime.createSession({
      agentType: options.agentType,
      taskId: null,
      input: { task: options.task },
    });

    const result = await this.runtime.execute(session.sessionId, {
      steps: [{ action: 'llm', params: { prompt: options.task } }],
    });

    return {
      success: result.success,
      message: result.success ? 'Task completed successfully' : 'Task failed',
      data: result,
    };
  }

  /**
   * 执行 status 命令
   */
  private async executeStatus(): Promise<CLIResult> {
    const stats = this.runtime.getStats();

    return {
      success: true,
      message: 'Runtime status',
      data: stats,
    };
  }

  /**
   * 执行 config 命令
   */
  private async executeConfig(options: CLIOptions): Promise<CLIResult> {
    return {
      success: true,
      message: 'Configuration',
      data: {
        prompt: this.config.prompt,
        historySize: this.config.historySize,
        enableColors: this.config.enableColors,
      },
    };
  }

  /**
   * 执行 help 命令
   */
  private executeHelp(command?: string): CLIResult {
    if (command) {
      return {
        success: true,
        message: this.getHelp(command as CLICommand),
      };
    }

    return {
      success: true,
      message: this.getHelp(),
    };
  }

  /**
   * 执行 exit 命令
   */
  private executeExit(): CLIResult {
    this.isInteractive = false;
    return {
      success: true,
      message: 'Goodbye!',
    };
  }

  /**
   * 执行 history 命令
   */
  private executeHistory(): CLIResult {
    const runtimeHistory = this.runtime.getHistory();

    return {
      success: true,
      message: 'Command history',
      data: {
        cliHistory: this.commandHistory.map(h => ({
          command: h.command,
          timestamp: h.timestamp,
          success: h.result.success,
        })),
        runtimeHistory,
      },
    };
  }

  /**
   * 执行 clear 命令
   */
  private executeClear(): CLIResult {
    return {
      success: true,
      message: 'Screen cleared',
    };
  }

  /**
   * 获取帮助信息
   */
  getHelp(command?: CLICommand): string {
    const helpText = {
      run: `
Usage: run --agent <type> --task <description>

Execute an agent task.

Options:
  -a, --agent <type>    Agent type (orchestrator, builder, verifier, healer)
  -t, --task <desc>     Task description
  -i, --input <file>    Input file path
  -o, --output <file>   Output file path
  -v, --verbose         Enable verbose output

Examples:
  run -a builder -t "Create a login form"
  run --agent verifier --task "Check code quality"
`,
      status: `
Usage: status

Show current runtime status and statistics.

Displays:
  - Total sessions
  - Success/failure counts
  - Average duration
`,
      config: `
Usage: config

Show current CLI configuration.
`,
      help: `
Usage: help [command]

Show help information.

Available commands:
  run       Execute an agent task
  status    Show runtime status
  config    Show configuration
  history   Show command history
  clear     Clear the screen
  exit      Exit the CLI
  help      Show this help
`,
      history: `
Usage: history

Show command execution history.
`,
      clear: `
Usage: clear

Clear the terminal screen.
`,
      exit: `
Usage: exit

Exit the CLI interface.
`,
    };

    if (command && helpText[command]) {
      return helpText[command].trim();
    }

    return `
Available commands:
  run       Execute an agent task
  status    Show runtime status
  config    Show configuration
  history   Show command history
  clear     Clear the screen
  exit      Exit the CLI
  help      Show this help

Type 'help <command>' for detailed help on a command.

Examples:
  run -a builder -t "Create a login form"
  status
`.trim();
  }

  /**
   * 格式化结果
   */
  formatResult(result: CLIResult): string {
    if (result.success) {
      let output = `✓ ${result.message || 'Success'}`;
      if (result.data) {
        output += '\n' + JSON.stringify(result.data, null, 2);
      }
      return output;
    } else {
      return `✗ Error: ${result.error || 'Unknown error'}`;
    }
  }

  /**
   * 格式化状态信息
   */
  formatStatus(stats: {
    totalSessions: number;
    successfulSessions: number;
    failedSessions: number;
    averageDuration: number;
  }): string {
    return `
Runtime Status
─────────────────────────────
Total Sessions:    ${stats.totalSessions}
Successful:        ${stats.successfulSessions}
Failed:            ${stats.failedSessions}
Avg Duration:      ${stats.averageDuration}ms
`.trim();
  }

  /**
   * 获取命令历史
   */
  getCommandHistory(): CommandHistoryEntry[] {
    return [...this.commandHistory];
  }

  /**
   * 清除命令历史
   */
  clearCommandHistory(): void {
    this.commandHistory = [];
    this.logger.info('Command history cleared');
  }

  /**
   * 启动交互模式
   */
  startInteractive(): boolean {
    this.isInteractive = true;
    this.logger.info('Interactive mode started');
    return true;
  }

  /**
   * 停止交互模式
   */
  stopInteractive(): boolean {
    this.isInteractive = false;
    this.logger.info('Interactive mode stopped');
    return true;
  }

  /**
   * 检查是否在交互模式
   */
  isInInteractiveMode(): boolean {
    return this.isInteractive;
  }

  /**
   * 获取提示符
   */
  getPrompt(): string {
    return this.config.prompt;
  }
}

/**
 * 创建 CLI 服务实例
 */
export function createCLIService(options: {
  runtime: AgentRuntime;
  enableColors?: boolean;
  prompt?: string;
}): CLIService {
  return new CLIService(options);
}