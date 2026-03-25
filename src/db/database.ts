import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import type { ID } from '../types';

/**
 * 数据库配置
 */
export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  poolMin: number;
  poolMax: number;
}

/**
 * 默认配置
 */
const defaultConfig: DatabaseConfig = {
  host: process.env['DB_HOST'] || 'localhost',
  port: parseInt(process.env['DB_PORT'] || '3306', 10),
  database: process.env['DB_NAME'] || 'ai_coding_engine',
  user: process.env['DB_USER'] || 'ai_coding',
  password: process.env['DB_PASSWORD'] || 'ai_coding_password',
  poolMin: parseInt(process.env['DB_POOL_MIN'] || '2', 10),
  poolMax: parseInt(process.env['DB_POOL_MAX'] || '10', 10),
};

/**
 * 数据库连接管理器
 */
export class Database {
  private static instance: Database | null = null;
  private pool: Pool | null = null;
  private config: DatabaseConfig;

  constructor(config: Partial<DatabaseConfig> = {}) {
    this.config = { ...defaultConfig, ...config };
  }

  /**
   * 获取单例实例
   */
  static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  /**
   * 初始化连接池
   */
  async connect(): Promise<void> {
    if (this.pool) {
      return;
    }

    this.pool = mysql.createPool({
      host: this.config.host,
      port: this.config.port,
      database: this.config.database,
      user: this.config.user,
      password: this.config.password,
      waitForConnections: true,
      connectionLimit: this.config.poolMax,
      queueLimit: 0,
      charset: 'utf8mb4',
      timezone: '+00:00',
    });

    // 测试连接
    const conn = await this.pool.getConnection();
    await conn.ping();
    conn.release();

    console.log(`Database connected: ${this.config.host}:${this.config.port}/${this.config.database}`);
  }

  /**
   * 关闭连接池
   */
  async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      console.log('Database disconnected');
    }
  }

  /**
   * 关闭连接池 (alias for disconnect)
   */
  async close(): Promise<void> {
    return this.disconnect();
  }

  /**
   * Ping 数据库
   */
  async ping(): Promise<void> {
    if (!this.pool) {
      await this.connect();
    }
    const conn = await this.pool!.getConnection();
    await conn.ping();
    conn.release();
  }

  /**
   * 获取连接
   */
  async getConnection(): Promise<PoolConnection> {
    if (!this.pool) {
      await this.connect();
    }
    return this.pool!.getConnection();
  }

  /**
   * 执行查询
   */
  async query<T extends RowDataPacket[]>(
    sql: string,
    params?: unknown[]
  ): Promise<T> {
    const conn = await this.getConnection();
    try {
      const [rows] = await conn.query<T>(sql, params);
      return rows;
    } finally {
      conn.release();
    }
  }

  /**
   * 执行查询（返回单行）
   */
  async queryOne<T extends RowDataPacket>(
    sql: string,
    params?: unknown[]
  ): Promise<T | null> {
    const rows = await this.query<T[]>(sql, params);
    return rows.length > 0 ? rows[0] ?? null : null;
  }

  /**
   * 执行更新/插入/删除
   */
  async execute(
    sql: string,
    params: unknown[] = []
  ): Promise<ResultSetHeader> {
    const conn = await this.getConnection();
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [result] = await conn.execute<ResultSetHeader>(sql, params as any[]);
      return result;
    } finally {
      conn.release();
    }
  }

  /**
   * 插入数据并返回 ID
   */
  async insert(table: string, data: Record<string, unknown>): Promise<ID> {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map(() => '?').join(', ');

    const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`;
    const result = await this.execute(sql, values);
    return result.insertId.toString();
  }

  /**
   * 批量插入
   */
  async insertBatch(table: string, data: Record<string, unknown>[]): Promise<number> {
    if (data.length === 0) return 0;

    const firstRow = data[0];
    if (!firstRow) return 0;

    const keys = Object.keys(firstRow);
    const placeholders = keys.map(() => '?').join(', ');
    const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`;

    const conn = await this.getConnection();
    try {
      await conn.beginTransaction();

      for (const row of data) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await conn.execute(sql, Object.values(row) as any[]);
      }

      await conn.commit();
      return data.length;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  /**
   * 更新数据
   */
  async update(
    table: string,
    data: Record<string, unknown>,
    where: string,
    whereParams: unknown[] = []
  ): Promise<number> {
    const setClauses = Object.keys(data).map(k => `${k} = ?`).join(', ');
    const sql = `UPDATE ${table} SET ${setClauses} WHERE ${where}`;
    const params = [...Object.values(data), ...whereParams];

    const result = await this.execute(sql, params);
    return result.affectedRows;
  }

  /**
   * 删除数据
   */
  async delete(table: string, where: string, params?: unknown[]): Promise<number> {
    const sql = `DELETE FROM ${table} WHERE ${where}`;
    const result = await this.execute(sql, params);
    return result.affectedRows;
  }

  /**
   * 查找单条记录
   */
  async findById<T extends RowDataPacket>(table: string, id: ID): Promise<T | null> {
    return this.queryOne<T>(`SELECT * FROM ${table} WHERE id = ?`, [id]);
  }

  /**
   * 查找所有记录
   */
  async findAll<T extends RowDataPacket>(
    table: string,
    options?: {
      where?: string;
      params?: unknown[];
      orderBy?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<T[]> {
    let sql = `SELECT * FROM ${table}`;

    if (options?.where) {
      sql += ` WHERE ${options.where}`;
    }

    if (options?.orderBy) {
      sql += ` ORDER BY ${options.orderBy}`;
    }

    if (options?.limit) {
      sql += ` LIMIT ${options.limit}`;
      if (options?.offset) {
        sql += ` OFFSET ${options.offset}`;
      }
    }

    return this.query<T[]>(sql, options?.params);
  }

  /**
   * 计数
   */
  async count(table: string, where?: string, params?: unknown[]): Promise<number> {
    let sql = `SELECT COUNT(*) as count FROM ${table}`;
    if (where) {
      sql += ` WHERE ${where}`;
    }
    const row = await this.queryOne<RowDataPacket & { count: number }>(sql, params);
    return row?.count || 0;
  }

  /**
   * 事务
   */
  async transaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
    const conn = await this.getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  /**
   * 健康检查
   */
  async healthCheck(): Promise<{ healthy: boolean; latency?: number; error?: string }> {
    try {
      const start = Date.now();
      const conn = await this.getConnection();
      await conn.ping();
      conn.release();
      return { healthy: true, latency: Date.now() - start };
    } catch (error) {
      return { healthy: false, error: String(error) };
    }
  }
}

// 单例实例
let dbInstance: Database | null = null;

/**
 * 获取数据库实例
 */
export function getDatabase(config?: Partial<DatabaseConfig>): Database {
  if (!dbInstance) {
    dbInstance = new Database(config);
  }
  return dbInstance;
}

export default Database;