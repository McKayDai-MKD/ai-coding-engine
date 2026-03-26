/**
 * TaskDetail 组件 - 任务详情页
 *
 * 显示单个任务的完整信息
 */

import { useParams } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { StatusBadge } from './StatusBadge';
import './TaskDetail.css';

interface AgentExecution {
  type: string;
  status: 'completed' | 'running' | 'pending' | 'error';
  message: string;
  timestamp: string | null;
}

interface TaskLog {
  time: string;
  agent: string;
  message: string;
}

interface TaskData {
  id: string;
  description: string;
  status: string;
  priority: string;
  type: string;
  createdAt: string;
  agents: AgentExecution[];
  logs: TaskLog[];
}

export function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error } = useApi<TaskData>(`/api/tasks/${id}`);

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  if (error) {
    return <div className="error">错误: {error.message}</div>;
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN');
  };

  const getAgentIcon = (status: string) => {
    switch (status) {
      case 'completed': return '✅';
      case 'running': return '🔄';
      case 'error': return '❌';
      default: return '⏳';
    }
  };

  const getPriorityLabel = (priority: string) => {
    const labels: Record<string, string> = {
      high: '高',
      medium: '中',
      low: '低',
    };
    return labels[priority] || priority;
  };

  return (
    <div className="task-detail">
      <div className="task-detail__header">
        <h1>任务 #{data?.id}</h1>
        <div className="task-detail__actions">
          <button className="btn btn--secondary">暂停</button>
          <button className="btn btn--danger">删除</button>
        </div>
      </div>

      <div className="task-detail__meta">
        <div className="meta-item">
          <span className="meta-label">状态:</span>
          <StatusBadge status={data?.status as any} />
        </div>
        <div className="meta-item">
          <span className="meta-label">优先级:</span>
          <span className="meta-value">{getPriorityLabel(data?.priority || '')}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">创建时间:</span>
          <span className="meta-value">{formatDate(data?.createdAt || '')}</span>
        </div>
      </div>

      <div className="task-detail__description">
        <h2>需求描述:</h2>
        <p>{data?.description}</p>
      </div>

      <div className="task-detail__agents">
        <h2>Agent 执行流程</h2>
        <div className="agent-flow">
          {(data?.agents || []).map((agent, index) => (
            <div key={index} className={`agent-flow__item agent-flow__item--${agent.status}`}>
              <span className="agent-flow__icon">{getAgentIcon(agent.status)}</span>
              <div className="agent-flow__content">
                <span className="agent-flow__name">{agent.type}</span>
                <span className="agent-flow__message">{agent.message}</span>
              </div>
              {agent.timestamp && (
                <span className="agent-flow__time">
                  {new Date(agent.timestamp).toLocaleTimeString('zh-CN')}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="task-detail__logs">
        <h2>执行日志</h2>
        <div className="log-stream">
          {(data?.logs || []).map((log, index) => (
            <div key={index} className="log-entry">
              <span className="log-entry__time">[{log.time}]</span>
              <span className="log-entry__agent">{log.agent}:</span>
              <span className="log-entry__message">{log.message}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}