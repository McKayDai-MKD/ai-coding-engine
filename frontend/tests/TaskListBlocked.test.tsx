/**
 * TaskList - Blocked Task Operations Tests
 *
 * 测试任务列表中对blocked任务的操作
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { TaskList } from '../src/components/TaskList';

// Mock useApi hook
jest.mock('../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      tasks: [
        {
          id: 'TASK-001',
          name: '待处理任务',
          status: 'pending',
          priority: 2,
          createdAt: '2026-03-26T10:00:00.000Z',
        },
        {
          id: 'TASK-002',
          name: '已阻塞任务',
          status: 'blocked',
          priority: 2,
          createdAt: '2026-03-26T09:00:00.000Z',
        },
        {
          id: 'TASK-003',
          name: '另一个阻塞任务',
          status: 'blocked',
          priority: 1,
          createdAt: '2026-03-26T08:00:00.000Z',
        },
      ],
      total: 3,
    },
    loading: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

describe('TaskList - Blocked Task Operations', () => {
  it('应该显示blocked任务的阻塞原因', () => {
    render(<TaskList />);

    // blocked任务应该显示"已阻塞"状态
    expect(screen.getByText('已阻塞')).toBeInTheDocument();
  });

  it('blocked任务应该显示"解除阻塞"按钮', () => {
    render(<TaskList />);

    // 查找所有"解除阻塞"按钮
    const unblockButtons = screen.getAllByText('解除阻塞');
    expect(unblockButtons.length).toBe(2); // 有2个blocked任务
  });

  it('点击"解除阻塞"按钮应该触发回调', () => {
    // 这个测试需要在组件实现后调整
    render(<TaskList />);

    const unblockButtons = screen.getAllByText('解除阻塞');
    fireEvent.click(unblockButtons[0]);

    // 验证回调被调用（需要组件支持onUnblock prop）
  });

  it('pending任务不应该显示"解除阻塞"按钮', () => {
    render(<TaskList />);

    // pending任务行中应该没有"解除阻塞"按钮
    const taskRows = screen.getAllByRole('listitem');
    // 第一行是pending任务
    expect(taskRows[0]).not.toHaveTextContent('解除阻塞');
  });

  it('应该按状态排序：blocked任务优先显示', () => {
    render(<TaskList />);

    // 获取所有任务名称
    const taskNames = screen.getAllByText(/任务$/);
    // blocked任务应该在前面
    expect(taskNames[0]).toHaveTextContent('已阻塞任务');
  });
});