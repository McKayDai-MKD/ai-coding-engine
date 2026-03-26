/**
 * HealthStatus 组件 - 系统健康状态
 *
 * 显示系统健康检查信息
 */

import { useApi } from '../hooks/useApi';

interface HealthCheck {
  status: string;
  latency: number;
}

interface HealthData {
  status: string;
  uptime: number;
  version: string;
  checks: Record<string, HealthCheck>;
}

export function HealthStatus() {
  const { data, loading, error } = useApi<HealthData>('/api/health');

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error.message}</div>;
  }

  const formatUptime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="health-status">
      <h2>System Health</h2>

      <div className="health-overview">
        <span className="status">{data?.status}</span>
        <span className="uptime">Uptime: {formatUptime(data?.uptime || 0)}</span>
        <span className="version">Version: {data?.version}</span>
      </div>

      <div className="health-checks">
        <h3>Checks</h3>
        <ul>
          {Object.entries(data?.checks || {}).map(([name, check]) => (
            <li key={name} className="check-item">
              <span className="check-name">{name}</span>
              <span className="check-status">{check.status}</span>
              <span className="check-latency">{check.latency}ms</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}