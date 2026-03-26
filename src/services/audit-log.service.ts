/**
 * Audit Log Service - 审计日志服务
 *
 * 记录和查询操作审计日志
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * 审计条目
 */
export interface AuditEntry {
  action: string;
  userId: string;
  resource: string;
  resourceId: string;
  details?: Record<string, unknown>;
}

/**
 * 存储的审计记录
 */
interface AuditRecord extends AuditEntry {
  id: string;
  timestamp: string;
}

/**
 * 查询参数
 */
export interface AuditQuery {
  action?: string;
  userId?: string;
  resource?: string;
  resourceId?: string;
  limit?: number;
  offset?: number;
}

/**
 * 查询结果
 */
export interface AuditQueryResult {
  items: AuditRecord[];
  total: number;
}

/**
 * Audit Log Service
 */
export class AuditLogService {
  private logs: AuditRecord[] = [];

  /**
   * 记录审计日志
   */
  async log(entry: AuditEntry): Promise<AuditRecord> {
    const record: AuditRecord = {
      id: `AUDIT-${uuidv4().substring(0, 8).toUpperCase()}`,
      ...entry,
      timestamp: new Date().toISOString(),
    };

    this.logs.push(record);

    return record;
  }

  /**
   * 查询审计日志
   */
  async query(query: AuditQuery): Promise<AuditQueryResult> {
    let filtered = [...this.logs];

    // 过滤条件
    if (query.action) {
      filtered = filtered.filter(l => l.action === query.action);
    }
    if (query.userId) {
      filtered = filtered.filter(l => l.userId === query.userId);
    }
    if (query.resource) {
      filtered = filtered.filter(l => l.resource === query.resource);
    }
    if (query.resourceId) {
      filtered = filtered.filter(l => l.resourceId === query.resourceId);
    }

    // 按时间倒序
    filtered.sort((a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    const total = filtered.length;

    // 分页
    const limit = query.limit ?? 20;
    const offset = query.offset ?? 0;
    const items = filtered.slice(offset, offset + limit);

    return { items, total };
  }

  /**
   * 根据 ID 获取审计日志
   */
  async getById(id: string): Promise<AuditRecord | null> {
    return this.logs.find(l => l.id === id) || null;
  }

  /**
   * 获取统计信息
   */
  async getStats(): Promise<Record<string, number>> {
    const stats: Record<string, number> = {};

    for (const log of this.logs) {
      stats[log.action] = (stats[log.action] || 0) + 1;
    }

    return stats;
  }

  /**
   * 清除所有日志
   */
  async clear(): Promise<void> {
    this.logs = [];
  }
}

/**
 * 工厂函数
 */
export function createAuditLogService(): AuditLogService {
  return new AuditLogService();
}