/**
 * Loading 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { Loading } from '../../src/components/Loading';

describe('Loading', () => {
  describe('渲染', () => {
    it('应该渲染加载指示器', () => {
      render(<Loading />);

      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('应该显示默认加载文本', () => {
      render(<Loading />);

      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('应该显示自定义加载文本', () => {
      render(<Loading text="请稍候..." />);

      expect(screen.getByText('请稍候...')).toBeInTheDocument();
    });
  });
});