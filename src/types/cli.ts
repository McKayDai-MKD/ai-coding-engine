/**
 * CLI 类型定义
 */

import type { AgentTypeString } from './agent';

/**
 * CLI 命令
 */
export type CLICommand =
  | 'run'
  | 'status'
  | 'config'
  | 'help'
  | 'exit'
  | 'history'
  | 'clear';

/**
 * CLI 选项
 */
export interface CLIOptions {
  agentType?: AgentTypeString;
  task?: string;
  inputFile?: string;
  outputFile?: string;
  verbose?: boolean;
  config?: string;
}

/**
 * CLI 命令结果
 */
export interface CLIResult {
  success: boolean;
  message?: string;
  data?: unknown;
  error?: string;
}

/**
 * CLI 配置
 */
export interface CLIConfig {
  prompt: string;
  historySize: number;
  enableColors: boolean;
  enableCompletion: boolean;
}

/**
 * 命令解析结果
 */
export interface ParsedCommand {
  command: CLICommand;
  args: string[];
  options: CLIOptions;
}