/**
 * LLM 服务
 *
 * 提供 Claude (Anthropic) 和 OpenAI API 的统一封装
 * 包含重试、超时、流式响应、详细日志等功能
 */

import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import type {
  ChatMessage,
  LLMRequestConfig,
  LLMResponse,
  LLMServiceConfig,
  LLMCallRecord,
  StreamCallback,
  StreamEvent,
  LLMProvider,
} from '../types/llm';
import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

// 默认配置
const DEFAULT_CONFIG: Partial<LLMServiceConfig> = {
  defaultProvider: 'anthropic',
  defaultModel: process.env['ANTHROPIC_MODEL'] || 'glm-5',
  defaultMaxTokens: 4096,
  defaultTemperature: 0.7,
  defaultTimeout: 60000,
  defaultRetries: 3,
  enableLogging: true,
};

/**
 * LLM 服务类
 */
export class LLMService {
  private config: LLMServiceConfig;
  private anthropicClient: Anthropic | null = null;
  private openaiClient: OpenAI | null = null;
  private callHistory: LLMCallRecord[] = [];
  private logger = createLogger('llm-service');

  constructor(config: Partial<LLMServiceConfig> = {}) {
    this.config = {
      ...DEFAULT_CONFIG,
      anthropicApiKey: process.env['ANTHROPIC_API_KEY'],
      anthropicBaseUrl: process.env['ANTHROPIC_BASE_URL'],
      openaiApiKey: process.env['OPENAI_API_KEY'],
      openaiBaseUrl: process.env['OPENAI_BASE_URL'],
      ...config,
    } as LLMServiceConfig;
    this.initializeClients();
  }

  /**
   * 初始化客户端
   */
  private initializeClients(): void {
    // 初始化 Anthropic 客户端
    if (this.config.anthropicApiKey) {
      this.anthropicClient = new Anthropic({
        apiKey: this.config.anthropicApiKey,
        baseURL: this.config.anthropicBaseUrl,  // 支持自定义 base URL
      });
      this.logger.info('Anthropic client initialized', {
        baseUrl: this.config.anthropicBaseUrl || 'default',
      });
    }

    // 初始化 OpenAI 客户端
    if (this.config.openaiApiKey) {
      this.openaiClient = new OpenAI({
        apiKey: this.config.openaiApiKey,
        baseURL: this.config.openaiBaseUrl,  // 支持自定义 base URL
      });
      this.logger.info('OpenAI client initialized', {
        baseUrl: this.config.openaiBaseUrl || 'default',
      });
    }
  }

  /**
   * 完成对话
   */
  async complete(
    messages: ChatMessage[],
    config: LLMRequestConfig = {}
  ): Promise<{ success: true; data: LLMResponse } | { success: false; error: string }> {
    const provider = config.provider || this.config.defaultProvider;
    const model = config.model || this.config.defaultModel;
    const maxTokens = config.maxTokens || this.config.defaultMaxTokens;
    const temperature = config.temperature ?? this.config.defaultTemperature;
    const timeout = config.timeout || this.config.defaultTimeout;
    const retries = config.retries ?? this.config.defaultRetries;

    const callId = `llm-${uuidv4().substring(0, 8)}`;
    const startTime = Date.now();

    this.logger.info(`[${callId}] Starting completion`, {
      provider,
      model,
      messageCount: messages.length,
    });

    this.logger.debug(`[${callId}] Messages`, undefined, {
      messages: messages.map(m => ({ role: m.role, contentLength: m.content.length })),
    });

    let lastError: Error | null = null;
    let attempt = 0;

    while (attempt <= retries) {
      attempt++;

      if (attempt > 1) {
        this.logger.warn(`[${callId}] Retry attempt ${attempt}/${retries}`);
      }

      try {
        const result = await this.executeWithTimeout(
          () => this.callProvider(provider, messages, {
            model,
            maxTokens,
            temperature,
          }),
          timeout
        );

        const duration = Date.now() - startTime;

        // 记录调用历史
        const record: LLMCallRecord = {
          id: callId,
          provider,
          model,
          messages,
          response: result,
          duration,
          timestamp: new Date().toISOString(),
        };
        this.callHistory.push(record);

        this.logger.info(`[${callId}] Completion successful`, {
          duration: `${duration}ms`,
          tokens: result.usage.totalTokens,
        });

        return { success: true, data: result };

      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        this.logger.error(`[${callId}] Attempt ${attempt} failed`, lastError);

        // 如果是最后一次尝试，不再重试
        if (attempt > retries) {
          break;
        }

        // 等待一段时间再重试（指数退避）
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000);
        this.logger.debug(`[${callId}] Waiting ${delay}ms before retry`);
        await this.sleep(delay);
      }
    }

    // 所有尝试都失败
    const duration = Date.now() - startTime;
    const errorMessage = lastError?.message || 'Unknown error';

    const record: LLMCallRecord = {
      id: callId,
      provider,
      model,
      messages,
      response: null,
      error: errorMessage,
      duration,
      timestamp: new Date().toISOString(),
    };
    this.callHistory.push(record);

    this.logger.error(`[${callId}] All retries exhausted`, lastError);

    return { success: false, error: errorMessage };
  }

  /**
   * 流式完成对话
   */
  async completeStream(
    messages: ChatMessage[],
    callback: StreamCallback,
    config: LLMRequestConfig = {}
  ): Promise<void> {
    const provider = config.provider || this.config.defaultProvider;
    const model = config.model || this.config.defaultModel;
    const maxTokens = config.maxTokens || this.config.defaultMaxTokens;
    const temperature = config.temperature ?? this.config.defaultTemperature;

    const callId = `llm-stream-${uuidv4().substring(0, 8)}`;
    const startTime = Date.now();

    this.logger.info(`[${callId}] Starting stream completion`, {
      provider,
      model,
      messageCount: messages.length,
    });

    try {
      // 发送开始事件
      callback({ type: 'start' });

      if (provider === 'anthropic' && this.anthropicClient) {
        await this.streamAnthropic(messages, {
          model,
          maxTokens,
          temperature,
        }, callback);
      } else if (provider === 'openai' && this.openaiClient) {
        await this.streamOpenAI(messages, {
          model,
          maxTokens,
          temperature,
        }, callback);
      } else {
        throw new Error(`Provider ${provider} not configured`);
      }

      const duration = Date.now() - startTime;
      this.logger.info(`[${callId}] Stream completed`, { duration: `${duration}ms` });

      // 发送完成事件
      callback({ type: 'done' });

    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.logger.error(`[${callId}] Stream failed`, err);
      callback({ type: 'error', error: err });
    }
  }

  /**
   * 调用指定提供商
   */
  private async callProvider(
    provider: LLMProvider,
    messages: ChatMessage[],
    options: { model: string; maxTokens: number; temperature: number }
  ): Promise<LLMResponse> {
    if (provider === 'anthropic') {
      return this.callAnthropic(messages, options);
    } else if (provider === 'openai') {
      return this.callOpenAI(messages, options);
    }
    throw new Error(`Unsupported provider: ${provider}`);
  }

  /**
   * 调用 Anthropic API
   */
  private async callAnthropic(
    messages: ChatMessage[],
    options: { model: string; maxTokens: number; temperature: number }
  ): Promise<LLMResponse> {
    if (!this.anthropicClient) {
      throw new Error('Anthropic client not initialized');
    }

    // 分离系统消息
    const systemMessage = messages.find(m => m.role === 'system');
    const conversationMessages = messages.filter(m => m.role !== 'system');

    this.logger.debug('Calling Anthropic API', undefined, {
      model: options.model,
      maxTokens: options.maxTokens,
      systemMessage: systemMessage?.content.substring(0, 50) + '...',
    });

    const response = await this.anthropicClient.messages.create({
      model: options.model,
      max_tokens: options.maxTokens,
      temperature: options.temperature,
      system: systemMessage?.content,
      messages: conversationMessages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    });

    // 解析响应
    const textContent = response.content
      .filter(block => block.type === 'text')
      .map(block => (block as Anthropic.TextBlock).text)
      .join('');

    const promptTokens = response.usage.input_tokens;
    const completionTokens = response.usage.output_tokens;

    return {
      id: response.id,
      content: textContent,
      model: response.model,
      provider: 'anthropic',
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      },
      finishReason: response.stop_reason === 'end_turn' ? 'stop' : 'length',
      duration: 0, // 由调用者设置
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 调用 OpenAI API
   */
  private async callOpenAI(
    messages: ChatMessage[],
    options: { model: string; maxTokens: number; temperature: number }
  ): Promise<LLMResponse> {
    if (!this.openaiClient) {
      throw new Error('OpenAI client not initialized');
    }

    this.logger.debug('Calling OpenAI API', undefined, {
      model: options.model,
      maxTokens: options.maxTokens,
    });

    const response = await this.openaiClient.chat.completions.create({
      model: options.model,
      max_tokens: options.maxTokens,
      temperature: options.temperature,
      messages: messages.map(m => ({
        role: m.role as 'system' | 'user' | 'assistant',
        content: m.content,
      })),
    });

    const choice = response.choices[0];
    if (!choice) {
      throw new Error('No response from OpenAI');
    }

    const promptTokens = response.usage?.prompt_tokens || 0;
    const completionTokens = response.usage?.completion_tokens || 0;

    return {
      id: response.id,
      content: choice.message.content || '',
      model: response.model,
      provider: 'openai',
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      },
      finishReason: choice.finish_reason === 'stop' ? 'stop' : 'length',
      duration: 0,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 流式调用 Anthropic
   */
  private async streamAnthropic(
    messages: ChatMessage[],
    options: { model: string; maxTokens: number; temperature: number },
    callback: StreamCallback
  ): Promise<void> {
    if (!this.anthropicClient) {
      throw new Error('Anthropic client not initialized');
    }

    const systemMessage = messages.find(m => m.role === 'system');
    const conversationMessages = messages.filter(m => m.role !== 'system');

    const stream = await this.anthropicClient.messages.stream({
      model: options.model,
      max_tokens: options.maxTokens,
      temperature: options.temperature,
      system: systemMessage?.content,
      messages: conversationMessages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    });

    for await (const event of stream) {
      if (event.type === 'content_block_delta') {
        const delta = event.delta as Anthropic.TextDelta;
        if (delta.text) {
          callback({ type: 'delta', content: delta.text });
        }
      }
    }
  }

  /**
   * 流式调用 OpenAI
   */
  private async streamOpenAI(
    messages: ChatMessage[],
    options: { model: string; maxTokens: number; temperature: number },
    callback: StreamCallback
  ): Promise<void> {
    if (!this.openaiClient) {
      throw new Error('OpenAI client not initialized');
    }

    const stream = await this.openaiClient.chat.completions.create({
      model: options.model,
      max_tokens: options.maxTokens,
      temperature: options.temperature,
      messages: messages.map(m => ({
        role: m.role as 'system' | 'user' | 'assistant',
        content: m.content,
      })),
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        callback({ type: 'delta', content: delta });
      }
    }
  }

  /**
   * 带超时执行
   */
  private async executeWithTimeout<T>(
    fn: () => Promise<T>,
    timeout: number
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Operation timed out after ${timeout}ms`));
      }, timeout);

      fn()
        .then(result => {
          clearTimeout(timer);
          resolve(result);
        })
        .catch(error => {
          clearTimeout(timer);
          reject(error);
        });
    });
  }

  /**
   * 延迟
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 获取调用历史
   */
  getCallHistory(): LLMCallRecord[] {
    return [...this.callHistory];
  }

  /**
   * 清除调用历史
   */
  clearHistory(): void {
    this.callHistory = [];
    this.logger.info('Call history cleared');
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    totalCalls: number;
    successfulCalls: number;
    failedCalls: number;
    totalTokens: number;
    totalDuration: number;
    averageDuration: number;
  } {
    const totalCalls = this.callHistory.length;
    const successfulCalls = this.callHistory.filter(r => r.response).length;
    const failedCalls = this.callHistory.filter(r => r.error).length;
    const totalTokens = this.callHistory
      .filter(r => r.response)
      .reduce((sum, r) => sum + (r.response?.usage.totalTokens || 0), 0);
    const totalDuration = this.callHistory.reduce((sum, r) => sum + r.duration, 0);

    return {
      totalCalls,
      successfulCalls,
      failedCalls,
      totalTokens,
      totalDuration,
      averageDuration: totalCalls > 0 ? totalDuration / totalCalls : 0,
    };
  }
}

/**
 * 创建 LLM 服务实例
 */
export function createLLMService(config: Partial<LLMServiceConfig> = {}): LLMService {
  return new LLMService(config);
}