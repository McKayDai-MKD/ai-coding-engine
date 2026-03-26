/**
 * LogViewer 组件 - 日志查看器
 *
 * 实时显示日志
 */

import { useState, useEffect } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';

interface LogEntry {
  level: string;
  message: string;
  timestamp?: string;
}

export function LogViewer() {
  // 动态获取 WebSocket URL
  const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsHost = window.location.hostname;
  const wsPort = '4000'; // Backend WebSocket port
  const wsUrl = `${wsProtocol}//${wsHost}:${wsPort}/ws`;

  const { connected, lastMessage } = useWebSocket(wsUrl);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  useEffect(() => {
    if (lastMessage?.type === 'log' && lastMessage.data) {
      const messageKey = JSON.stringify(lastMessage.data);
      // Only add if this is a new message
      setLogs((prev) => {
        if (prev.length > 0 && JSON.stringify(prev[prev.length - 1]) === messageKey) {
          return prev;
        }
        return [...prev.slice(-99), lastMessage.data as LogEntry];
      });
    }
  }, [lastMessage]);

  return (
    <div className="log-viewer">
      <h2>Logs</h2>

      <div className="connection-status">
        {connected ? 'Connected' : 'Disconnected'}
      </div>

      <div className="log-list">
        {logs.map((log, index) => (
          <div key={index} className={`log-entry log-${log.level}`}>
            <span className="log-level">{log.level}</span>
            <span className="log-message">{log.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}