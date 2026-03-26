/**
 * DomainList 组件 - Domain 视图页面
 *
 * 设计文档要求 (Detailed-Design.md:246-280):
 * - 7 种状态：pending, in_progress, dev_complete, verifying, healing, done, blocked
 * - 状态转换可视化
 * - 依赖关系显示
 */

import { useState } from 'react';
import { useApi } from '../hooks/useApi';
import './DomainList.css';

interface Domain {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'in_progress' | 'dev_complete' | 'verifying' | 'healing' | 'done' | 'blocked';
  progress: number;
  dependencies: string[];
  passes: boolean;
  healthScore: number;
  blockedReason?: string;
  createdAt: string;
  updatedAt: string;
}

interface DomainData {
  domains: Domain[];
  statistics: {
    total: number;
    pending: number;
    in_progress: number;
    dev_complete: number;
    verifying: number;
    healing: number;
    done: number;
    blocked: number;
  };
}

const STATUS_COLORS: Record<string, string> = {
  pending: '#9CA3AF',
  in_progress: '#3B82F6',
  dev_complete: '#8B5CF6',
  verifying: '#F59E0B',
  healing: '#EC4899',
  done: '#10B981',
  blocked: '#EF4444',
};

const STATUS_LABELS: Record<string, string> = {
  pending: '待处理',
  in_progress: '进行中',
  dev_complete: '开发完成',
  verifying: '验证中',
  healing: '修复中',
  done: '完成',
  blocked: '阻塞',
};

export function DomainList() {
  const { data, loading, error } = useApi<DomainData>('/api/domains');
  const [filter, setFilter] = useState<string>('all');

  if (loading) {
    return <div className="domain-list loading">加载中...</div>;
  }

  if (error) {
    return <div className="domain-list error">错误: {error.message}</div>;
  }

  const getStatusColor = (status: string): string => {
    return STATUS_COLORS[status] || '#6B7280';
  };

  const filteredDomains = data?.domains?.filter((domain) => {
    if (filter === 'all') return true;
    if (filter === 'in_progress') return domain.status === 'in_progress';
    if (filter === 'blocked') return domain.status === 'blocked';
    if (filter === 'done') return domain.status === 'done';
    return true;
  });

  return (
    <div className="domain-list">
      <h1>Domain 视图</h1>

      {/* 统计信息 */}
      <div className="domain-statistics">
        <span>总计: {data?.statistics.total}</span>
        <span>完成: {data?.statistics.done}</span>
        <span>阻塞: {data?.statistics.blocked}</span>
      </div>

      {/* 状态过滤 */}
      <div className="domain-filters">
        <button
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          全部
        </button>
        <button
          className={filter === 'in_progress' ? 'active' : ''}
          onClick={() => setFilter('in_progress')}
        >
          进行中
        </button>
        <button
          className={filter === 'blocked' ? 'active' : ''}
          onClick={() => setFilter('blocked')}
        >
          阻塞
        </button>
        <button
          className={filter === 'done' ? 'active' : ''}
          onClick={() => setFilter('done')}
        >
          完成
        </button>
      </div>

      {/* Domain 列表 */}
      <div className="domains-grid">
        {filteredDomains?.map((domain) => (
          <div
            key={domain.id}
            className="domain-card"
            data-testid={`domain-${domain.id}`}
          >
            <div className="domain-header">
              <h3>{domain.name}</h3>
              <span className="domain-id">{domain.id}</span>
            </div>

            <p className="domain-description">{domain.description}</p>

            <div className="domain-status">
              <span
                className="status-badge"
                style={{ backgroundColor: getStatusColor(domain.status) }}
              >
                {STATUS_LABELS[domain.status] || domain.status}
              </span>
              <span className="passes-status">
                {domain.passes ? '✓ Passes' : '✗ Not Passed'}
              </span>
            </div>

            {/* 进度条 */}
            <div className="domain-progress">
              <div className="progress-label">
                <span>进度</span>
                <span>{domain.progress}%</span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{
                    width: `${domain.progress}%`,
                    backgroundColor: getStatusColor(domain.status),
                  }}
                />
              </div>
            </div>

            {/* 健康度 */}
            <div className="domain-health">
              <span>健康度: {domain.healthScore}</span>
            </div>

            {/* 依赖关系 */}
            {domain.dependencies.length > 0 && (
              <div className="domain-dependencies">
                <span className="dependencies-label">依赖:</span>
                <div className="dependencies-list">
                  {domain.dependencies.map((dep) => (
                    <span key={dep} className="dependency-tag">
                      {dep}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 阻塞原因 */}
            {domain.blockedReason && (
              <div className="domain-blocked-reason">
                <span className="reason-label">阻塞原因:</span>
                <span className="reason-text">{domain.blockedReason}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}