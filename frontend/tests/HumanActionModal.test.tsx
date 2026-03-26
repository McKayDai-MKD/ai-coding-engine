/**
 * HumanActionModal 组件测试
 *
 * TDD: 测试先行
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HumanActionModal } from '../src/components/HumanActionModal';

describe('HumanActionModal', () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnDiscard = jest.fn();
  const mockOnDefer = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('渲染', () => {
    it('应该显示标题和描述', () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-001',
            type: 'clarification',
            title: '需求不明确',
            description: '请提供更详细的需求描述',
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      expect(screen.getByText('需求不明确')).toBeInTheDocument();
      expect(screen.getByText('请提供更详细的需求描述')).toBeInTheDocument();
    });

    it('choice 类型应该显示选项列表', () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-002',
            type: 'choice',
            title: '选择技术方案',
            description: '请选择一个方案',
            options: [
              { id: 'opt1', label: '方案A', description: '使用React' },
              { id: 'opt2', label: '方案B', description: '使用Vue' },
            ],
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      expect(screen.getByText('方案A')).toBeInTheDocument();
      expect(screen.getByText('使用React')).toBeInTheDocument();
      expect(screen.getByText('方案B')).toBeInTheDocument();
      expect(screen.getByText('使用Vue')).toBeInTheDocument();
    });

    it('input 类型应该显示文本输入框', () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-003',
            type: 'input',
            title: '请输入API密钥',
            description: '需要您的API密钥才能继续',
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      expect(screen.getByPlaceholderText(/请输入/)).toBeInTheDocument();
    });

    it('clarification 类型应该显示澄清说明', () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-004',
            type: 'clarification',
            title: '需求需要澄清',
            description: '需求包含模糊词汇: 可能, 或者',
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      expect(screen.getByText(/需求包含模糊词汇/)).toBeInTheDocument();
    });

    it('fix_failed 类型应该显示错误详情', () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-005',
            type: 'fix_failed',
            title: '自动修复失败',
            description: '已尝试3次修复仍未通过验证',
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      expect(screen.getByText(/已尝试3次修复/)).toBeInTheDocument();
    });

    it('choice 类型应该显示选项的优缺点', () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-002',
            type: 'choice',
            title: '选择技术方案',
            description: '请选择一个方案',
            options: [
              {
                id: 'opt1',
                label: '方案A',
                description: '使用React',
                pros: ['轻量', '无依赖'],
                cons: ['需要手动处理边界情况'],
              },
              {
                id: 'opt2',
                label: '方案B',
                description: '使用Vue',
                pros: ['功能完整', '自动重连'],
                cons: ['包体积较大'],
              },
            ],
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      // 显示优点（每个选项都有一个优点标签）
      expect(screen.getAllByText(/优点/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('轻量')).toBeInTheDocument();
      expect(screen.getByText('功能完整')).toBeInTheDocument();

      // 显示缺点（每个选项都有一个缺点标签）
      expect(screen.getAllByText(/缺点/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('需要手动处理边界情况')).toBeInTheDocument();
      expect(screen.getByText('包体积较大')).toBeInTheDocument();
    });
  });

  describe('交互', () => {
    it('choice 类型选择选项后可以提交', async () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-002',
            type: 'choice',
            title: '选择方案',
            options: [
              { id: 'opt1', label: '方案A' },
              { id: 'opt2', label: '方案B' },
            ],
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      // 选择选项
      fireEvent.click(screen.getByText('方案A'));

      // 提交
      fireEvent.click(screen.getByText('提交'));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          responseType: 'choice',
          selectedOption: 'opt1',
        });
      });
    });

    it('input 类型输入文本后可以提交', async () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-003',
            type: 'input',
            title: '请输入',
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      // 输入文本
      await userEvent.type(screen.getByPlaceholderText(/请输入/), '测试输入内容');

      // 提交
      fireEvent.click(screen.getByText('提交'));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          responseType: 'input',
          inputValue: '测试输入内容',
        });
      });
    });

    it('取消应该关闭弹窗', () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-001',
            type: 'clarification',
            title: '测试',
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      fireEvent.click(screen.getByText('取消'));
      expect(mockOnCancel).toHaveBeenCalled();
    });

    it('必填字段为空时禁用提交按钮', () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-003',
            type: 'input',
            title: '请输入',
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      // 没有输入时提交按钮应该被禁用
      expect(screen.getByText('提交')).toBeDisabled();
    });

    it('点击废弃按钮应该调用 onDiscard', () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-001',
            type: 'clarification',
            title: '测试',
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      fireEvent.click(screen.getByText('废弃任务'));
      expect(mockOnDiscard).toHaveBeenCalledWith('ACTION-001');
    });

    it('点击延后按钮应该调用 onDefer', () => {
      render(
        <HumanActionModal
          action={{
            id: 'ACTION-001',
            type: 'clarification',
            title: '测试',
            status: 'pending',
          }}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          onDiscard={mockOnDiscard}
          onDefer={mockOnDefer}
        />
      );

      fireEvent.click(screen.getByText('延后处理'));
      expect(mockOnDefer).toHaveBeenCalledWith('ACTION-001');
    });
  });
});