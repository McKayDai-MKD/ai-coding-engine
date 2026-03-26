/**
 * HumanActionRepository - 人类介入数据仓库
 *
 * 管理人类介入请求的数据访问
 */

import { BaseRepository } from '../base-repository';
import type { Database } from '../database';
import { RowDataPacket } from 'mysql2/promise';
import { v4 as uuidv4 } from 'uuid';

/**
 * 人类介入选项
 */
export interface HumanActionOption {
  id: string;
  label: string;
  description?: string;
  pros?: string[];
  cons?: string[];
}

/**
 * 人类介入类型
 */
export type HumanActionType = 'choice' | 'input' | 'resource' | 'decision' | 'clarification' | 'fix_failed';

/**
 * 人类介入状态
 */
export type HumanActionStatus = 'pending' | 'responded' | 'expired';

/**
 * 人类介入实体
 */
export interface HumanActionEntity {
  id: string;
  taskId: string | null;
  domainId: string | null;
  type: HumanActionType;
  title: string;
  description: string | null;
  options: HumanActionOption[] | null;
  defaultOption: string | null;
  status: HumanActionStatus;
  respondedAt: Date | null;
  responseType: string | null;
  responseValue: string | null;
  responseNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 创建人类介入参数
 */
export interface CreateHumanActionParams {
  taskId?: string;
  domainId?: string;
  type: HumanActionType;
  title: string;
  description?: string;
  options?: HumanActionOption[];
  defaultOption?: string;
}

/**
 * 响应参数
 */
export interface RespondParams {
  responseType: string;
  responseValue: string;
  notes?: string;
}

/**
 * 数据库行类型
 */
type HumanActionRow = RowDataPacket & {
  id: string;
  task_id: string | null;
  domain_id: string | null;
  type: string;
  title: string;
  description: string | null;
  options: string | null;
  default_option: string | null;
  status: string;
  responded_at: Date | null;
  response_type: string | null;
  response_value: string | null;
  response_notes: string | null;
  created_at: Date;
  updated_at: Date;
};

/**
 * HumanActionRepository
 */
export class HumanActionRepository extends BaseRepository<HumanActionEntity> {
  constructor(db: Database) {
    super(db, 'human_actions');
  }

  /**
   * 创建人类介入请求
   */
  async create(params: CreateHumanActionParams): Promise<HumanActionEntity> {
    const id = `ACTION-${uuidv4().substring(0, 8).toUpperCase()}`;

    await this.db.insert('human_actions', {
      id,
      task_id: params.taskId || null,
      domain_id: params.domainId || null,
      type: params.type,
      title: params.title,
      description: params.description || null,
      options: params.options ? JSON.stringify(params.options) : null,
      default_option: params.defaultOption || null,
      status: 'pending',
    });

    return (await this.findById(id))!;
  }

  /**
   * 获取待处理的介入请求
   */
  async findPending(): Promise<HumanActionEntity[]> {
    const rows = await this.db.findAll<HumanActionRow>('human_actions', {
      where: 'status = ?',
      params: ['pending'],
      orderBy: 'created_at ASC',
    });
    return rows.map(row => this.toEntity(row));
  }

  /**
   * 根据任务ID获取介入请求
   */
  async findByTaskId(taskId: string): Promise<HumanActionEntity[]> {
    const rows = await this.db.findAll<HumanActionRow>('human_actions', {
      where: 'task_id = ?',
      params: [taskId],
      orderBy: 'created_at ASC',
    });
    return rows.map(row => this.toEntity(row));
  }

  /**
   * 响应介入请求
   */
  async respond(id: string, params: RespondParams): Promise<HumanActionEntity | null> {
    const updates: Record<string, unknown> = {
      status: 'responded',
      responded_at: new Date(),
      response_type: params.responseType,
      response_value: params.responseValue,
    };

    if (params.notes) {
      updates.response_notes = params.notes;
    }

    const affectedRows = await this.db.update('human_actions', updates, 'id = ?', [id]);

    if (affectedRows === 0) {
      return null;
    }

    return this.findById(id);
  }

  /**
   * 转换数据库行到实体
   */
  protected toEntity(row: HumanActionRow): HumanActionEntity {
    let options: HumanActionOption[] | null = null;
    if (row.options) {
      try {
        options = typeof row.options === 'string' ? JSON.parse(row.options) : row.options;
      } catch {
        options = null;
      }
    }

    return {
      id: row.id,
      taskId: row.task_id,
      domainId: row.domain_id,
      type: row.type as HumanActionType,
      title: row.title,
      description: row.description,
      options,
      defaultOption: row.default_option,
      status: row.status as HumanActionStatus,
      respondedAt: row.responded_at,
      responseType: row.response_type,
      responseValue: row.response_value,
      responseNotes: row.response_notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}