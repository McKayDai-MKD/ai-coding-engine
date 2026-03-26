/**
 * CacheService - 缓存服务
 *
 * 提供内存缓存、TTL 过期、批量操作、统计功能
 */

/**
 * 缓存项
 */
interface CacheItem {
  value: any;
  expiresAt?: number;
}

/**
 * CacheService 缓存服务
 */
class CacheService {
  private cache: Map<string, CacheItem> = new Map();
  private stats = {
    hits: 0,
    misses: 0,
  };

  set(key: string, value: any, options?: { ttl?: number }): void {
    const item: CacheItem = { value };

    if (options?.ttl) {
      item.expiresAt = Date.now() + options.ttl;
    }

    this.cache.set(key, item);
  }

  get(key: string): any {
    const item = this.cache.get(key);

    if (!item) {
      this.stats.misses++;
      return undefined;
    }

    // 检查是否过期
    if (item.expiresAt && Date.now() > item.expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      return undefined;
    }

    this.stats.hits++;
    return item.value;
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  has(key: string): boolean {
    const item = this.cache.get(key);
    if (!item) return false;

    // 检查是否过期
    if (item.expiresAt && Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  getTTL(key: string): number | undefined {
    const item = this.cache.get(key);
    if (!item || !item.expiresAt) return undefined;

    const remaining = item.expiresAt - Date.now();
    return remaining > 0 ? remaining : 0;
  }

  mset(entries: Record<string, any>): void {
    for (const [key, value] of Object.entries(entries)) {
      this.set(key, value);
    }
  }

  mget(keys: string[]): Record<string, any> {
    const result: Record<string, any> = {};
    for (const key of keys) {
      result[key] = this.get(key);
    }
    return result;
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }

  getStats(): { hits: number; misses: number; keys: number } {
    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      keys: this.cache.size,
    };
  }

  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  resetStats(): void {
    this.stats.hits = 0;
    this.stats.misses = 0;
  }
}

/**
 * 创建 CacheService 实例
 */
export function createCacheService(): CacheService {
  return new CacheService();
}