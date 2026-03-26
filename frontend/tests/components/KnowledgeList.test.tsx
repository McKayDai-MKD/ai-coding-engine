/**
 * KnowledgeList 组件测试 - 知识库浏览界面
 *
 * 设计文档要求 (Detailed-Design.md:877-1003):
 * - 知识条目列表
 * - 标签索引
 * - 知识评分
 * - 搜索功能
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { KnowledgeList } from '../../src/components/KnowledgeList';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      entries: [
        {
          id: 'TEC-001',
          title: 'WebSocket 连接稳定性',
          summary: '使用心跳机制和指数退避保持连接稳定',
          content: '# WebSocket 连接稳定性\n\n## 问题\n连接断开后无法自动重连\n\n## 解决方案\n添加心跳机制...',
          tags: ['websocket', 'realtime', 'connection'],
          type: 'technical',
          relatedDomains: ['DOMAIN-002'],
          usageCount: 15,
          helpfulnessScore: 12,
          createdAt: '2024-01-15T10:00:00Z',
          updatedAt: '2024-01-17T10:00:00Z',
        },
        {
          id: 'TEC-002',
          title: 'JWT Token 管理',
          summary: '安全地存储和刷新 JWT Token',
          content: '# JWT Token 管理\n\n## 最佳实践\n...',
          tags: ['auth', 'jwt', 'security'],
          type: 'technical',
          relatedDomains: ['DOMAIN-001'],
          usageCount: 23,
          helpfulnessScore: 18,
          createdAt: '2024-01-14T10:00:00Z',
          updatedAt: '2024-01-16T10:00:00Z',
        },
        {
          id: 'PAT-001',
          title: 'React 状态管理模式',
          summary: '使用 Context + useReducer 进行状态管理',
          content: '# React 状态管理模式\n\n...',
          tags: ['react', 'state', 'pattern'],
          type: 'pattern',
          relatedDomains: ['DOMAIN-003'],
          usageCount: 8,
          helpfulnessScore: 6,
          createdAt: '2024-01-16T10:00:00Z',
          updatedAt: '2024-01-17T10:00:00Z',
        },
      ],
      statistics: {
        totalEntries: 3,
        byType: {
          technical: 2,
          pattern: 1,
          best_practice: 0,
        },
        totalUsage: 46,
        avgHelpfulness: 12,
      },
      tags: ['websocket', 'realtime', 'connection', 'auth', 'jwt', 'security', 'react', 'state', 'pattern'],
    },
    loading: false,
    error: null,
  }),
}));

describe('KnowledgeList', () => {
  describe('渲染', () => {
    it('应该渲染知识库标题', () => {
      render(<KnowledgeList />);

      expect(screen.getByText('知识库')).toBeInTheDocument();
    });

    it('应该显示统计信息', () => {
      render(<KnowledgeList />);

      expect(screen.getByText('总计: 3')).toBeInTheDocument();
      expect(screen.getByText(/使用次数/)).toBeInTheDocument();
    });

    it('应该显示知识条目列表', () => {
      render(<KnowledgeList />);

      expect(screen.getByText('WebSocket 连接稳定性')).toBeInTheDocument();
      expect(screen.getByText('JWT Token 管理')).toBeInTheDocument();
      expect(screen.getByText('React 状态管理模式')).toBeInTheDocument();
    });
  });

  describe('知识条目详情', () => {
    it('应该显示条目标题', () => {
      render(<KnowledgeList />);

      expect(screen.getByText('WebSocket 连接稳定性')).toBeInTheDocument();
    });

    it('应该显示条目摘要', () => {
      render(<KnowledgeList />);

      expect(screen.getByText('使用心跳机制和指数退避保持连接稳定')).toBeInTheDocument();
    });

    it('应该显示条目标签', () => {
      render(<KnowledgeList />);

      // 标签可能出现多次
      expect(screen.getAllByText('websocket').length).toBeGreaterThan(0);
      expect(screen.getAllByText('jwt').length).toBeGreaterThan(0);
    });

    it('应该显示条目类型', () => {
      render(<KnowledgeList />);

      // 类型在多个地方显示
      expect(screen.getAllByText('technical').length).toBeGreaterThan(0);
      expect(screen.getAllByText('pattern').length).toBeGreaterThan(0);
    });

    it('应该显示使用次数', () => {
      render(<KnowledgeList />);

      expect(screen.getByText('使用: 15')).toBeInTheDocument();
      expect(screen.getByText('使用: 23')).toBeInTheDocument();
    });

    it('应该显示帮助度评分', () => {
      render(<KnowledgeList />);

      expect(screen.getByText('评分: 12')).toBeInTheDocument();
      expect(screen.getByText('评分: 18')).toBeInTheDocument();
    });
  });

  describe('搜索功能', () => {
    it('应该显示搜索框', () => {
      render(<KnowledgeList />);

      expect(screen.getByPlaceholderText('搜索知识...')).toBeInTheDocument();
    });

    it('应该显示搜索按钮', () => {
      render(<KnowledgeList />);

      // 搜索按钮
      const searchButtons = screen.getAllByRole('button', { name: '搜索' });
      expect(searchButtons.length).toBeGreaterThan(0);
    });
  });

  describe('标签过滤', () => {
    it('应该显示标签列表', () => {
      render(<KnowledgeList />);

      expect(screen.getByText('标签')).toBeInTheDocument();
    });

    it('应该显示可点击的标签', () => {
      render(<KnowledgeList />);

      // websocket 标签出现多次（标签云 + 条目标签）
      const websocketTags = screen.getAllByText('websocket');
      expect(websocketTags.length).toBeGreaterThan(0);
    });
  });

  describe('类型过滤', () => {
    it('应该显示类型过滤选项', () => {
      render(<KnowledgeList />);

      expect(screen.getByRole('button', { name: '全部' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '技术' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '模式' })).toBeInTheDocument();
    });
  });

  describe('相关 Domain 显示', () => {
    it('应该显示关联的 Domain', () => {
      render(<KnowledgeList />);

      expect(screen.getByText('DOMAIN-002')).toBeInTheDocument();
      expect(screen.getByText('DOMAIN-001')).toBeInTheDocument();
    });
  });
});