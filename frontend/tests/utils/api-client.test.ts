/**
 * API Client 测试
 *
 * 严格 TDD：一次一个测试
 */

import { ApiClient } from '../../src/utils/api-client';

describe('ApiClient', () => {
  describe('实例创建', () => {
    it('应该创建 ApiClient 实例', () => {
      const client = new ApiClient();

      expect(client).toBeDefined();
    });
  });

  describe('GET 请求', () => {
    it('应该发送 GET 请求', async () => {
      const client = new ApiClient();

      // Mock fetch
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ data: 'test' }),
      });

      const result = await client.get('/api/health');

      expect(result).toEqual({ data: 'test' });
    });
  });

  describe('POST 请求', () => {
    it('应该发送 POST 请求', async () => {
      const client = new ApiClient();

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ id: 1 }),
      });

      const result = await client.post('/api/tasks', { name: 'task1' });

      expect(result).toEqual({ id: 1 });
    });
  });

  describe('错误处理', () => {
    it('应该处理请求错误', async () => {
      const client = new ApiClient();

      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      });

      await expect(client.get('/api/nonexistent')).rejects.toThrow();
    });
  });
});