/**
 * LogViewer 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { LogViewer } from '../../src/components/LogViewer';

// Mock useWebSocket hook
jest.mock('../../src/hooks/useWebSocket', () => ({
  useWebSocket: () => ({
    connected: true,
    lastMessage: { type: 'log', data: { level: 'info', message: 'Test log message' } },
    send: jest.fn(),
  }),
}));

// Mock fetch
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ data: { logs: [{ level: 'info', message: 'Test log message', timestamp: '2026-03-26T10:00:00Z' }] } }),
  })
) as jest.Mock;

describe('LogViewer', () => {
  describe('渲染', () => {
    it('应该渲染日志标题', () => {
      render(<LogViewer />);

      expect(screen.getByText('系统日志')).toBeInTheDocument();
    });

    it('应该显示连接状态', () => {
      render(<LogViewer />);

      expect(screen.getByText(/已连接/)).toBeInTheDocument();
    });

    it('应该显示日志消息', async () => {
      render(<LogViewer />);

      // 等待日志加载
      expect(await screen.findByText('Test log message')).toBeInTheDocument();
    });

    it('应该显示日志级别', async () => {
      render(<LogViewer />);

      // INFO 级别标签
      expect(await screen.findByText('INFO')).toBeInTheDocument();
    });
  });
});