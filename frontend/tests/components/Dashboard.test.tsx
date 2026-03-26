/**
 * Dashboard 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { Dashboard } from '../../src/components/Dashboard';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      status: 'healthy',
      agents: { active: 3, total: 5 },
      tasks: { pending: 10, running: 2, completed: 50 },
      memory: { used: '512MB', total: '1GB' },
    },
    loading: false,
    error: null,
  }),
}));

describe('Dashboard', () => {
  describe('渲染', () => {
    it('应该渲染标题', () => {
      render(<Dashboard />);

      expect(screen.getByText('AI Coding Dashboard')).toBeInTheDocument();
    });

    it('应该显示系统状态', () => {
      render(<Dashboard />);

      expect(screen.getByText('healthy')).toBeInTheDocument();
    });

    it('应该显示 Agent 统计', () => {
      render(<Dashboard />);

      expect(screen.getByText('Agents')).toBeInTheDocument();
      expect(screen.getByText('3 / 5')).toBeInTheDocument();
    });

    it('应该显示任务统计', () => {
      render(<Dashboard />);

      expect(screen.getByText('Tasks')).toBeInTheDocument();
    });

    it('应该显示内存使用', () => {
      render(<Dashboard />);

      expect(screen.getByText('Memory')).toBeInTheDocument();
    });
  });
});