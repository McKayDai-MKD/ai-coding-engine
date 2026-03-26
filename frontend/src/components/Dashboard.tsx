/**
 * Dashboard 组件 - 主仪表盘
 *
 * 显示系统概览
 */

import { useApi } from '../hooks/useApi';

interface DashboardData {
  status: string;
  agents: { active: number; total: number };
  tasks: { pending: number; running: number; completed: number };
  memory: { used: string; total: string };
}

export function Dashboard() {
  const { data, loading, error } = useApi<DashboardData>('/api/dashboard');

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error.message}</div>;
  }

  return (
    <div className="dashboard">
      <h1>AI Coding Dashboard</h1>

      <div className="status-card">
        <h2>System Status</h2>
        <span className="status">{data?.status}</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Agents</h3>
          <span className="value">{data?.agents.active} / {data?.agents.total}</span>
        </div>

        <div className="stat-card">
          <h3>Tasks</h3>
          <span className="value">
            {data?.tasks.pending} pending, {data?.tasks.running} running, {data?.tasks.completed} completed
          </span>
        </div>

        <div className="stat-card">
          <h3>Memory</h3>
          <span className="value">{data?.memory.used} / {data?.memory.total}</span>
        </div>
      </div>
    </div>
  );
}