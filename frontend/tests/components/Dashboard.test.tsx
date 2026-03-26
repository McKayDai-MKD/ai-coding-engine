/**
 * Dashboard 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Dashboard } from '../../src/components/Dashboard';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      status: 'healthy',
      agents: { active: 3, total: 5 },
      tasks: { pending: 10, running: 2, completed: 50 },
      memory: { used: '512MB', total: '1GB' },
      uptime: 3600,
    },
    loading: false,
    error: null,
  }),
}));

const renderWithRouter = (ui: React.ReactElement) => {
  return render(<BrowserRouter>{ui}</BrowserRouter>);
};

describe('Dashboard', () => {
  describe('渲染', () => {
    it('应该渲染标题', () => {
      renderWithRouter(<Dashboard />);
      expect(screen.getByText('系统概览')).toBeInTheDocument();
    });

    it('应该显示系统状态卡片', () => {
      renderWithRouter(<Dashboard />);
      expect(screen.getByText('系统状态')).toBeInTheDocument();
    });

    it('应该显示 Agent 统计', () => {
      renderWithRouter(<Dashboard />);
      expect(screen.getByText('Agents')).toBeInTheDocument();
    });

    it('应该显示任务统计', () => {
      renderWithRouter(<Dashboard />);
      expect(screen.getByText('任务')).toBeInTheDocument();
      expect(screen.getByText(/10 待处理/)).toBeInTheDocument();
    });

    it('应该显示快速操作', () => {
      renderWithRouter(<Dashboard />);
      expect(screen.getByText('快速操作')).toBeInTheDocument();
      expect(screen.getByText('新建开发需求')).toBeInTheDocument();
    });
  });
});