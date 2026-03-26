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

describe('LogViewer', () => {
  describe('渲染', () => {
    it('应该渲染日志标题', () => {
      render(<LogViewer />);

      expect(screen.getByText('Logs')).toBeInTheDocument();
    });

    it('应该显示连接状态', () => {
      render(<LogViewer />);

      expect(screen.getByText(/Connected/)).toBeInTheDocument();
    });

    it('应该显示日志消息', () => {
      render(<LogViewer />);

      expect(screen.getByText('Test log message')).toBeInTheDocument();
    });

    it('应该显示日志级别', () => {
      render(<LogViewer />);

      expect(screen.getByText('info')).toBeInTheDocument();
    });
  });
});