/**
 * HealthStatus 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import { HealthStatus } from '../../src/components/HealthStatus';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      status: 'healthy',
      uptime: 3600,
      version: '1.0.0',
      checks: {
        database: { status: 'ok', latency: 5 },
        redis: { status: 'ok', latency: 2 },
        llm: { status: 'ok', latency: 100 },
      },
    },
    loading: false,
    error: null,
  }),
}));

describe('HealthStatus', () => {
  describe('渲染', () => {
    it('应该渲染健康状态标题', () => {
      render(<HealthStatus />);

      expect(screen.getByText('System Health')).toBeInTheDocument();
    });

    it('应该显示整体状态', () => {
      render(<HealthStatus />);

      expect(screen.getByText('healthy')).toBeInTheDocument();
    });

    it('应该显示运行时间', () => {
      render(<HealthStatus />);

      expect(screen.getByText(/Uptime:/)).toBeInTheDocument();
    });

    it('应该显示版本', () => {
      render(<HealthStatus />);

      expect(screen.getByText(/Version:/)).toBeInTheDocument();
    });

    it('应该显示检查项', () => {
      render(<HealthStatus />);

      expect(screen.getByText('database')).toBeInTheDocument();
      expect(screen.getByText('redis')).toBeInTheDocument();
      expect(screen.getByText('llm')).toBeInTheDocument();
    });
  });
});