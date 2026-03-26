/**
 * TaskDetail 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { TaskDetail } from '../../src/components/TaskDetail';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      id: 'TASK-123456',
      description: '实现用户登录功能',
      status: 'running',
      priority: 'high',
      type: 'feature',
      createdAt: '2024-01-01T10:00:00Z',
      agents: [
        { type: 'Planner', status: 'completed', message: '规划完成', timestamp: '2024-01-01T10:01:00Z' },
        { type: 'Builder', status: 'running', message: '正在实现登录组件', timestamp: '2024-01-01T10:02:00Z' },
        { type: 'Verifier', status: 'pending', message: '等待中', timestamp: null },
        { type: 'Healer', status: 'pending', message: '等待中', timestamp: null },
      ],
      logs: [
        { time: '10:02:15', agent: 'Builder', message: '正在创建登录组件...' },
        { time: '10:02:18', agent: 'Builder', message: '写入文件 src/auth/login.ts' },
      ],
    },
    loading: false,
    error: null,
  }),
}));

// Helper to render with memory router for specific route
const renderTaskDetail = () => {
  window.history.pushState({}, '', '/tasks/TASK-123456');
  return render(
    <BrowserRouter>
      <TaskDetail />
    </BrowserRouter>
  );
};

describe('TaskDetail', () => {
  describe('渲染', () => {
    it('应该渲染任务ID标题', () => {
      renderTaskDetail();
      expect(screen.getByText(/任务 #TASK-123456/)).toBeInTheDocument();
    });

    it('应该显示任务状态', () => {
      renderTaskDetail();
      expect(screen.getByText('状态:')).toBeInTheDocument();
    });

    it('应该显示任务优先级', () => {
      renderTaskDetail();
      expect(screen.getByText('优先级:')).toBeInTheDocument();
    });

    it('应该显示创建时间', () => {
      renderTaskDetail();
      expect(screen.getByText('创建时间:')).toBeInTheDocument();
    });

    it('应该显示需求描述', () => {
      renderTaskDetail();
      expect(screen.getByText('需求描述:')).toBeInTheDocument();
      expect(screen.getByText('实现用户登录功能')).toBeInTheDocument();
    });
  });

  describe('Agent执行流程', () => {
    it('应该显示Agent执行流程标题', () => {
      renderTaskDetail();
      expect(screen.getByText('Agent 执行流程')).toBeInTheDocument();
    });

    it('应该显示所有Agent', () => {
      renderTaskDetail();
      expect(screen.getByText('Planner')).toBeInTheDocument();
      expect(screen.getByText('Builder')).toBeInTheDocument();
      expect(screen.getByText('Verifier')).toBeInTheDocument();
      expect(screen.getByText('Healer')).toBeInTheDocument();
    });

    it('应该显示Agent状态消息', () => {
      renderTaskDetail();
      expect(screen.getByText('规划完成')).toBeInTheDocument();
      expect(screen.getByText('正在实现登录组件')).toBeInTheDocument();
    });
  });

  describe('执行日志', () => {
    it('应该显示执行日志标题', () => {
      renderTaskDetail();
      expect(screen.getByText('执行日志')).toBeInTheDocument();
    });

    it('应该显示日志内容', () => {
      renderTaskDetail();
      expect(screen.getByText(/正在创建登录组件/)).toBeInTheDocument();
      expect(screen.getByText(/写入文件/)).toBeInTheDocument();
    });
  });
});