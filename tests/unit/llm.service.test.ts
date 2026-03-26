/**
 * LLM 服务单元测试
 *
 * TDD: 先定义测试，再实现功能
 */

import type { ChatMessage } from '../../src/types/llm';

// 简化的测试 - 直接测试服务的核心逻辑
describe('LLMService', () => {
  describe('服务初始化', () => {
    it('应该能够在没有 API Key 时创建服务', () => {
      // 动态导入避免模块初始化问题
      const { createLLMService } = require('../../src/services/llm.service');

      const service = createLLMService({
        defaultProvider: 'anthropic',
        enableLogging: false,
      });

      expect(service).toBeDefined();
      expect(service.getCallHistory).toBeDefined();
      expect(service.complete).toBeDefined();
    });

    it('应该使用默认配置', () => {
      const { createLLMService } = require('../../src/services/llm.service');

      const service = createLLMService();
      expect(service).toBeDefined();
    });
  });

  describe('调用历史', () => {
    it('应该从空历史开始', () => {
      const { createLLMService } = require('../../src/services/llm.service');

      const service = createLLMService({ enableLogging: false });
      expect(service.getCallHistory()).toEqual([]);
    });

    it('应该能够清除历史', () => {
      const { createLLMService } = require('../../src/services/llm.service');

      const service = createLLMService({ enableLogging: false });
      service.clearHistory();
      expect(service.getCallHistory()).toEqual([]);
    });
  });

  describe('统计信息', () => {
    it('应该返回正确的初始统计', () => {
      const { createLLMService } = require('../../src/services/llm.service');

      const service = createLLMService({ enableLogging: false });
      const stats = service.getStats();

      expect(stats.totalCalls).toBe(0);
      expect(stats.successfulCalls).toBe(0);
      expect(stats.failedCalls).toBe(0);
      expect(stats.totalTokens).toBe(0);
    });
  });

  describe('错误处理', () => {
    it('应该在没有 API Key 时返回错误', async () => {
      const { createLLMService } = require('../../src/services/llm.service');

      const service = createLLMService({
        enableLogging: false,
        defaultTimeout: 1000,
      });

      const messages: ChatMessage[] = [{ role: 'user', content: 'Hello' }];
      const result = await service.complete(messages, { retries: 0 });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeDefined();
      }
    });
  });
});