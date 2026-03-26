/**
 * HealthReport 组件测试 - 健康度报告页面
 *
 * 设计文档要求 (Detailed-Design.md:581-684):
 * - 5 维度加权评分：testHealth(30%), security(25%), codeQuality(20%), architecture(15%), performance(10%)
 * - 状态判定：excellent, good, warning, poor, critical
 * - 趋势检测
 */

import { render, screen } from '@testing-library/react';
import { HealthReport } from '../../src/components/HealthReport';

// Mock useApi hook
jest.mock('../../src/hooks/useApi', () => ({
  useApi: () => ({
    data: {
      overallScore: 85,
      status: 'good',
      trend: 'stable',
      dimensions: {
        testHealth: { score: 90, weight: 0.30, status: 'good', details: { coverage: 90, passed: 45, failed: 0 } },
        security: { score: 85, weight: 0.25, status: 'good', details: { vulnerabilities: 0, criticalIssues: 0 } },
        codeQuality: { score: 80, weight: 0.20, status: 'good', details: { complexity: 12, duplication: 3 } },
        architecture: { score: 75, weight: 0.15, status: 'warning', details: { coupling: 25, cohesion: 80 } },
        performance: { score: 88, weight: 0.10, status: 'good', details: { buildTime: 45, bundleSize: '1.2MB' } },
      },
      history: [
        { timestamp: '2024-01-15T10:00:00Z', score: 82 },
        { timestamp: '2024-01-16T10:00:00Z', score: 84 },
        { timestamp: '2024-01-17T10:00:00Z', score: 85 },
      ],
    },
    loading: false,
    error: null,
  }),
}));

describe('HealthReport', () => {
  describe('渲染', () => {
    it('应该渲染健康度报告标题', () => {
      render(<HealthReport />);

      expect(screen.getByText('健康度报告')).toBeInTheDocument();
    });

    it('应该显示总体评分', () => {
      render(<HealthReport />);

      // 使用更具体的选择器
      const scoreValue = screen.getByTestId('overall-score');
      expect(scoreValue).toHaveTextContent('85');
    });

    it('应该显示趋势状态', () => {
      render(<HealthReport />);

      expect(screen.getByText('stable')).toBeInTheDocument();
    });
  });

  describe('5 维度评分', () => {
    it('应该显示测试健康维度', () => {
      render(<HealthReport />);

      expect(screen.getByText('测试健康')).toBeInTheDocument();
    });

    it('应该显示安全维度', () => {
      render(<HealthReport />);

      expect(screen.getByText('安全')).toBeInTheDocument();
    });

    it('应该显示代码质量维度', () => {
      render(<HealthReport />);

      expect(screen.getByText('代码质量')).toBeInTheDocument();
    });

    it('应该显示架构维度', () => {
      render(<HealthReport />);

      expect(screen.getByText('架构')).toBeInTheDocument();
    });

    it('应该显示性能维度', () => {
      render(<HealthReport />);

      expect(screen.getByText('性能')).toBeInTheDocument();
    });

    it('应该显示各维度的权重', () => {
      render(<HealthReport />);

      // 权重显示
      expect(screen.getByText('30%')).toBeInTheDocument();
      expect(screen.getByText('25%')).toBeInTheDocument();
    });

    it('应该显示各维度的状态指示器', () => {
      render(<HealthReport />);

      // 状态指示 - 有多个 good
      const goodStatuses = screen.getAllByText('good');
      expect(goodStatuses.length).toBeGreaterThan(0);
    });
  });

  describe('维度详情', () => {
    it('测试健康应显示覆盖率', () => {
      render(<HealthReport />);

      expect(screen.getByText(/覆盖率/)).toBeInTheDocument();
    });

    it('安全应显示漏洞数量', () => {
      render(<HealthReport />);

      expect(screen.getByText(/漏洞/)).toBeInTheDocument();
    });

    it('代码质量应显示复杂度', () => {
      render(<HealthReport />);

      expect(screen.getByText(/复杂度/)).toBeInTheDocument();
    });

    it('架构应显示耦合度', () => {
      render(<HealthReport />);

      expect(screen.getByText(/耦合/)).toBeInTheDocument();
    });

    it('性能应显示构建时间', () => {
      render(<HealthReport />);

      expect(screen.getByText(/构建/)).toBeInTheDocument();
    });
  });

  describe('历史趋势', () => {
    it('应该显示趋势图表区域', () => {
      render(<HealthReport />);

      expect(screen.getByText('历史趋势')).toBeInTheDocument();
    });

    it('应该显示历史数据点', () => {
      render(<HealthReport />);

      // 历史分数在 history-score 类中
      const historyScores = screen.getAllByText('82');
      expect(historyScores.length).toBeGreaterThan(0);
    });
  });
});