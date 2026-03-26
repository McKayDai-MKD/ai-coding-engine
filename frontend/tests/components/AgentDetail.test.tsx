/**
 * AgentDetail 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AgentDetail } from '../../src/components/AgentDetail';

// Mock useParams
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ type: 'orchestrator' }),
}));

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      type: 'orchestrator',
      name: 'Orchestrator',
      status: 'running',
      description: '负责协调和调度所有其他 Agent',
      currentTask: '处理任务 TASK-123456',
      config: {
        maxConcurrentTasks: 5,
        timeout: 30000,
      },
      stats: {
        tasksCompleted: 150,
        successRate: 98.5,
        avgResponseTime: 1.2,
      },
      lastActive: '2024-01-01T10:00:00Z',
    },
    loading: false,
    error: null,
  }),
}));

const renderAgentDetail = () => {
  window.history.pushState({}, '', '/agents/orchestrator');
  return render(
    <BrowserRouter>
      <AgentDetail />
    </BrowserRouter>
  );
};

describe('AgentDetail', () => {
  describe('渲染', () => {
    it('应该渲染 Agent 名称', () => {
      renderAgentDetail();
      expect(screen.getByText('Orchestrator')).toBeInTheDocument();
    });

    it('应该显示 Agent 描述', () => {
      renderAgentDetail();
      expect(screen.getByText('负责协调和调度所有其他 Agent')).toBeInTheDocument();
    });

    it('应该显示 Agent 状态', () => {
      renderAgentDetail();
      expect(screen.getByText('状态:')).toBeInTheDocument();
    });

    it('应该显示当前任务', () => {
      renderAgentDetail();
      expect(screen.getByText('当前任务:')).toBeInTheDocument();
      expect(screen.getByText('处理任务 TASK-123456')).toBeInTheDocument();
    });
  });

  describe('配置信息', () => {
    it('应该显示配置标题', () => {
      renderAgentDetail();
      expect(screen.getByText('配置信息')).toBeInTheDocument();
    });

    it('应该显示统计信息', () => {
      renderAgentDetail();
      expect(screen.getByText('统计信息')).toBeInTheDocument();
    });
  });

  describe('操作按钮', () => {
    it('应该显示操作按钮', () => {
      renderAgentDetail();
      expect(screen.getByText('重启')).toBeInTheDocument();
      expect(screen.getByText('停止')).toBeInTheDocument();
    });
  });
});