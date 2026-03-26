/**
 * 队列服务
 *
 * 统一队列管理：任务调度、优先级排序、状态追踪
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * 任务
 */
interface Task {
  id: string;
  name: string;
  type: string;
  priority: number;
  status: string;
}

/**
 * 队列服务
 */
class QueueService {
  private tasks: Task[] = [];

  async addTask(options: {
    name: string;
    type: string;
    priority: number;
  }): Promise<{ success: boolean; taskId: string }> {
    const task: Task = {
      id: `task-${uuidv4().substring(0, 8)}`,
      name: options.name,
      type: options.type,
      priority: options.priority,
      status: 'pending',
    };

    this.tasks.push(task);

    return { success: true, taskId: task.id };
  }

  async getNextTask(): Promise<Task | null> {
    // 按 priority 升序排序，获取第一个 pending 任务
    const pendingTasks = this.tasks
      .filter(t => t.status === 'pending')
      .sort((a, b) => a.priority - b.priority);

    return pendingTasks[0] || null;
  }

  async updateTaskStatus(taskId: string, status: string): Promise<{ success: boolean }> {
    const task = this.tasks.find(t => t.id === taskId);
    if (task) {
      task.status = status;
      return { success: true };
    }
    return { success: false };
  }

  getStats(): { total: number; pending: number; completed: number } {
    return {
      total: this.tasks.length,
      pending: this.tasks.filter(t => t.status === 'pending').length,
      completed: this.tasks.filter(t => t.status === 'completed').length,
    };
  }

  getCurrentTask(): Task | null {
    return this.tasks.find(t => t.status === 'in_progress') || null;
  }

  getPendingTasks(): Task[] {
    return this.tasks
      .filter(t => t.status === 'pending')
      .sort((a, b) => a.priority - b.priority);
  }

  async removeTask(taskId: string): Promise<{ success: boolean }> {
    const index = this.tasks.findIndex(t => t.id === taskId);
    if (index >= 0) {
      this.tasks.splice(index, 1);
      return { success: true };
    }
    return { success: false };
  }

  clearCompleted(): void {
    this.tasks = this.tasks.filter(t => t.status !== 'completed');
  }
}

/**
 * 创建队列服务实例
 */
export function createQueueService(): QueueService {
  return new QueueService();
}