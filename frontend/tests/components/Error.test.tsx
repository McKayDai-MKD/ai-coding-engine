/**
 * Error 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { Error } from '../../src/components/Error';

describe('Error', () => {
  describe('渲染', () => {
    it('应该渲染错误信息', () => {
      render(<Error message="发生错误" />);

      expect(screen.getByText('发生错误')).toBeInTheDocument();
    });

    it('应该显示错误图标', () => {
      render(<Error message="错误" />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('应该显示重试按钮', () => {
      render(<Error message="错误" onRetry={jest.fn()} />);

      expect(screen.getByText('重试')).toBeInTheDocument();
    });
  });

  describe('交互', () => {
    it('应该触发重试回调', () => {
      const onRetry = jest.fn();
      render(<Error message="错误" onRetry={onRetry} />);

      fireEvent.click(screen.getByText('重试'));

      expect(onRetry).toHaveBeenCalledTimes(1);
    });
  });
});