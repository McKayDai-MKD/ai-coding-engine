/**
 * AgentList 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AgentList } from '../../src/components/AgentList';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      agents: [
        { type: 'orchestrator', status: 'running', lastActivity: '2024-01-01T10:00:00Z', logs: [] },
        { type: 'builder', status: 'idle', lastActivity: '2024-01-01T10:00:00Z', logs: [] },
        { type: 'verifier', status: 'running', lastActivity: '2024-01-01T10:00:00Z', logs: [] },
      ],
      total: 3,
    },
    loading: false,
    error: null,
  }),
}));

const renderWithRouter = (ui: React.ReactElement) => {
  return render(<BrowserRouter>{ui}</BrowserRouter>);
};

describe('AgentList', () => {
  describe('渲染', () => {
    it('应该渲染 Agents 标题', () => {
      renderWithRouter(<AgentList />);
      expect(screen.getByText(/Agents/i)).toBeInTheDocument();
    });

    it('应该显示 Agent 卡片网格', () => {
      renderWithRouter(<AgentList />);
      expect(screen.getByText('Orchestrator')).toBeInTheDocument();
      expect(screen.getByText('Builder')).toBeInTheDocument();
      expect(screen.getByText('Verifier')).toBeInTheDocument();
    });

    it('应该显示 Agent 状态徽章', () => {
      renderWithRouter(<AgentList />);
      // StatusBadge 组件会显示中文
      expect(screen.getAllByText('运行中').length).toBe(2);
      expect(screen.getByText('空闲')).toBeInTheDocument();
    });

    it('应该显示查看详情按钮', () => {
      renderWithRouter(<AgentList />);
      expect(screen.getAllByText('详情').length).toBe(3);
    });

    it('应该显示 Agent 数量统计', () => {
      renderWithRouter(<AgentList />);
      // 统计区域显示运行中和空闲状态
      const statsSection = screen.getByText(/个运行中/);
      expect(statsSection).toBeInTheDocument();
    });
  });
});