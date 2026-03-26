/**
 * StatusBadge 组件 - 状态徽章
 *
 * 用于显示 Agent、任务等状态
 */

import './StatusBadge.css';

export type StatusType = 'running' | 'idle' | 'error' | 'pending' | 'completed' | 'paused';
export type BadgeSize = 'small' | 'medium' | 'large';

interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  size?: BadgeSize;
  className?: string;
}

const STATUS_LABELS: Record<StatusType, string> = {
  running: '运行中',
  idle: '空闲',
  error: '错误',
  pending: '等待中',
  completed: '已完成',
  paused: '已暂停',
};

export function StatusBadge({ status, label, size = 'medium', className = '' }: StatusBadgeProps) {
  const displayLabel = label || STATUS_LABELS[status] || status;

  return (
    <span className={`status-badge status-badge--${status} status-badge--${size} ${className}`.trim()}>
      <span className="status-badge__dot" />
      <span className="status-badge__text">{displayLabel}</span>
    </span>
  );
}