/**
 * Dashboard 组件 - 主仪表盘
 *
 * 显示系统概览
 */

import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { StatusBadge } from './StatusBadge';
import './Dashboard.css';

interface DashboardData {
  status: string;
  agents: { active: number; total: number };
  tasks: { pending: number; running: number; completed: number };
  memory: { used: string; total: string };
  uptime?: number;
}

export function Dashboard() {
  const { data, loading, error } = useApi<DashboardData>('/api/dashboard');

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  if (error) {
    return <div className="error">错误: {error.message}</div>;
  }

  const formatUptime = (seconds?: number) => {
    if (!seconds) return '-';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}小时 ${minutes}分钟`;
  };

  return (
    <div className="dashboard">
      <div className="dashboard__header">
        <h1>系统概览</h1>
        <Link to="/new" className="btn btn--primary">
          ✨ 新建需求
        </Link>
      </div>

      <div className="dashboard__status">
        <div className="status-card">
          <div className="status-card__icon">💚</div>
          <div className="status-card__content">
            <h2>系统状态</h2>
            <StatusBadge status={data?.status === 'healthy' ? 'running' : 'error'} />
          </div>
        </div>

        <div className="status-card">
          <div className="status-card__icon">⏱️</div>
          <div className="status-card__content">
            <h2>运行时间</h2>
            <span className="status-value">{formatUptime(data?.uptime)}</span>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card__header">
            <span className="stat-card__icon">🤖</span>
            <h3>Agents</h3>
          </div>
          <div className="stat-card__value">{data?.agents.active} / {data?.agents.total}</div>
          <div className="stat-card__label">活跃 / 总数</div>
          <Link to="/agents" className="stat-card__link">查看详情 →</Link>
        </div>

        <div className="stat-card">
          <div className="stat-card__header">
            <span className="stat-card__icon">📋</span>
            <h3>任务</h3>
          </div>
          <div className="stat-card__tasks">
            <span className="task-stat task-stat--pending">{data?.tasks.pending} 待处理</span>
            <span className="task-stat task-stat--running">{data?.tasks.running} 运行中</span>
            <span className="task-stat task-stat--completed">{data?.tasks.completed} 已完成</span>
          </div>
          <Link to="/tasks" className="stat-card__link">查看任务 →</Link>
        </div>

        <div className="stat-card">
          <div className="stat-card__header">
            <span className="stat-card__icon">💾</span>
            <h3>内存</h3>
          </div>
          <div className="stat-card__value">{data?.memory.used}</div>
          <div className="stat-card__label">已使用 / {data?.memory.total}</div>
        </div>
      </div>

      <div className="quick-actions">
        <h2>快速操作</h2>
        <div className="quick-actions__grid">
          <Link to="/new" className="quick-action">
            <span className="quick-action__icon">✨</span>
            <span className="quick-action__text">新建开发需求</span>
          </Link>
          <Link to="/tasks" className="quick-action">
            <span className="quick-action__icon">📋</span>
            <span className="quick-action__text">查看任务列表</span>
          </Link>
          <Link to="/agents" className="quick-action">
            <span className="quick-action__icon">🤖</span>
            <span className="quick-action__text">Agent 状态</span>
          </Link>
          <Link to="/logs" className="quick-action">
            <span className="quick-action__icon">📝</span>
            <span className="quick-action__text">系统日志</span>
          </Link>
        </div>
      </div>
    </div>
  );
}