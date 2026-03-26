/**
 * HealthReport 组件 - 健康度报告
 *
 * 设计文档要求 (Detailed-Design.md:581-684):
 * - 5 维度加权评分：testHealth(30%), security(25%), codeQuality(20%), architecture(15%), performance(10%)
 * - 状态判定：excellent, good, warning, poor, critical
 * - 趋势检测
 */

import { useApi } from '../hooks/useApi';
import './HealthReport.css';

interface DimensionDetails {
  coverage?: number;
  passed?: number;
  failed?: number;
  vulnerabilities?: number;
  criticalIssues?: number;
  complexity?: number;
  duplication?: number;
  coupling?: number;
  cohesion?: number;
  buildTime?: number;
  bundleSize?: string;
}

interface Dimension {
  score: number;
  weight: number;
  status: string;
  details: DimensionDetails;
}

interface HistoryPoint {
  timestamp: string;
  score: number;
}

interface HealthReportData {
  overallScore: number;
  status: string;
  trend: string;
  dimensions: {
    testHealth: Dimension;
    security: Dimension;
    codeQuality: Dimension;
    architecture: Dimension;
    performance: Dimension;
  };
  history: HistoryPoint[];
}

const DIMENSION_LABELS: Record<string, string> = {
  testHealth: '测试健康',
  security: '安全',
  codeQuality: '代码质量',
  architecture: '架构',
  performance: '性能',
};

const STATUS_COLORS: Record<string, string> = {
  excellent: '#10B981',
  good: '#3B82F6',
  warning: '#F59E0B',
  poor: '#EF4444',
  critical: '#991B1B',
};

export function HealthReport() {
  const { data, loading, error } = useApi<HealthReportData>('/api/health/report');

  if (loading) {
    return <div className="health-report loading">加载中...</div>;
  }

  if (error) {
    return <div className="health-report error">错误: {error.message}</div>;
  }

  const getStatusColor = (status: string): string => {
    return STATUS_COLORS[status] || '#6B7280';
  };

  const renderDimensionDetails = (key: string, dimension: Dimension) => {
    const { details } = dimension;

    switch (key) {
      case 'testHealth':
        return (
          <div className="dimension-details">
            <span>覆盖率: {details.coverage}%</span>
            <span>通过: {details.passed} / 失败: {details.failed}</span>
          </div>
        );
      case 'security':
        return (
          <div className="dimension-details">
            <span>漏洞: {details.vulnerabilities}</span>
            <span>严重问题: {details.criticalIssues}</span>
          </div>
        );
      case 'codeQuality':
        return (
          <div className="dimension-details">
            <span>复杂度: {details.complexity}</span>
            <span>重复率: {details.duplication}%</span>
          </div>
        );
      case 'architecture':
        return (
          <div className="dimension-details">
            <span>耦合度: {details.coupling}%</span>
            <span>内聚度: {details.cohesion}%</span>
          </div>
        );
      case 'performance':
        return (
          <div className="dimension-details">
            <span>构建时间: {details.buildTime}s</span>
            <span>包大小: {details.bundleSize}</span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="health-report">
      <h1>健康度报告</h1>

      {/* 总体评分 */}
      <div className="overall-score">
        <div className="score-circle" style={{ borderColor: getStatusColor(data?.status || '') }}>
          <span className="score-value" data-testid="overall-score">{data?.overallScore}</span>
          <span className="score-label">{data?.status}</span>
        </div>
        <div className="trend-indicator">
          <span>趋势: </span>
          <span className={`trend trend-${data?.trend}`}>{data?.trend}</span>
        </div>
      </div>

      {/* 5 维度评分 */}
      <div className="dimensions-section">
        <h2>维度评分</h2>
        <div className="dimensions-grid">
          {Object.entries(data?.dimensions || {}).map(([key, dimension]) => (
            <div key={key} className="dimension-card">
              <div className="dimension-header">
                <h3>{DIMENSION_LABELS[key]}</h3>
                <span className="dimension-weight">{(dimension.weight * 100).toFixed(0)}%</span>
              </div>
              <div className="dimension-score">
                <span
                  className="score"
                  style={{ color: getStatusColor(dimension.status) }}
                >
                  {dimension.score}
                </span>
                <span className="status">{dimension.status}</span>
              </div>
              <div
                className="dimension-bar"
                style={{
                  width: `${dimension.score}%`,
                  backgroundColor: getStatusColor(dimension.status),
                }}
              />
              {renderDimensionDetails(key, dimension)}
            </div>
          ))}
        </div>
      </div>

      {/* 历史趋势 */}
      <div className="history-section">
        <h2>历史趋势</h2>
        <div className="history-chart">
          {data?.history?.map((point, index) => (
            <div key={index} className="history-point">
              <div
                className="history-bar"
                style={{
                  height: `${point.score}%`,
                  backgroundColor: getStatusColor(
                    point.score >= 90 ? 'excellent' :
                    point.score >= 80 ? 'good' :
                    point.score >= 70 ? 'warning' :
                    point.score >= 60 ? 'poor' : 'critical'
                  ),
                }}
              />
              <span className="history-score">{point.score}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}