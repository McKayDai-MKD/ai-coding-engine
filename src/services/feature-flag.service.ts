/**
 * Feature Flag Service - 特性开关服务
 *
 * 管理功能开关，支持灰度发布
 */

/**
 * 特性开关
 */
export interface FeatureFlag {
  key: string;
  name: string;
  description?: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * 查询参数
 */
interface ListOptions {
  enabled?: boolean;
}

/**
 * Feature Flag Service
 */
export class FeatureFlagService {
  private flags: Map<string, FeatureFlag> = new Map();

  /**
   * 创建特性开关
   */
  async create(flag: FeatureFlag): Promise<FeatureFlag> {
    if (this.flags.has(flag.key)) {
      throw new Error(`Feature flag '${flag.key}' already exists`);
    }

    const now = new Date().toISOString();
    const record: FeatureFlag = {
      ...flag,
      createdAt: now,
      updatedAt: now,
    };

    this.flags.set(flag.key, record);

    return record;
  }

  /**
   * 获取特性开关
   */
  async get(key: string): Promise<FeatureFlag | null> {
    return this.flags.get(key) || null;
  }

  /**
   * 更新特性开关
   */
  async update(key: string, updates: Partial<FeatureFlag>): Promise<FeatureFlag | null> {
    const existing = this.flags.get(key);

    if (!existing) {
      return null;
    }

    const updated: FeatureFlag = {
      ...existing,
      ...updates,
      key: existing.key, // 不允许修改 key
      updatedAt: new Date().toISOString(),
    };

    this.flags.set(key, updated);

    return updated;
  }

  /**
   * 删除特性开关
   */
  async delete(key: string): Promise<boolean> {
    return this.flags.delete(key);
  }

  /**
   * 检查是否启用
   */
  async isEnabled(key: string): Promise<boolean> {
    const flag = this.flags.get(key);
    return flag?.enabled ?? false;
  }

  /**
   * 列出所有特性开关
   */
  async list(options?: ListOptions): Promise<FeatureFlag[]> {
    let flags = Array.from(this.flags.values());

    if (options?.enabled !== undefined) {
      flags = flags.filter(f => f.enabled === options.enabled);
    }

    return flags;
  }

  /**
   * 批量启用
   */
  async enableAll(keys: string[]): Promise<void> {
    for (const key of keys) {
      await this.update(key, { enabled: true });
    }
  }

  /**
   * 批量禁用
   */
  async disableAll(keys: string[]): Promise<void> {
    for (const key of keys) {
      await this.update(key, { enabled: false });
    }
  }

  /**
   * 切换状态
   */
  async toggle(key: string): Promise<FeatureFlag | null> {
    const flag = await this.get(key);

    if (!flag) {
      return null;
    }

    return this.update(key, { enabled: !flag.enabled });
  }
}

/**
 * 工厂函数
 */
export function createFeatureFlagService(): FeatureFlagService {
  return new FeatureFlagService();
}