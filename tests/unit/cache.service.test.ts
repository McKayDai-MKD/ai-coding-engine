/**
 * CacheService 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('CacheService', () => {
  describe('实例创建', () => {
    it('应该创建 CacheService 实例', () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      expect(cache).toBeDefined();
    });
  });

  describe('基本操作', () => {
    it('应该设置缓存值', () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.set('key1', 'value1');

      expect(cache.get('key1')).toBe('value1');
    });

    it('应该获取缓存值', () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.set('key1', 'value1');

      expect(cache.get('key1')).toBe('value1');
      expect(cache.get('nonexistent')).toBeUndefined();
    });

    it('应该删除缓存值', () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.set('key1', 'value1');
      cache.delete('key1');

      expect(cache.get('key1')).toBeUndefined();
    });

    it('应该检查键是否存在', () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.set('key1', 'value1');

      expect(cache.has('key1')).toBe(true);
      expect(cache.has('nonexistent')).toBe(false);
    });
  });

  describe('TTL 过期', () => {
    it('应该设置带 TTL 的缓存', async () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.set('key1', 'value1', { ttl: 100 }); // 100ms

      expect(cache.get('key1')).toBe('value1');

      // 等待过期
      await new Promise(resolve => setTimeout(resolve, 150));

      expect(cache.get('key1')).toBeUndefined();
    });

    it('应该获取剩余 TTL', async () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.set('key1', 'value1', { ttl: 1000 });

      const ttl = cache.getTTL('key1');

      expect(ttl).toBeGreaterThan(0);
      expect(ttl).toBeLessThanOrEqual(1000);
    });
  });

  describe('批量操作', () => {
    it('应该批量设置', () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.mset({ key1: 'value1', key2: 'value2', key3: 'value3' });

      expect(cache.get('key1')).toBe('value1');
      expect(cache.get('key2')).toBe('value2');
      expect(cache.get('key3')).toBe('value3');
    });

    it('应该批量获取', () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.set('key1', 'value1');
      cache.set('key2', 'value2');

      const values = cache.mget(['key1', 'key2', 'key3']);

      expect(values['key1']).toBe('value1');
      expect(values['key2']).toBe('value2');
      expect(values['key3']).toBeUndefined();
    });
  });

  describe('清空操作', () => {
    it('应该清空所有缓存', () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.set('key1', 'value1');
      cache.set('key2', 'value2');
      cache.clear();

      expect(cache.size()).toBe(0);
    });

    it('应该获取缓存大小', () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.set('key1', 'value1');
      cache.set('key2', 'value2');

      expect(cache.size()).toBe(2);
    });
  });

  describe('统计信息', () => {
    it('应该获取缓存统计', () => {
      const { createCacheService } = require('../../src/services/cache.service');
      const cache = createCacheService();

      cache.set('key1', 'value1');
      cache.get('key1'); // hit
      cache.get('nonexistent'); // miss

      const stats = cache.getStats();

      expect(stats.hits).toBe(1);
      expect(stats.misses).toBe(1);
      expect(stats.keys).toBe(1);
    });
  });
});