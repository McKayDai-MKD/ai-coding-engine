/**
 * NewRequest 组件测试
 *
 * 严格 TDD：先写测试
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { NewRequest } from '../../src/components/NewRequest';

// Mock fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

// 包装组件 with Router
const renderWithRouter = (ui: React.ReactElement) => {
  return render(<BrowserRouter>{ui}</BrowserRouter>);
};

describe('NewRequest', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  describe('渲染', () => {
    it('应该渲染需求描述输入框', () => {
      renderWithRouter(<NewRequest />);
      expect(screen.getByLabelText(/需求描述/i)).toBeInTheDocument();
    });

    it('应该渲染优先级选择器', () => {
      renderWithRouter(<NewRequest />);
      expect(screen.getByLabelText(/优先级/i)).toBeInTheDocument();
    });

    it('应该渲染类型选择器', () => {
      renderWithRouter(<NewRequest />);
      expect(screen.getByLabelText(/类型/i)).toBeInTheDocument();
    });

    it('应该渲染提交按钮', () => {
      renderWithRouter(<NewRequest />);
      expect(screen.getByRole('button', { name: /创建/i })).toBeInTheDocument();
    });

    it('应该渲染取消按钮', () => {
      renderWithRouter(<NewRequest />);
      expect(screen.getByRole('button', { name: /取消/i })).toBeInTheDocument();
    });
  });

  describe('表单验证', () => {
    it('需求描述为空时提交按钮应禁用', () => {
      renderWithRouter(<NewRequest />);
      const submitButton = screen.getByRole('button', { name: /创建/i });
      expect(submitButton).toBeDisabled();
    });

    it('输入需求描述后提交按钮应启用', async () => {
      renderWithRouter(<NewRequest />);
      const textarea = screen.getByLabelText(/需求描述/i);
      const submitButton = screen.getByRole('button', { name: /创建/i });

      await userEvent.type(textarea, '实现用户登录功能');
      expect(submitButton).not.toBeDisabled();
    });
  });

  describe('表单提交', () => {
    it('提交时应调用 API 创建任务', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { id: 'TASK-001' } }),
      });

      renderWithRouter(<NewRequest />);

      const textarea = screen.getByLabelText(/需求描述/i);
      await userEvent.type(textarea, '实现用户登录功能');

      const submitButton = screen.getByRole('button', { name: /创建/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          '/api/tasks',
          expect.objectContaining({
            method: 'POST',
            headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
            body: expect.stringContaining('实现用户登录功能'),
          })
        );
      });
    });

    it('提交成功后应显示成功消息', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { id: 'TASK-001', name: 'Test Task' } }),
      });

      renderWithRouter(<NewRequest />);

      const textarea = screen.getByLabelText(/需求描述/i);
      await userEvent.type(textarea, '实现用户登录功能');

      const submitButton = screen.getByRole('button', { name: /创建/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/成功/i)).toBeInTheDocument();
      });
    });

    it('提交失败应显示错误消息', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      renderWithRouter(<NewRequest />);

      const textarea = screen.getByLabelText(/需求描述/i);
      await userEvent.type(textarea, '实现用户登录功能');

      const submitButton = screen.getByRole('button', { name: /创建/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/失败|错误/i)).toBeInTheDocument();
      });
    });
  });

  describe('取消操作', () => {
    it('点击取消应清空表单', async () => {
      renderWithRouter(<NewRequest />);

      const textarea = screen.getByLabelText(/需求描述/i);
      await userEvent.type(textarea, '测试内容');

      const cancelButton = screen.getByRole('button', { name: /取消/i });
      await userEvent.click(cancelButton);

      expect(textarea).toHaveValue('');
    });
  });
});