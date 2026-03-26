/**
 * LLM 服务类型定义
 */

import type { ID, Timestamp } from './common';

/**
 * LLM 提供商
 */
export type LLMProvider = 'anthropic' | 'openai';

/**
 * 消息角色
 */
export type MessageRole = 'system' | 'user' | 'assistant';

/**
 * 聊天消息
 */
export interface ChatMessage {
  role: MessageRole;
  content: string;
}

/**
 * LLM 请求配置
 */
export interface LLMRequestConfig {
  provider?: LLMProvider;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  timeout?: number;
  retries?: number;
}

/**
 * LLM 响应
 */
export interface LLMResponse {
  id: ID;
  content: string;
  model: string;
  provider: LLMProvider;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  finishReason: 'stop' | 'length' | 'error';
  duration: number; // ms
  timestamp: Timestamp;
}

/**
 * LLM 调用记录
 */
export interface LLMCallRecord {
  id: ID;
  sessionId?: ID;
  provider: LLMProvider;
  model: string;
  messages: ChatMessage[];
  response: LLMResponse | null;
  error?: string;
  duration: number;
  timestamp: Timestamp;
}

/**
 * 流式响应事件
 */
export interface StreamEvent {
  type: 'start' | 'delta' | 'done' | 'error';
  content?: string;
  error?: Error;
}

/**
 * 流式响应回调
 */
export type StreamCallback = (event: StreamEvent) => void;

/**
 * LLM 服务配置
 */
export interface LLMServiceConfig {
  anthropicApiKey?: string;
  anthropicBaseUrl?: string;  // 自定义 API endpoint
  openaiApiKey?: string;
  openaiBaseUrl?: string;     // 自定义 API endpoint
  defaultProvider: LLMProvider;
  defaultModel: string;
  defaultMaxTokens: number;
  defaultTemperature: number;
  defaultTimeout: number;
  defaultRetries: number;
  enableLogging: boolean;
}