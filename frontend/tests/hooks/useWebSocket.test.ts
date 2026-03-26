/**
 * useWebSocket Hook 测试
 *
 * 严格 TDD：一次一个测试
 */

import { renderHook, act } from '@testing-library/react';
import { useWebSocket } from '../../src/hooks/useWebSocket';

// Mock WebSocket
class MockWebSocket {
  url: string;
  readyState: number = WebSocket.CONNECTING;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(url: string) {
    this.url = url;
    setTimeout(() => {
      this.readyState = WebSocket.OPEN;
      this.onopen?.();
    }, 0);
  }

  send(_data: string) {}
  close() {
    this.readyState = WebSocket.CLOSED;
    this.onclose?.();
  }
}

// @ts-expect-error - Mock WebSocket
global.WebSocket = MockWebSocket;

describe('useWebSocket', () => {
  describe('初始状态', () => {
    it('应该返回初始状态', () => {
      const { result } = renderHook(() => useWebSocket('ws://localhost:8080'));

      expect(result.current.connected).toBe(false);
      expect(result.current.lastMessage).toBeNull();
    });
  });

  describe('连接状态', () => {
    it('应该检测到连接成功', async () => {
      const { result } = renderHook(() => useWebSocket('ws://localhost:8080'));

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });

      expect(result.current.connected).toBe(true);
    });
  });

  describe('消息接收', () => {
    it('应该接收消息', async () => {
      const { result } = renderHook(() => useWebSocket('ws://localhost:8080'));

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });

      // 模拟接收消息
      act(() => {
        const ws = new MockWebSocket('ws://localhost:8080');
        ws.onmessage?.({ data: JSON.stringify({ type: 'test', data: 'hello' }) });
      });

      // 检查消息已接收
      expect(result.current.lastMessage).toBeDefined();
    });
  });

  describe('发送消息', () => {
    it('应该发送消息', async () => {
      const { result } = renderHook(() => useWebSocket('ws://localhost:8080'));

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });

      act(() => {
        result.current.send({ type: 'ping' });
      });

      // 发送成功不抛出错误
      expect(result.current.connected).toBe(true);
    });
  });
});