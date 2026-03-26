/**
 * Session Repository - 任务执行会话仓库
 *
 * 存储任务执行过程日志
 */

import { BaseRepository } from '../base-repository';
import type { Database } from '../database';
import { RowDataPacket } from 'mysql2/promise';
import { v4 as uuidv4 } from 'uuid';

export interface SessionLog {
  id: string;
  agentType: string;
  taskId: string;
  phase: string;
  outcome: string;
  message: string;
  startedAt: string;
  endedAt?: string;
}

type SessionRow = RowDataPacket & {
  id: string;
  agent_type: string;
  task_id: string | null;
  phases: string | Array<{ phase: string; timestamp: string }> | null;
  outcome: string;
  message: string | null;
  action_taken: string | null;
  reason: string | null;
  started_at: Date;
  ended_at: Date | null;
};

/**
 * Session 仓库
 */
export class SessionRepository extends BaseRepository<SessionLog> {
  constructor(db: Database) {
    super(db, 'sessions');
  }

  /**
   * 创建执行会话
   */
  async createSession(params: {
    agentType: string;
    taskId: string;
    phase: string;
    message: string;
  }): Promise<SessionLog> {
    const id = uuidv4();
    const now = new Date();

    await this.db.insert('sessions', {
      id,
      agent_type: params.agentType,
      task_id: params.taskId,
      phases: JSON.stringify([{ phase: params.phase, timestamp: now.toISOString() }]),
      outcome: 'partial',
      message: params.message,
      started_at: now,
    });

    return (await this.findById(id))!;
  }

  /**
   * 更新会话状态
   */
  async updateSession(id: string, params: {
    outcome?: string;
    message?: string;
    endedAt?: string;
  }): Promise<void> {
    const updates: Record<string, unknown> = {};

    if (params.outcome) updates.outcome = params.outcome;
    if (params.message) updates.message = params.message;
    if (params.endedAt) updates.ended_at = new Date(params.endedAt);

    if (Object.keys(updates).length > 0) {
      await this.db.update('sessions', updates, 'id = ?', [id]);
    }
  }

  /**
   * 获取任务的所有会话
   */
  async getSessionsByTaskId(taskId: string): Promise<SessionLog[]> {
    const rows = await this.db.findAll<SessionRow>('sessions', {
      where: 'task_id = ?',
      params: [taskId],
      orderBy: 'started_at ASC',
    });
    return rows.map(row => this.toEntity(row));
  }

  /**
   * 获取最近的会话
   */
  async getRecentSessions(limit: number = 100): Promise<SessionLog[]> {
    const rows = await this.db.findAll<SessionRow>('sessions', {
      orderBy: 'started_at DESC',
      limit,
    });
    return rows.map(row => this.toEntity(row));
  }

  /**
   * 转换为实体
   */
  protected toEntity(row: SessionRow): SessionLog {
    // phases 可能已经是对象（MySQL JSON 类型直接返回对象）
    let phases: Array<{ phase: string; timestamp: string }> = [];
    if (row.phases) {
      try {
        phases = typeof row.phases === 'string' ? JSON.parse(row.phases) : row.phases;
      } catch {
        phases = [];
      }
    }

    return {
      id: row.id,
      agentType: row.agent_type,
      taskId: row.task_id || '',
      phase: phases[0]?.phase || '',
      outcome: row.outcome,
      message: row.message || '',
      startedAt: this.formatTimestamp(row.started_at) || '',
      endedAt: this.formatTimestamp(row.ended_at) || undefined,
    };
  }
}