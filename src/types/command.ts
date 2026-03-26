/**
 * 命令执行服务类型定义
 */

import type { ID, Timestamp } from '../common';

/**
 * 命令执行选项
 */
export interface ExecuteOptions {
  cwd?: string;
  env?: Record<string, string>;
  timeout?: number;
  input?: string;
  shell?: boolean;
  encoding?: BufferEncoding;
  maxBuffer?: number;
}

/**
 * 命令执行结果
 */
export interface ExecuteResult {
  success: boolean;
  exitCode: number;
  stdout: string;
  stderr: string;
  duration: number;
  command: string;
  timedOut: boolean;
}

/**
 * 命令执行记录
 */
export interface CommandRecord {
  id: ID;
  command: string;
  args?: string[];
  options?: ExecuteOptions;
  result: ExecuteResult | null;
  error?: string;
  timestamp: Timestamp;
}

/**
 * 进程信息
 */
export interface ProcessInfo {
  pid: number;
  command: string;
  startTime: Date;
}

/**
 * 命令服务配置
 */
export interface CommandServiceConfig {
  defaultTimeout: number;
  defaultShell: boolean;
  defaultCwd?: string;
  maxConcurrent: number;
  enableLogging: boolean;
}