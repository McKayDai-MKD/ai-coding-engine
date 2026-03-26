/**
 * AgentList 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { AgentList } from '../../src/components/AgentList';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      agents: [
        { id: '1', name: 'Orchestrator', status: 'running', type: 'orchestrator' },
        { id: '2', name: 'Builder', status: 'idle', type: 'builder' },
        { id: '3', name: 'Verifier', status: 'running', type: 'verifier' },
      ],
      total: 3,
    },
    loading: false,
    error: null,
  }),
}));

describe('AgentList', () => {
  describe('渲染', () => {
    it('应该渲染 Agent 列表标题', () => {
      render(<AgentList />);

      expect(screen.getByText('Agents')).toBeInTheDocument();
    });

    it('应该显示 Agent 列表', () => {
      render(<AgentList />);

      expect(screen.getByText('Orchestrator')).toBeInTheDocument();
      expect(screen.getByText('Builder')).toBeInTheDocument();
      expect(screen.getByText('Verifier')).toBeInTheDocument();
    });

    it('应该显示 Agent 状态', () => {
      render(<AgentList />);

      expect(screen.getAllByText('running').length).toBe(2);
      expect(screen.getByText('idle')).toBeInTheDocument();
    });

    it('应该显示 Agent 类型', () => {
      render(<AgentList />);

      expect(screen.getByText('orchestrator')).toBeInTheDocument();
      expect(screen.getByText('builder')).toBeInTheDocument();
      expect(screen.getByText('verifier')).toBeInTheDocument();
    });

    it('应该显示 Agent 总数', () => {
      render(<AgentList />);

      expect(screen.getByText(/Total: 3/)).toBeInTheDocument();
    });
  });
});