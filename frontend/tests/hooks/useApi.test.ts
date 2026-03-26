/**
 * useApi Hook 测试
 *
 * 严格 TDD：一次一个测试
 */

import { renderHook, waitFor } from '@testing-library/react';
import { useApi } from '../../src/hooks/useApi';

describe('useApi', () => {
  describe('初始状态', () => {
    it('应该返回初始状态', () => {
      global.fetch = jest.fn();

      const { result } = renderHook(() => useApi('/api/health'));

      expect(result.current.data).toBeNull();
      expect(result.current.loading).toBe(true);
      expect(result.current.error).toBeNull();
    });
  });

  describe('数据获取', () => {
    it('应该成功获取数据', async () => {
      // API 返回格式: { success: true, data: { ... } }
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, data: { status: 'ok' } }),
      });

      const { result } = renderHook(() => useApi('/api/health'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      // useApi 会提取 data 字段
      expect(result.current.data).toEqual({ status: 'ok' });
      expect(result.current.error).toBeNull();
    });
  });

  describe('错误处理', () => {
    it('应该处理请求错误', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      const { result } = renderHook(() => useApi('/api/error'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.data).toBeNull();
    });
  });
});