/**
 * TaskList 组件 - 任务列表
 *
 * 显示任务列表
 */

import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi';

interface Task {
  id: string;
  name: string;
  status: string;
  priority: string;
}

interface TaskListData {
  tasks: Task[];
  total: number;
}

export function TaskList() {
  const { data, loading, error } = useApi<TaskListData>('/api/tasks');

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error.message}</div>;
  }

  return (
    <div className="task-list">
      <h2>Tasks</h2>

      <div className="task-count">Total: {data?.total}</div>

      <ul className="tasks">
        {data?.tasks.map((task) => (
          <li key={task.id} className="task-item">
            <Link to={`/tasks/${task.id}`} className="task-name">{task.name}</Link>
            <span className="task-status">{task.status}</span>
            <span className="task-priority">{task.priority}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}