/**
 * OllamaService 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('OllamaService', () => {
  describe('实例创建', () => {
    it('应该创建 OllamaService 实例', () => {
      const { createOllamaService } = require('../../src/services/ollama.service');
      const ollama = createOllamaService();

      expect(ollama).toBeDefined();
    });
  });

  describe('配置', () => {
    it('应该设置基础 URL', () => {
      const { createOllamaService } = require('../../src/services/ollama.service');
      const ollama = createOllamaService({ baseUrl: 'http://localhost:11434' });

      expect(ollama.getBaseUrl()).toBe('http://localhost:11434');
    });

    it('应该使用默认 URL', () => {
      const { createOllamaService } = require('../../src/services/ollama.service');
      const ollama = createOllamaService();

      expect(ollama.getBaseUrl()).toBe('http://localhost:11434');
    });
  });

  describe('模型管理', () => {
    it('应该列出可用模型', async () => {
      const { createOllamaService } = require('../../src/services/ollama.service');
      const ollama = createOllamaService();

      const models = await ollama.listModels();

      expect(models).toBeDefined();
      expect(Array.isArray(models)).toBe(true);
    });

    it('应该检查模型是否存在', async () => {
      const { createOllamaService } = require('../../src/services/ollama.service');
      const ollama = createOllamaService();

      // 模拟模型列表
      ollama._setModels([{ name: 'llama2' }, { name: 'codellama' }]);

      expect(ollama.hasModel('llama2')).toBe(true);
      expect(ollama.hasModel('nonexistent')).toBe(false);
    });
  });

  describe('生成请求', () => {
    it('应该构建生成请求', async () => {
      const { createOllamaService } = require('../../src/services/ollama.service');
      const ollama = createOllamaService();

      const request = ollama.buildGenerateRequest({
        model: 'llama2',
        prompt: 'Hello, world!',
      });

      expect(request.model).toBe('llama2');
      expect(request.prompt).toBe('Hello, world!');
      expect(request.stream).toBe(false);
    });

    it('应该支持流式生成', async () => {
      const { createOllamaService } = require('../../src/services/ollama.service');
      const ollama = createOllamaService();

      const request = ollama.buildGenerateRequest({
        model: 'llama2',
        prompt: 'Hello',
        stream: true,
      });

      expect(request.stream).toBe(true);
    });
  });

  describe('聊天请求', () => {
    it('应该构建聊天请求', async () => {
      const { createOllamaService } = require('../../src/services/ollama.service');
      const ollama = createOllamaService();

      const request = ollama.buildChatRequest({
        model: 'llama2',
        messages: [
          { role: 'user', content: 'Hello' },
        ],
      });

      expect(request.model).toBe('llama2');
      expect(request.messages.length).toBe(1);
    });
  });

  describe('嵌入请求', () => {
    it('应该构建嵌入请求', async () => {
      const { createOllamaService } = require('../../src/services/ollama.service');
      const ollama = createOllamaService();

      const request = ollama.buildEmbeddingRequest({
        model: 'llama2',
        prompt: 'Hello',
      });

      expect(request.model).toBe('llama2');
      expect(request.prompt).toBe('Hello');
    });
  });

  describe('模型拉取', () => {
    it('应该构建拉取请求', async () => {
      const { createOllamaService } = require('../../src/services/ollama.service');
      const ollama = createOllamaService();

      const result = await ollama.pullModel('llama2');

      expect(result.name).toBe('llama2');
      expect(result.status).toBeDefined();
    });
  });
});