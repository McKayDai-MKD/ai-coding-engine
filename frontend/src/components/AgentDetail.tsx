/**
 * AgentDetail 组件 - Agent 详情页
 *
 * 显示单个 Agent 的详细信息
 */

import { useParams, Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { StatusBadge } from './StatusBadge';
import './AgentDetail.css';

interface AgentConfig {
  maxConcurrentTasks?: number;
  timeout?: number;
  [key: string]: unknown;
}

interface AgentStats {
  tasksCompleted: number;
  successRate: number;
  avgResponseTime: number;
}

interface AgentData {
  type: string;
  name: string;
  status: string;
  description: string;
  currentTask?: string;
  config?: AgentConfig;
  stats?: AgentStats;
  lastActive?: string;
}

export function AgentDetail() {
  const { type } = useParams<{ type: string }>();
  const { data, loading, error } = useApi<AgentData>(`/api/agents/${type}`);

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  if (error) {
    return <div className="error">错误: {error.message}</div>;
  }

  const formatLastActive = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN');
  };

  const getAgentIcon = (agentType: string) => {
    const icons: Record<string, string> = {
      orchestrator: '🎭',
      builder: '🔨',
      verifier: '✅',
      healer: '🏥',
      planner: '📋',
      reviewer: '👀',
      deployer: '🚀',
      architect: '🏗️',
    };
    return icons[agentType] || '🤖';
  };

  return (
    <div className="agent-detail">
      <div className="agent-detail__header">
        <Link to="/agents" className="back-link">← 返回 Agent 列表</Link>
        <div className="agent-detail__actions">
          <button className="btn btn--secondary">重启</button>
          <button className="btn btn--danger">停止</button>
        </div>
      </div>

      <div className="agent-detail__info">
        <div className="agent-detail__icon">{getAgentIcon(data?.type || '')}</div>
        <div className="agent-detail__title">
          <h1>{data?.name}</h1>
          <StatusBadge status={data?.status as any} />
        </div>
      </div>

      <p className="agent-detail__description">{data?.description}</p>

      <div className="agent-detail__meta">
        <div className="meta-item">
          <span className="meta-label">状态:</span>
          <StatusBadge status={data?.status as any} size="small" />
        </div>
        <div className="meta-item">
          <span className="meta-label">最后活跃:</span>
          <span className="meta-value">{formatLastActive(data?.lastActive)}</span>
        </div>
      </div>

      {data?.currentTask && (
        <div className="agent-detail__task">
          <h2>当前任务:</h2>
          <p>{data.currentTask}</p>
        </div>
      )}

      {data?.config && (
        <div className="agent-detail__section">
          <h2>配置信息</h2>
          <div className="config-grid">
            {Object.entries(data.config).map(([key, value]) => (
              <div key={key} className="config-item">
                <span className="config-key">{key}:</span>
                <span className="config-value">{String(value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {data?.stats && (
        <div className="agent-detail__section">
          <h2>统计信息</h2>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-value">{data.stats.tasksCompleted}</span>
              <span className="stat-label">已完成任务</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{data.stats.successRate}%</span>
              <span className="stat-label">成功率</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{data.stats.avgResponseTime}s</span>
              <span className="stat-label">平均响应时间</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}