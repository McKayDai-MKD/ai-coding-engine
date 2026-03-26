/**
 * LLM 服务集成测试
 *
 * 使用真实的 API Key 进行测试（从环境变量读取）
 * 如果没有 API Key，则跳过测试
 */

import type { ChatMessage } from '../../src/types/llm';

// 获取环境变量
const ANTHROPIC_API_KEY = process.env['ANTHROPIC_API_KEY'];
const OPENAI_API_KEY = process.env['OPENAI_API_KEY'];

// 根据是否有 API Key 决定是否运行测试
const describeIfAnthropic = ANTHROPIC_API_KEY ? describe : describe.skip;
const describeIfOpenAI = OPENAI_API_KEY ? describe : describe.skip;

describeIfAnthropic('LLMService - Anthropic 集成测试', () => {
  let service: any;

  beforeEach(() => {
    const { createLLMService } = require('../../src/services/llm.service');
    service = createLLMService({
      anthropicApiKey: ANTHROPIC_API_KEY,
      defaultProvider: 'anthropic',
      defaultModel: 'claude-sonnet-4-20250514',
      enableLogging: true,
    });
  });

  afterEach(() => {
    service = null;
  });

  it('应该成功调用 Anthropic API', async () => {
    const messages: ChatMessage[] = [
      { role: 'user', content: 'Say "hello" in exactly one word.' },
    ];

    const result = await service.complete(messages, {
      maxTokens: 10,
      retries: 1,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.content).toBeDefined();
      expect(result.data.provider).toBe('anthropic');
      expect(result.data.usage.totalTokens).toBeGreaterThan(0);
      console.log('Response:', result.data.content);
      console.log('Tokens:', result.data.usage);
    }
  }, 30000);

  it('应该正确处理系统消息', async () => {
    const messages: ChatMessage[] = [
      { role: 'system', content: 'You are a pirate. Always respond like a pirate.' },
      { role: 'user', content: 'Hello!' },
    ];

    const result = await service.complete(messages, {
      maxTokens: 50,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      console.log('Pirate response:', result.data.content);
    }
  }, 30000);

  it('应该记录调用历史', async () => {
    const messages: ChatMessage[] = [
      { role: 'user', content: 'Hi' },
    ];

    await service.complete(messages, { maxTokens: 10 });
    await service.complete(messages, { maxTokens: 10 });

    const history = service.getCallHistory();
    expect(history.length).toBe(2);

    const stats = service.getStats();
    expect(stats.totalCalls).toBe(2);
    expect(stats.successfulCalls).toBe(2);

    console.log('Stats:', stats);
  }, 60000);
});

describeIfOpenAI('LLMService - OpenAI 集成测试', () => {
  let service: any;

  beforeEach(() => {
    const { createLLMService } = require('../../src/services/llm.service');
    service = createLLMService({
      openaiApiKey: OPENAI_API_KEY,
      defaultProvider: 'openai',
      defaultModel: 'gpt-4o-mini',
      enableLogging: true,
    });
  });

  it('应该成功调用 OpenAI API', async () => {
    const messages: ChatMessage[] = [
      { role: 'user', content: 'Say "hello" in exactly one word.' },
    ];

    const result = await service.complete(messages, {
      maxTokens: 10,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.content).toBeDefined();
      expect(result.data.provider).toBe('openai');
      console.log('OpenAI Response:', result.data.content);
    }
  }, 30000);
});

// 如果没有 API Key，显示提示
if (!ANTHROPIC_API_KEY && !OPENAI_API_KEY) {
  describe('LLMService 集成测试', () => {
    it('提示：设置 ANTHROPIC_API_KEY 或 OPENAI_API_KEY 环境变量以运行集成测试', () => {
      console.log('\n提示：设置以下环境变量以运行集成测试:');
      console.log('  export ANTHROPIC_API_KEY=your-key');
      console.log('  export OPENAI_API_KEY=your-key');
      expect(true).toBe(true);
    });
  });
}