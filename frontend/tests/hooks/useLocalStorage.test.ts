/**
 * useLocalStorage Hook 测试
 *
 * 严格 TDD：一次一个测试
 */

import { renderHook, act } from '@testing-library/react';
import { useLocalStorage } from '../../src/hooks/useLocalStorage';

describe('useLocalStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('初始状态', () => {
    it('应该返回默认值', () => {
      const { result } = renderHook(() => useLocalStorage('key', 'default'));

      expect(result.current[0]).toBe('default');
    });

    it('应该返回存储的值', () => {
      localStorage.setItem('key', JSON.stringify('stored'));

      const { result } = renderHook(() => useLocalStorage('key', 'default'));

      expect(result.current[0]).toBe('stored');
    });
  });

  describe('设置值', () => {
    it('应该更新值', () => {
      const { result } = renderHook(() => useLocalStorage('key', 'default'));

      act(() => {
        result.current[1]('new value');
      });

      expect(result.current[0]).toBe('new value');
      expect(JSON.parse(localStorage.getItem('key')!)).toBe('new value');
    });

    it('应该支持函数更新', () => {
      const { result } = renderHook(() => useLocalStorage('key', 1));

      act(() => {
        result.current[1]((prev) => prev + 1);
      });

      expect(result.current[0]).toBe(2);
    });
  });

  describe('删除值', () => {
    it('应该删除值', () => {
      const { result } = renderHook(() => useLocalStorage('key', 'default'));

      act(() => {
        result.current[1]('new value');
      });

      act(() => {
        result.current[2]();
      });

      expect(result.current[0]).toBe('default');
      expect(localStorage.getItem('key')).toBeNull();
    });
  });
});