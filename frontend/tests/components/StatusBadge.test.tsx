/**
 * StatusBadge 组件测试
 *
 * 严格 TDD：先写测试
 */

import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../../src/components/StatusBadge';

describe('StatusBadge', () => {
  describe('渲染', () => {
    it('应该渲染默认中文状态文本', () => {
      render(<StatusBadge status="running" />);
      expect(screen.getByText('运行中')).toBeInTheDocument();
    });

    it('可以自定义标签文本', () => {
      render(<StatusBadge status="running" label="running" />);
      expect(screen.getByText('running')).toBeInTheDocument();
    });

    it('应该显示自定义标签', () => {
      render(<StatusBadge status="running" label="自定义文本" />);
      expect(screen.getByText('自定义文本')).toBeInTheDocument();
    });
  });

  describe('状态样式', () => {
    it('running 状态应该有绿色样式', () => {
      const { container } = render(<StatusBadge status="running" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toMatch(/running|success|green/i);
    });

    it('idle 状态应该有灰色样式', () => {
      const { container } = render(<StatusBadge status="idle" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toMatch(/idle|default|gray/i);
    });

    it('error 状态应该有红色样式', () => {
      const { container } = render(<StatusBadge status="error" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toMatch(/error|danger|red/i);
    });

    it('pending 状态应该有黄色样式', () => {
      const { container } = render(<StatusBadge status="pending" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toMatch(/pending|warning|yellow/i);
    });
  });

  describe('尺寸', () => {
    it('默认尺寸为 medium', () => {
      const { container } = render(<StatusBadge status="running" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toMatch(/medium/i);
    });

    it('可以设置 small 尺寸', () => {
      const { container } = render(<StatusBadge status="running" size="small" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toMatch(/small/i);
    });

    it('可以设置 large 尺寸', () => {
      const { container } = render(<StatusBadge status="running" size="large" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge.className).toMatch(/large/i);
    });
  });

  describe('自定义样式', () => {
    it('可以接受自定义 className', () => {
      const { container } = render(<StatusBadge status="running" className="custom-class" />);
      const badge = container.firstChild as HTMLElement;
      expect(badge).toHaveClass('custom-class');
    });
  });
});