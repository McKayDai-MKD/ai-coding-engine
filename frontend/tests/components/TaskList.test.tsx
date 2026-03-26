/**
 * TaskList 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { TaskList } from '../../src/components/TaskList';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      tasks: [
        { id: '1', name: 'Task 1', status: 'pending', priority: 1 },
        { id: '2', name: 'Task 2', status: 'in_progress', priority: 2 },
        { id: '3', name: 'Task 3', status: 'done', priority: 3 },
      ],
      total: 3,
    },
    loading: false,
    error: null,
  }),
}));

describe('TaskList', () => {
  describe('渲染', () => {
    it('应该渲染任务列表标题', () => {
      render(<BrowserRouter><TaskList /></BrowserRouter>);

      expect(screen.getByText('任务列表')).toBeInTheDocument();
    });

    it('应该显示任务列表', () => {
      render(<BrowserRouter><TaskList /></BrowserRouter>);

      expect(screen.getByText('Task 1')).toBeInTheDocument();
      expect(screen.getByText('Task 2')).toBeInTheDocument();
      expect(screen.getByText('Task 3')).toBeInTheDocument();
    });

    it('应该显示任务状态', () => {
      render(<BrowserRouter><TaskList /></BrowserRouter>);

      // 状态显示为中文（使用getAllByText处理多个匹配）
      expect(screen.getAllByText('待处理').length).toBeGreaterThan(0);
      expect(screen.getAllByText('执行中').length).toBeGreaterThan(0);
      expect(screen.getAllByText('已完成').length).toBeGreaterThan(0);
    });

    it('应该显示任务优先级', () => {
      render(<BrowserRouter><TaskList /></BrowserRouter>);

      // 优先级显示为 P1, P2, P3
      expect(screen.getByText('P1')).toBeInTheDocument();
      expect(screen.getByText('P2')).toBeInTheDocument();
      expect(screen.getByText('P3')).toBeInTheDocument();
    });

    it('应该显示任务总数', () => {
      render(<BrowserRouter><TaskList /></BrowserRouter>);

      // 显示任务数量（使用更具体的文本）
      expect(screen.getByText(/个任务/)).toBeInTheDocument();
    });
  });

  describe('导航', () => {
    it('任务应该可以点击跳转到详情页', () => {
      render(<BrowserRouter><TaskList /></BrowserRouter>);

      // 任务名称应该是链接
      const taskLink = screen.getByText('Task 1').closest('a');
      expect(taskLink).toHaveAttribute('href', '/tasks/1');
    });
  });
});