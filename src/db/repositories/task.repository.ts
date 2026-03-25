import type { Task, CreateTaskParams, TaskFilter, ComplexityLevel, Status, TaskType } from '../../types';
import { BaseRepository } from '../base-repository';
import type { Database } from '../database';
import { v4 as uuidv4 } from 'uuid';

type TaskRow = {
  id: string;
  type: string;
  name: string;
  description: string | null;
  priority: number;
  status: string;
  dependencies: string | null;
  estimated_complexity: string | null;
  estimated_hours: number | null;
  requirements: string | null;
  tags: string | null;
  created_at: Date;
  started_at: Date | null;
  completed_at: Date | null;
  updated_at: Date;
};

/**
 * 任务仓库
 */
export class TaskRepository extends BaseRepository<Task> {
  constructor(db: Database) {
    super(db, 'task_queue');
  }

  /**
   * 创建任务
   */
  async create(params: CreateTaskParams): Promise<Task> {
    const id = `TASK-${uuidv4().substring(0, 8).toUpperCase()}`;
    const now = new Date();

    await this.db.insert(this.tableName, {
      id,
      type: params.type,
      name: params.name,
      description: params.description || null,
      priority: params.priority ?? 1,
      status: 'pending',
      dependencies: JSON.stringify(params.dependencies || []),
      estimated_complexity: params.estimatedComplexity ?? 'medium',
      estimated_hours: params.estimatedHours || null,
      requirements: params.requirements || null,
      tags: JSON.stringify(params.tags || []),
      created_at: now,
      updated_at: now,
    });

    return (await this.findById(id))!;
  }

  /**
   * 更新任务
   */
  async update(id: string, updates: Partial<Task>): Promise<Task | null> {
    const row: Record<string, unknown> = { updated_at: new Date() };

    if (updates.status !== undefined) row.status = updates.status;
    if (updates.priority !== undefined) row.priority = updates.priority;
    if (updates.description !== undefined) row.description = updates.description;
    if (updates.dependencies !== undefined) row.dependencies = JSON.stringify(updates.dependencies);
    if (updates.startedAt !== undefined) row.started_at = updates.startedAt;
    if (updates.completedAt !== undefined) row.completed_at = updates.completedAt;

    await this.db.update(this.tableName, row, 'id = ?', [id]);
    return this.findById(id);
  }

  /**
   * 获取当前任务
   */
  async getCurrentTask(): Promise<Task | null> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const row = await this.db.queryOne<any>(
      `SELECT * FROM ${this.tableName} WHERE status IN ('in_progress', 'verifying', 'healing') ORDER BY priority DESC, created_at ASC LIMIT 1`
    );
    return row ? this.toEntity(row) : null;
  }

  /**
   * 获取待办任务
   */
  async getPendingTasks(): Promise<Task[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await this.db.findAll<any>(this.tableName, {
      where: "status = 'pending'",
      orderBy: 'priority DESC, created_at ASC',
    });
    return rows.map(row => this.toEntity(row));
  }

  /**
   * 获取已完成任务 ID
   */
  async getCompletedTaskIds(): Promise<string[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await this.db.query<any[]>(
      `SELECT id FROM ${this.tableName} WHERE status = 'done' ORDER BY completed_at DESC`
    );
    return rows.map(r => r.id);
  }

  /**
   * 获取阻塞的任务
   */
  async getBlockedTasks(): Promise<Task[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await this.db.findAll<any>(this.tableName, {
      where: "status = 'blocked'",
      orderBy: 'priority DESC, created_at ASC',
    });
    return rows.map(row => this.toEntity(row));
  }

  /**
   * 开始任务
   */
  async startTask(id: string): Promise<Task | null> {
    return this.update(id, {
      status: 'in_progress' as Status,
      startedAt: new Date().toISOString(),
    });
  }

  /**
   * 完成任务
   */
  async completeTask(id: string): Promise<Task | null> {
    return this.update(id, {
      status: 'done' as Status,
      completedAt: new Date().toISOString(),
    });
  }

  /**
   * 阻塞任务
   */
  async blockTask(id: string, _reason?: string): Promise<Task | null> {
    // 更新任务状态
    const task = await this.update(id, { status: 'blocked' as Status });

    // TODO: 记录阻塞原因到相关表

    return task;
  }

  /**
   * 获取统计
   */
  async getStatistics(): Promise<{
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
    blocked: number;
  }> {
    const [total, pending, inProgress, completed, blocked] = await Promise.all([
      this.count(),
      this.count("status = 'pending'"),
      this.count("status IN ('in_progress', 'verifying', 'healing')"),
      this.count("status = 'done'"),
      this.count("status = 'blocked'"),
    ]);

    return { total, pending, inProgress, completed, blocked };
  }

  /**
   * 按过滤器查询
   */
  async findByFilter(filter: TaskFilter): Promise<Task[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.type) {
      conditions.push('type = ?');
      params.push(filter.type);
    }

    if (filter.status) {
      if (Array.isArray(filter.status)) {
        conditions.push(`status IN (${filter.status.map(() => '?').join(', ')})`);
        params.push(...filter.status);
      } else {
        conditions.push('status = ?');
        params.push(filter.status);
      }
    }

    if (filter.priority !== undefined) {
      if (typeof filter.priority === 'number') {
        conditions.push('priority = ?');
        params.push(filter.priority);
      } else {
        if (filter.priority.min !== undefined) {
          conditions.push('priority >= ?');
          params.push(filter.priority.min);
        }
        if (filter.priority.max !== undefined) {
          conditions.push('priority <= ?');
          params.push(filter.priority.max);
        }
      }
    }

    if (filter.createdAfter) {
      conditions.push('created_at >= ?');
      params.push(filter.createdAfter);
    }

    if (filter.createdBefore) {
      conditions.push('created_at <= ?');
      params.push(filter.createdBefore);
    }

    if (filter.search) {
      conditions.push('(name LIKE ? OR description LIKE ?)');
      const searchTerm = `%${filter.search}%`;
      params.push(searchTerm, searchTerm);
    }

    const where = conditions.length > 0 ? conditions.join(' AND ') : undefined;

    return this.findAll({
      where,
      params,
      orderBy: 'priority DESC, created_at ASC',
    });
  }

  /**
   * 转换为实体
   */
  protected toEntity(row: TaskRow): Task {
    return {
      id: row.id,
      type: row.type as TaskType,
      name: row.name,
      description: row.description || '',
      priority: row.priority,
      status: row.status as Status,
      dependencies: this.parseJson(row.dependencies, []),
      estimatedComplexity: (row.estimated_complexity || 'medium') as ComplexityLevel,
      estimatedHours: row.estimated_hours || undefined,
      requirements: row.requirements || undefined,
      tags: this.parseJson(row.tags, []),
      createdAt: this.formatTimestamp(row.created_at)!,
      startedAt: this.formatTimestamp(row.started_at) || undefined,
      completedAt: this.formatTimestamp(row.completed_at) || undefined,
      updatedAt: this.formatTimestamp(row.updated_at)!,
    };
  }
}