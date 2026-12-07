/**
 * LogViewer 组件 - 日志查看器
 *
 * 实时显示日志，支持过滤和搜索
 */

import { useState, useEffect } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';

interface LogEntry {
  id?: string;
  level: string;
  message: string;
  timestamp?: string;
  taskId?: string;
  agentType?: string;
}

type LogLevel = 'all' | 'info' | 'warn' | 'error' | 'debug';

const LEVEL_CONFIG: Record<string, { label: string; color: string }> = {
  info: { label: 'INFO', color: '#3b82f6' },
  warn: { label: 'WARN', color: '#f59e0b' },
  error: { label: 'ERROR', color: '#ef4444' },
  debug: { label: 'DEBUG', color: '#6b7280' },
};

export function LogViewer() {
  // Same-origin WebSocket: the fronting nginx proxies /ws to the backend,
  // so no host or port needs to be hardcoded.
  const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${wsProtocol}//${window.location.host}/ws`;

  const { connected, lastMessage } = useWebSocket(wsUrl);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState<LogLevel>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);

  // 获取历史日志
  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const apiUrl = `/api/logs?limit=100`;
        const response = await fetch(apiUrl);
        const data = await response.json();
        if (data.success && data.data?.logs) {
          setLogs(data.data.logs);
        }
      } catch (error) {
        console.error('Failed to fetch logs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, []);

  // 处理 WebSocket 消息
  useEffect(() => {
    if (lastMessage?.type === 'log' && lastMessage.data) {
      const messageKey = JSON.stringify(lastMessage.data);
      setLogs((prev) => {
        if (prev.length > 0 && JSON.stringify(prev[prev.length - 1]) === messageKey) {
          return prev;
        }
        return [...prev.slice(-199), lastMessage.data as LogEntry];
      });
    }
  }, [lastMessage]);

  // 过滤日志
  const filteredLogs = logs.filter((log) => {
    if (levelFilter !== 'all' && log.level !== levelFilter) return false;
    if (searchTerm && !log.message.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  // 清空日志
  const handleClear = () => {
    setLogs([]);
  };

  return (
    <div className="log-viewer-container">
      <div className="log-viewer-header">
        <div className="log-viewer-title">
          <h2>系统日志</h2>
          <div className="log-stats">
            <span className="log-count">{filteredLogs.length} 条日志</span>
            <span className={`connection-indicator ${connected ? 'connected' : 'disconnected'}`}>
              {connected ? '● 已连接' : '○ 未连接'}
            </span>
          </div>
        </div>
        <div className="log-viewer-controls">
          <input
            type="text"
            className="log-search"
            placeholder="搜索日志..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select
            className="log-filter"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as LogLevel)}
          >
            <option value="all">全部级别</option>
            <option value="info">INFO</option>
            <option value="warn">WARN</option>
            <option value="error">ERROR</option>
            <option value="debug">DEBUG</option>
          </select>
          <label className="auto-scroll-toggle">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
            />
            自动滚动
          </label>
          <button className="btn btn-secondary btn-sm" onClick={handleClear}>
            清空
          </button>
        </div>
      </div>

      <div className="log-list">
        {loading ? (
          <div className="log-loading">加载中...</div>
        ) : filteredLogs.length === 0 ? (
          <div className="log-empty">暂无日志</div>
        ) : (
          filteredLogs.map((log, index) => {
            const levelCfg = LEVEL_CONFIG[log.level] || { label: log.level.toUpperCase(), color: '#6b7280' };
            return (
              <div key={log.id || index} className={`log-entry log-${log.level}`}>
                <span className="log-time">
                  {log.timestamp ? new Date(log.timestamp).toLocaleTimeString('zh-CN', { hour12: false }) : ''}
                </span>
                <span className="log-level" style={{ color: levelCfg.color }}>
                  {levelCfg.label}
                </span>
                {log.agentType && (
                  <span className="log-agent">[{log.agentType}]</span>
                )}
                <span className="log-message">{log.message}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}