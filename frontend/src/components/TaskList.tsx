/**
 * TaskList 组件 - 任务列表
 *
 * 显示任务列表，支持状态筛选、搜索和解除阻塞操作
 */

import { useState, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../hooks/useApi';

type TaskStatus = 'pending' | 'in_progress' | 'done' | 'failed' | 'blocked' | 'cancelled';

interface Task {
  id: string;
  name: string;
  description?: string;
  status: TaskStatus;
  priority: number;
  createdAt: string;
}

interface TaskListData {
  tasks: Task[];
  total: number;
}

// 状态排序权重
const STATUS_ORDER: Record<TaskStatus, number> = {
  blocked: 1,  // blocked 任务优先显示
  pending: 2,
  in_progress: 3,
  failed: 4,
  done: 5,
  cancelled: 6,
};

// 状态标签配置
const STATUS_CONFIG: Record<TaskStatus, { label: string; className: string }> = {
  pending: { label: '待处理', className: 'status-pending' },
  in_progress: { label: '执行中', className: 'status-running' },
  done: { label: '已完成', className: 'status-completed' },
  failed: { label: '失败', className: 'status-failed' },
  blocked: { label: '已阻塞', className: 'status-blocked' },
  cancelled: { label: '已废弃', className: 'status-cancelled' },
};

// 优先级配置
const PRIORITY_CONFIG: Record<number, { label: string; className: string }> = {
  1: { label: 'P1', className: 'priority-high' },
  2: { label: 'P2', className: 'priority-medium' },
  3: { label: 'P3', className: 'priority-low' },
};

interface TaskListProps {
  onUnblockTask?: (taskId: string) => void;
}

export function TaskList({ onUnblockTask }: TaskListProps) {
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useApi<TaskListData>('/api/tasks');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // 过滤和排序
  const filteredTasks = useMemo(() => {
    if (!data?.tasks) return [];

    let tasks = [...data.tasks];

    // 按状态过滤
    if (statusFilter !== 'all') {
      tasks = tasks.filter(t => t.status === statusFilter);
    }

    // 按名称搜索
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      tasks = tasks.filter(t =>
        t.name.toLowerCase().includes(term) ||
        t.id.toLowerCase().includes(term)
      );
    }

    // 排序：blocked优先，然后按状态权重，再按创建时间
    tasks.sort((a, b) => {
      const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
      if (statusDiff !== 0) return statusDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return tasks;
  }, [data?.tasks, statusFilter, searchTerm]);

  const handleDelete = async (taskId: string) => {
    if (!confirm('确定要删除这个任务吗？')) return;

    setDeletingId(taskId);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      const result = await res.json();
      if (result.success) {
        refetch();
      } else {
        alert('删除失败: ' + (result.error?.message || '未知错误'));
      }
    } catch (err) {
      alert('删除失败: ' + (err instanceof Error ? err.message : '网络错误'));
    } finally {
      setDeletingId(null);
    }
  };

  const handleUnblock = useCallback(async (taskId: string) => {
    if (onUnblockTask) {
      onUnblockTask(taskId);
      return;
    }

    // 默认行为：获取该任务的HumanAction并跳转到首页处理
    try {
      const res = await fetch(`/api/human-actions/task/${taskId}`);
      const result = await res.json();
      if (result.success && result.data?.actions?.length > 0) {
        // 有待处理的介入请求，跳转到首页
        navigate('/?action=' + result.data.actions[0].id);
      } else {
        alert('该任务没有待处理的介入请求');
      }
    } catch (err) {
      alert('获取任务信息失败');
    }
  }, [navigate, onUnblockTask]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getShortId = (id: string) => {
    const parts = id.split('-');
    return parts.length > 1 ? parts[1] : id;
  };

  if (loading) {
    return <div className="task-list">加载中...</div>;
  }

  if (error) {
    return <div className="task-list">错误: {error.message}</div>;
  }

  return (
    <div className="task-list">
      <div className="task-list-header">
        <h2>任务列表</h2>
        <div className="task-list-filters">
          <input
            type="text"
            className="search-input"
            placeholder="搜索任务..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select
            className="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
          >
            <option value="all">全部状态</option>
            <option value="blocked">已阻塞</option>
            <option value="pending">待处理</option>
            <option value="in_progress">执行中</option>
            <option value="done">已完成</option>
            <option value="failed">失败</option>
            <option value="cancelled">已废弃</option>
          </select>
        </div>
      </div>

      <div className="task-count">
        共 {data?.total || 0} 个任务
        {statusFilter !== 'all' && ` (筛选: ${filteredTasks.length})`}
        {filteredTasks.some(t => t.status === 'blocked') && (
          <span className="blocked-hint">
            ，其中有 <strong>{filteredTasks.filter(t => t.status === 'blocked').length}</strong> 个任务需要您介入
          </span>
        )}
      </div>

      <div className="task-table">
        <div className="task-table-header">
          <div className="col-id">任务单号</div>
          <div className="col-name">任务名称</div>
          <div className="col-status">状态</div>
          <div className="col-priority">优先级</div>
          <div className="col-created">创建时间</div>
          <div className="col-actions">操作</div>
        </div>
        <ul className="task-table-body">
          {filteredTasks.map((task) => {
            const statusCfg = STATUS_CONFIG[task.status] || { label: task.status, className: '' };
            const priorityCfg = PRIORITY_CONFIG[task.priority] || { label: `P${task.priority}`, className: '' };

            return (
              <li key={task.id} className={`task-row ${task.status === 'blocked' ? 'task-row-blocked' : ''}`}>
                <div className="col-id">
                  <span className="task-id">#{getShortId(task.id)}</span>
                </div>
                <div className="col-name">
                  <Link to={`/tasks/${task.id}`} className="task-name-link">
                    {task.name}
                  </Link>
                </div>
                <div className="col-status">
                  <span className={`task-status ${statusCfg.className}`}>
                    {statusCfg.label}
                  </span>
                </div>
                <div className="col-priority">
                  <span className={`task-priority ${priorityCfg.className}`}>
                    {priorityCfg.label}
                  </span>
                </div>
                <div className="col-created">
                  <span className="task-created">{formatDate(task.createdAt)}</span>
                </div>
                <div className="col-actions">
                  {task.status === 'blocked' && (
                    <button
                      className="btn btn-warning btn-sm"
                      onClick={() => handleUnblock(task.id)}
                    >
                      解除阻塞
                    </button>
                  )}
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(task.id)}
                    disabled={deletingId === task.id}
                  >
                    {deletingId === task.id ? '删除中...' : '删除'}
                  </button>
                </div>
              </li>
            );
          })}
          {filteredTasks.length === 0 && (
            <li className="task-empty">暂无任务</li>
          )}
        </ul>
      </div>
    </div>
  );
}