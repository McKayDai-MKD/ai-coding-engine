/**
 * Agent Runtime 类型定义
 */

import type { ID, Timestamp } from '../common';
import type { AgentTypeString } from './agent';

/**
 * Runtime 配置
 */
export interface RuntimeConfig {
  maxRetries: number;
  timeout: number;
  enableLogging: boolean;
  enableAutoSave: boolean;
  saveInterval: number;
}

/**
 * Runtime 执行状态
 */
export type RuntimeStatus = 'idle' | 'running' | 'paused' | 'completed' | 'failed';

/**
 * Agent 执行上下文
 */
export interface ExecutionContext {
  sessionId: ID;
  agentType: AgentTypeString;
  taskId: ID | null;
  input: Record<string, unknown>;
  startTime: Timestamp;
  status: RuntimeStatus;
}

/**
 * 执行步骤结果
 */
export interface StepResult {
  stepId: string;
  action: string;
  success: boolean;
  output?: unknown;
  error?: string;
  duration: number;
}

/**
 * Runtime 执行结果
 */
export interface RuntimeResult {
  success: boolean;
  sessionId: ID;
  agentType: AgentTypeString;
  status: RuntimeStatus;
  steps: StepResult[];
  output?: unknown;
  error?: string;
  duration: number;
  retryCount: number;
}

/**
 * Runtime 事件
 */
export interface RuntimeEvent {
  type: 'start' | 'step' | 'complete' | 'error' | 'pause' | 'resume';
  sessionId: ID;
  timestamp: Timestamp;
  data?: unknown;
}

/**
 * Runtime 监听器
 */
export type RuntimeListener = (event: RuntimeEvent) => void;

/**
 * Runtime 统计
 */
export interface RuntimeStats {
  totalSessions: number;
  successfulSessions: number;
  failedSessions: number;
  averageDuration: number;
  totalSteps: number;
  averageStepsPerSession: number;
}