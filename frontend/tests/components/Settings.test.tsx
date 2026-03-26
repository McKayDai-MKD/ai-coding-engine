/**
 * Settings 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { Settings } from '../../src/components/Settings';

// Mock useLocalStorage hook
jest.mock('../../src/hooks/useLocalStorage', () => ({
  useLocalStorage: (_key: string, defaultValue: unknown) => {
    const value = defaultValue;
    const setValue = jest.fn();
    const removeValue = jest.fn();
    return [value, setValue, removeValue];
  },
}));

describe('Settings', () => {
  describe('渲染', () => {
    it('应该渲染设置标题', () => {
      render(<Settings />);

      expect(screen.getByText('Settings')).toBeInTheDocument();
    });

    it('应该显示 API URL 设置', () => {
      render(<Settings />);

      expect(screen.getByLabelText(/API URL/)).toBeInTheDocument();
    });

    it('应该显示 WebSocket URL 设置', () => {
      render(<Settings />);

      expect(screen.getByLabelText(/WebSocket URL/)).toBeInTheDocument();
    });

    it('应该显示保存按钮', () => {
      render(<Settings />);

      expect(screen.getByText('保存')).toBeInTheDocument();
    });
  });

  describe('交互', () => {
    it('应该更新 API URL', () => {
      render(<Settings />);

      const input = screen.getByLabelText(/API URL/);
      fireEvent.change(input, { target: { value: 'http://localhost:4000' } });

      expect(input).toHaveValue('http://localhost:4000');
    });
  });
});