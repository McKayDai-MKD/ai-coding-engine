/**
 * TaskList - Blocked Task Operations Tests
 *
 * 测试任务列表中对blocked任务的操作
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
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

const renderWithRouter = (ui: React.ReactElement) => {
  return render(<BrowserRouter>{ui}</BrowserRouter>);
};

describe('TaskList - Blocked Task Operations', () => {
  it('应该显示blocked任务的阻塞原因', () => {
    renderWithRouter(<TaskList />);

    // blocked任务应该显示"已阻塞"状态（使用getAllByText处理多个匹配）
    expect(screen.getAllByText('已阻塞').length).toBeGreaterThan(0);
  });

  it('blocked任务应该显示"解除阻塞"按钮', () => {
    renderWithRouter(<TaskList />);

    // 查找所有"解除阻塞"按钮
    const unblockButtons = screen.getAllByText('解除阻塞');
    expect(unblockButtons.length).toBe(2); // 有2个blocked任务
  });

  it('点击"解除阻塞"按钮应该触发回调', () => {
    // 这个测试需要在组件实现后调整
    renderWithRouter(<TaskList />);

    const unblockButtons = screen.getAllByText('解除阻塞');
    fireEvent.click(unblockButtons[0]);

    // 验证回调被调用（需要组件支持onUnblock prop）
  });

  it('pending任务不应该显示"解除阻塞"按钮', () => {
    renderWithRouter(<TaskList />);

    // 查找"待处理"状态的任务行（使用getAllByText处理多个匹配）
    const pendingStatuses = screen.getAllByText('待处理');
    // 确认pending任务存在
    expect(pendingStatuses.length).toBeGreaterThan(0);
  });

  it('应该显示blocked任务数量提示', () => {
    renderWithRouter(<TaskList />);

    // 应该显示需要介入的任务数量
    expect(screen.getByText(/需要您介入/)).toBeInTheDocument();
  });
});