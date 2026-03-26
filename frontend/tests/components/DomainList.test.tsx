/**
 * DomainList 组件测试 - Domain 视图页面
 *
 * 设计文档要求 (Detailed-Design.md:246-280):
 * - 7 种状态：pending, in_progress, dev_complete, verifying, healing, done, blocked
 * - 状态转换可视化
 * - 依赖关系显示
 */

import { render, screen, within } from '@testing-library/react';
import { DomainList } from '../../src/components/DomainList';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      domains: [
        {
          id: 'DOMAIN-001',
          name: 'user-auth',
          description: '用户认证模块',
          status: 'done',
          progress: 100,
          dependencies: [],
          passes: true,
          healthScore: 92,
          createdAt: '2024-01-15T10:00:00Z',
          updatedAt: '2024-01-17T10:00:00Z',
        },
        {
          id: 'DOMAIN-002',
          name: 'realtime-chat',
          description: '实时聊天模块',
          status: 'in_progress',
          progress: 60,
          dependencies: ['DOMAIN-001'],
          passes: false,
          healthScore: 78,
          createdAt: '2024-01-16T10:00:00Z',
          updatedAt: '2024-01-17T14:00:00Z',
        },
        {
          id: 'DOMAIN-003',
          name: 'payment',
          description: '支付模块',
          status: 'blocked',
          progress: 0,
          dependencies: ['DOMAIN-001', 'DOMAIN-002'],
          passes: false,
          healthScore: 0,
          blockedReason: '依赖域未完成',
          createdAt: '2024-01-17T10:00:00Z',
          updatedAt: '2024-01-17T10:00:00Z',
        },
        {
          id: 'DOMAIN-004',
          name: 'notification',
          description: '通知模块',
          status: 'verifying',
          progress: 90,
          dependencies: ['DOMAIN-001'],
          passes: false,
          healthScore: 85,
          createdAt: '2024-01-17T08:00:00Z',
          updatedAt: '2024-01-17T16:00:00Z',
        },
      ],
      statistics: {
        total: 4,
        pending: 0,
        in_progress: 1,
        dev_complete: 0,
        verifying: 1,
        healing: 0,
        done: 1,
        blocked: 1,
      },
    },
    loading: false,
    error: null,
  }),
}));

describe('DomainList', () => {
  describe('渲染', () => {
    it('应该渲染 Domain 列表标题', () => {
      render(<DomainList />);

      expect(screen.getByText('Domain 视图')).toBeInTheDocument();
    });

    it('应该显示统计信息', () => {
      render(<DomainList />);

      expect(screen.getByText('总计: 4')).toBeInTheDocument();
      expect(screen.getByText('完成: 1')).toBeInTheDocument();
      expect(screen.getByText('阻塞: 1')).toBeInTheDocument();
    });

    it('应该显示 Domain 列表', () => {
      render(<DomainList />);

      // 使用 getAllByText 处理重复出现的文本
      expect(screen.getAllByText('DOMAIN-001').length).toBeGreaterThan(0);
      expect(screen.getAllByText('DOMAIN-002').length).toBeGreaterThan(0);
      expect(screen.getAllByText('DOMAIN-003').length).toBeGreaterThan(0);
    });
  });

  describe('Domain 状态显示', () => {
    it('应该显示 done 状态', () => {
      render(<DomainList />);

      const domain001 = screen.getByTestId('domain-DOMAIN-001');
      expect(within(domain001).getByText('done')).toBeInTheDocument();
    });

    it('应该显示 in_progress 状态', () => {
      render(<DomainList />);

      const domain002 = screen.getByTestId('domain-DOMAIN-002');
      expect(within(domain002).getByText('in_progress')).toBeInTheDocument();
    });

    it('应该显示 blocked 状态', () => {
      render(<DomainList />);

      const domain003 = screen.getByTestId('domain-DOMAIN-003');
      expect(within(domain003).getByText('blocked')).toBeInTheDocument();
    });

    it('应该显示 verifying 状态', () => {
      render(<DomainList />);

      const domain004 = screen.getByTestId('domain-DOMAIN-004');
      expect(within(domain004).getByText('verifying')).toBeInTheDocument();
    });
  });

  describe('Domain 详情', () => {
    it('应该显示 Domain 名称', () => {
      render(<DomainList />);

      expect(screen.getByText('user-auth')).toBeInTheDocument();
      expect(screen.getByText('realtime-chat')).toBeInTheDocument();
    });

    it('应该显示 Domain 描述', () => {
      render(<DomainList />);

      expect(screen.getByText('用户认证模块')).toBeInTheDocument();
      expect(screen.getByText('实时聊天模块')).toBeInTheDocument();
    });

    it('应该显示进度条', () => {
      render(<DomainList />);

      expect(screen.getByText('100%')).toBeInTheDocument();
      expect(screen.getByText('60%')).toBeInTheDocument();
    });

    it('应该显示健康度分数', () => {
      render(<DomainList />);

      expect(screen.getByText('健康度: 92')).toBeInTheDocument();
      expect(screen.getByText('健康度: 78')).toBeInTheDocument();
    });
  });

  describe('依赖关系', () => {
    it('应该显示依赖标签', () => {
      render(<DomainList />);

      // 有多个依赖标签，使用 getAllByText
      const depLabels = screen.getAllByText('依赖:');
      expect(depLabels.length).toBeGreaterThan(0);
    });

    it('应该显示依赖的 Domain', () => {
      render(<DomainList />);

      // DOMAIN-002 依赖 DOMAIN-001
      const domain002 = screen.getByTestId('domain-DOMAIN-002');
      expect(within(domain002).getByText('DOMAIN-001')).toBeInTheDocument();
    });

    it('应该显示阻塞原因', () => {
      render(<DomainList />);

      expect(screen.getByText('依赖域未完成')).toBeInTheDocument();
    });
  });

  describe('passes 状态', () => {
    it('done 状态应显示 passes=true', () => {
      render(<DomainList />);

      const domain001 = screen.getByTestId('domain-DOMAIN-001');
      expect(within(domain001).getByText('✓ Passes')).toBeInTheDocument();
    });

    it('in_progress 状态应显示 passes=false', () => {
      render(<DomainList />);

      const domain002 = screen.getByTestId('domain-DOMAIN-002');
      expect(within(domain002).getByText('✗ Not Passed')).toBeInTheDocument();
    });
  });

  describe('状态过滤', () => {
    it('应该显示状态过滤按钮', () => {
      render(<DomainList />);

      expect(screen.getByRole('button', { name: /全部/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /进行中/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /阻塞/i })).toBeInTheDocument();
    });
  });
});