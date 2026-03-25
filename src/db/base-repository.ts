import type { ID, Timestamp } from '../types';
import type { Database } from './database';

/**
 * Repository 基类
 */
export abstract class BaseRepository<T> {
  protected db: Database;
  protected tableName: string;

  constructor(db: Database, tableName: string) {
    this.db = db;
    this.tableName = tableName;
  }

  /**
   * 根据ID查找
   */
  async findById(id: ID): Promise<T | null> {
    const row = await this.db.findById(this.tableName, id);
    return row ? this.toEntity(row) : null;
  }

  /**
   * 查找所有
   */
  async findAll(options?: {
    where?: string;
    params?: unknown[];
    orderBy?: string;
    limit?: number;
    offset?: number;
  }): Promise<T[]> {
    const rows = await this.db.findAll(this.tableName, options);
    return rows.map(row => this.toEntity(row));
  }

  /**
   * 计数
   */
  async count(where?: string, params?: unknown[]): Promise<number> {
    return this.db.count(this.tableName, where, params);
  }

  /**
   * 删除
   */
  async deleteById(id: ID): Promise<boolean> {
    const affected = await this.db.delete(this.tableName, 'id = ?', [id]);
    return affected > 0;
  }

  /**
   * 软删除（如果支持）
   */
  async softDelete(id: ID): Promise<boolean> {
    const affected = await this.db.update(
      this.tableName,
      { deleted_at: new Date() },
      'id = ?',
      [id]
    );
    return affected > 0;
  }

  /**
   * 批量删除
   */
  async deleteWhere(where: string, params?: unknown[]): Promise<number> {
    return this.db.delete(this.tableName, where, params);
  }

  /**
   * 检查是否存在
   */
  async exists(id: ID): Promise<boolean> {
    const count = await this.db.count(this.tableName, 'id = ?', [id]);
    return count > 0;
  }

  /**
   * 分页查询
   */
  async paginate(
    page: number,
    pageSize: number,
    options?: {
      where?: string;
      params?: unknown[];
      orderBy?: string;
    }
  ): Promise<{ data: T[]; total: number; page: number; pageSize: number; totalPages: number }> {
    const offset = (page - 1) * pageSize;

    const [data, total] = await Promise.all([
      this.findAll({
        ...options,
        limit: pageSize,
        offset,
      }),
      this.count(options?.where, options?.params),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * 将数据库行转换为实体
   */
  protected abstract toEntity(row: Record<string, unknown>): T;

  /**
   * 将实体转换为数据库行
   */
  protected toRow(entity: Partial<T>): Record<string, unknown> {
    return entity as Record<string, unknown>;
  }

  /**
   * 解析 JSON 字段
   */
  protected parseJson<V>(value: string | null | V, defaultValue: V): V {
    if (value === null || value === undefined) {
      return defaultValue;
    }
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return defaultValue;
      }
    }
    return value as V;
  }

  /**
   * 格式化时间戳
   */
  protected formatTimestamp(date: Date | string | null): Timestamp | null {
    if (!date) return null;
    if (typeof date === 'string') return date;
    return date.toISOString();
  }

  /**
   * 解析时间戳
   */
  protected parseTimestamp(value: string | Date | null): Date | null {
    if (!value) return null;
    return new Date(value);
  }
}