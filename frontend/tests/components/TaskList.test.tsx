/**
 * TaskList 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { TaskList } from '../../src/components/TaskList';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      tasks: [
        { id: '1', name: 'Task 1', status: 'pending', priority: 'high' },
        { id: '2', name: 'Task 2', status: 'running', priority: 'medium' },
        { id: '3', name: 'Task 3', status: 'completed', priority: 'low' },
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
      render(<TaskList />);

      expect(screen.getByText('Tasks')).toBeInTheDocument();
    });

    it('应该显示任务列表', () => {
      render(<TaskList />);

      expect(screen.getByText('Task 1')).toBeInTheDocument();
      expect(screen.getByText('Task 2')).toBeInTheDocument();
      expect(screen.getByText('Task 3')).toBeInTheDocument();
    });

    it('应该显示任务状态', () => {
      render(<TaskList />);

      expect(screen.getByText('pending')).toBeInTheDocument();
      expect(screen.getByText('running')).toBeInTheDocument();
      expect(screen.getByText('completed')).toBeInTheDocument();
    });

    it('应该显示任务优先级', () => {
      render(<TaskList />);

      expect(screen.getByText('high')).toBeInTheDocument();
      expect(screen.getByText('medium')).toBeInTheDocument();
      expect(screen.getByText('low')).toBeInTheDocument();
    });

    it('应该显示任务总数', () => {
      render(<TaskList />);

      expect(screen.getByText(/Total: 3/)).toBeInTheDocument();
    });
  });
});