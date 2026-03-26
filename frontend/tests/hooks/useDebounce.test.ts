/**
 * useDebounce Hook 测试
 *
 * 严格 TDD：一次一个测试
 */

import { renderHook, act } from '@testing-library/react';
import { useDebounce } from '../../src/hooks/useDebounce';

jest.useFakeTimers();

describe('useDebounce', () => {
  describe('防抖功能', () => {
    it('应该返回初始值', () => {
      const { result } = renderHook(() => useDebounce('test', 500));

      expect(result.current).toBe('test');
    });

    it('应该在延迟后更新值', () => {
      const { result, rerender } = renderHook(
        ({ value, delay }) => useDebounce(value, delay),
        { initialProps: { value: 'initial', delay: 500 } }
      );

      expect(result.current).toBe('initial');

      rerender({ value: 'updated', delay: 500 });

      // 还没更新
      expect(result.current).toBe('initial');

      // 快进时间
      act(() => {
        jest.advanceTimersByTime(500);
      });

      expect(result.current).toBe('updated');
    });

    it('应该取消之前的更新', () => {
      const { result, rerender } = renderHook(
        ({ value, delay }) => useDebounce(value, delay),
        { initialProps: { value: 'initial', delay: 500 } }
      );

      rerender({ value: 'first', delay: 500 });
      rerender({ value: 'second', delay: 500 });

      act(() => {
        jest.advanceTimersByTime(500);
      });

      // 只有最后一个值生效
      expect(result.current).toBe('second');
    });
  });
});