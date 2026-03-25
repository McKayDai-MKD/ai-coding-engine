import type { Domain, CreateDomainParams, UpdateDomainParams, DomainFilter, HealthSnapshot, FileInfo, SessionPhase, FixHistoryEntry } from '../../types';
import { BaseRepository } from '../base-repository';
import type { Database } from '../database';
import { v4 as uuidv4 } from 'uuid';

type DomainRow = {
  id: string;
  task_id: string;
  name: string;
  description: string | null;
  status: string;
  passes: number; // MySQL boolean as tinyint
  health_score: number;
  coverage: number | null;
  complexity: number | null;
  source_files: string | null;
  test_files: string | null;
  doc_files: string | null;
  blockers: string | null;
  created_at: Date;
  updated_at: Date;
  last_scan_at: Date | null;
};

/**
 * 域仓库
 */
export class DomainRepository extends BaseRepository<Domain> {
  constructor(db: Database) {
    super(db, 'domains');
  }

  /**
   * 创建域
   */
  async create(params: CreateDomainParams): Promise<Domain> {
    const id = `DOMAIN-${uuidv4().substring(0, 8).toUpperCase()}`;
    const now = new Date();

    await this.db.insert(this.tableName, {
      id,
      task_id: params.taskId,
      name: params.name,
      description: params.description || null,
      status: 'pending',
      passes: false,
      health_score: 0,
      coverage: null,
      complexity: null,
      source_files: '[]',
      test_files: '[]',
      doc_files: '[]',
      blockers: '[]',
      created_at: now,
      updated_at: now,
    });

    return (await this.findById(id))!;
  }

  /**
   * 更新域
   */
  async update(id: string, updates: UpdateDomainParams): Promise<Domain | null> {
    const row: Record<string, unknown> = { updated_at: new Date() };

    if (updates.status !== undefined) row.status = updates.status;
    if (updates.passes !== undefined) row.passes = updates.passes ? 1 : 0;

    if (updates.files) {
      if (updates.files.source) row.source_files = JSON.stringify(updates.files.source);
      if (updates.files.tests) row.test_files = JSON.stringify(updates.files.tests);
      if (updates.files.docs) row.doc_files = JSON.stringify(updates.files.docs);
    }

    if (updates.health) {
      if (updates.health.score !== undefined) row.health_score = updates.health.score;
      if (updates.health.coverage !== undefined) row.coverage = updates.health.coverage;
      if (updates.health.complexity !== undefined) row.complexity = updates.health.complexity;
      if (updates.health.lastScan !== undefined) row.last_scan_at = updates.health.lastScan;
    }

    if (updates.blockers !== undefined) row.blockers = JSON.stringify(updates.blockers);

    await this.db.update(this.tableName, row, 'id = ?', [id]);

    // 处理嵌套更新
    if (updates.addFixHistory) {
      await this.addFixHistory(id, updates.addFixHistory);
    }

    if (updates.addSession) {
      await this.addSession(id, updates.addSession);
    }

    return this.findById(id);
  }

  /**
   * 添加修复历史
   */
  private async addFixHistory(domainId: string, entry: FixHistoryEntry): Promise<void> {
    await this.db.insert('fix_history', {
      id: uuidv4(),
      issue_id: entry.issueId,
      domain_id: domainId,
      attempt_number: entry.attempt,
      approach: entry.approach,
      result: entry.result,
      error_message: entry.error || null,
      started_at: entry.startedAt,
      ended_at: entry.endedAt,
    });
  }

  /**
   * 添加会话记录
   */
  private async addSession(domainId: string, session: SessionPhase): Promise<void> {
    await this.db.insert('sessions', {
      id: `SESSION-${uuidv4().substring(0, 8).toUpperCase()}`,
      agent_type: 'builder',
      domain_id: domainId,
      phases: JSON.stringify([session]),
      outcome: session.outcome,
      retry_count: session.retryCount || 0,
      started_at: session.startedAt,
      ended_at: session.endedAt || new Date(),
    });
  }

  /**
   * 获取域的修复历史
   */
  async getFixHistory(domainId: string): Promise<FixHistoryEntry[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await this.db.query<any[]>(
      `SELECT issue_id, attempt_number, approach, result, error_message, started_at, ended_at
       FROM fix_history WHERE domain_id = ? ORDER BY started_at DESC`,
      [domainId]
    );

    return rows.map(row => ({
      issueId: row.issue_id,
      attempt: row.attempt_number,
      approach: row.approach,
      result: row.result as 'fixed' | 'failed',
      error: row.error_message || undefined,
      startedAt: this.formatTimestamp(row.started_at)!,
      endedAt: this.formatTimestamp(row.ended_at)!,
    }));
  }

  /**
   * 获取域的会话历史
   */
  async getSessions(domainId: string): Promise<SessionPhase[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await this.db.query<any[]>(
      `SELECT phases FROM sessions WHERE domain_id = ? ORDER BY started_at DESC`,
      [domainId]
    );

    const sessions: SessionPhase[] = [];
    for (const row of rows) {
      const phases = this.parseJson<SessionPhase[]>(row.phases, []);
      sessions.push(...phases);
    }

    return sessions;
  }

  /**
   * 按任务ID查找
   */
  async findByTaskId(taskId: string): Promise<Domain[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await this.db.findAll<any>(this.tableName, {
      where: 'task_id = ?',
      params: [taskId],
      orderBy: 'created_at ASC',
    });
    return rows.map(row => this.toEntity(row));
  }

  /**
   * 按状态查找
   */
  async findByStatus(status: string): Promise<Domain[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await this.db.findAll<any>(this.tableName, {
      where: 'status = ?',
      params: [status],
      orderBy: 'updated_at DESC',
    });
    return rows.map(row => this.toEntity(row));
  }

  /**
   * 获取需要验证的域
   */
  async getDomainsNeedingVerification(): Promise<Domain[]> {
    return this.findByStatus('dev_complete');
  }

  /**
   * 获取需要修复的域
   */
  async getDomainsNeedingHealing(): Promise<Domain[]> {
    return this.findByStatus('healing');
  }

  /**
   * 获取阻塞的域
   */
  async getBlockedDomains(): Promise<Domain[]> {
    return this.findByStatus('blocked');
  }

  /**
   * 获取统计
   */
  async getStatistics(): Promise<{
    total: number;
    byStatus: Record<string, number>;
    averageHealth: number;
  }> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await this.db.query<any[]>(
      `SELECT status, COUNT(*) as count FROM ${this.tableName} GROUP BY status`
    );

    const byStatus: Record<string, number> = {
      pending: 0,
      in_progress: 0,
      dev_complete: 0,
      verifying: 0,
      healing: 0,
      done: 0,
      blocked: 0,
    };

    for (const row of rows) {
      byStatus[row.status] = row.count;
    }

    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const avgRow = await this.db.queryOne<any>(
      `SELECT AVG(health_score) as avg FROM ${this.tableName}`
    );

    return {
      total,
      byStatus,
      averageHealth: avgRow?.avg || 0,
    };
  }

  /**
   * 按过滤器查询
   */
  async findByFilter(filter: DomainFilter): Promise<Domain[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.taskId) {
      conditions.push('task_id = ?');
      params.push(filter.taskId);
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

    if (filter.passes !== undefined) {
      conditions.push('passes = ?');
      params.push(filter.passes ? 1 : 0);
    }

    if (filter.minHealthScore !== undefined) {
      conditions.push('health_score >= ?');
      params.push(filter.minHealthScore);
    }

    if (filter.maxHealthScore !== undefined) {
      conditions.push('health_score <= ?');
      params.push(filter.maxHealthScore);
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
      orderBy: 'updated_at DESC',
    });
  }

  /**
   * 转换为实体
   */
  protected toEntity(row: DomainRow): Domain {
    const files: FileInfo = {
      source: this.parseJson(row.source_files, []),
      tests: this.parseJson(row.test_files, []),
      docs: this.parseJson(row.doc_files, []),
    };

    const health: HealthSnapshot = {
      score: row.health_score,
      coverage: row.coverage || 0,
      complexity: row.complexity || 0,
      lastScan: this.formatTimestamp(row.last_scan_at),
    };

    return {
      id: row.id,
      taskId: row.task_id,
      name: row.name,
      description: row.description || '',
      status: row.status as Domain['status'],
      passes: row.passes === 1,
      files,
      health,
      sessions: [], // 需要单独查询
      fixHistory: [], // 需要单独查询
      relatedKnowledge: [],
      blockers: this.parseJson(row.blockers, []),
      createdAt: this.formatTimestamp(row.created_at)!,
      updatedAt: this.formatTimestamp(row.updated_at)!,
    };
  }
}