/**
 * MetricsService 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('MetricsService', () => {
  describe('实例创建', () => {
    it('应该创建 MetricsService 实例', () => {
      const { createMetricsService } = require('../../src/services/metrics.service');
      const metrics = createMetricsService();

      expect(metrics).toBeDefined();
    });
  });

  describe('指标记录', () => {
    it('应该记录指标', () => {
      const { createMetricsService } = require('../../src/services/metrics.service');
      const metrics = createMetricsService();

      metrics.record('request_duration', 150, { endpoint: '/api/tasks' });

      const values = metrics.getValues('request_duration');
      expect(values.length).toBe(1);
      expect(values[0].value).toBe(150);
    });

    it('应该记录多个指标', () => {
      const { createMetricsService } = require('../../src/services/metrics.service');
      const metrics = createMetricsService();

      metrics.record('request_duration', 100);
      metrics.record('request_duration', 200);
      metrics.record('request_duration', 300);

      const values = metrics.getValues('request_duration');
      expect(values.length).toBe(3);
    });
  });

  describe('统计计算', () => {
    it('应该计算平均值', () => {
      const { createMetricsService } = require('../../src/services/metrics.service');
      const metrics = createMetricsService();

      metrics.record('latency', 100);
      metrics.record('latency', 200);
      metrics.record('latency', 300);

      const avg = metrics.average('latency');
      expect(avg).toBe(200);
    });

    it('应该计算最大值和最小值', () => {
      const { createMetricsService } = require('../../src/services/metrics.service');
      const metrics = createMetricsService();

      metrics.record('latency', 100);
      metrics.record('latency', 200);
      metrics.record('latency', 300);

      expect(metrics.max('latency')).toBe(300);
      expect(metrics.min('latency')).toBe(100);
    });

    it('应该计算百分位数', () => {
      const { createMetricsService } = require('../../src/services/metrics.service');
      const metrics = createMetricsService();

      for (let i = 1; i <= 100; i++) {
        metrics.record('latency', i);
      }

      expect(metrics.percentile('latency', 50)).toBe(50);
      expect(metrics.percentile('latency', 95)).toBe(95);
    });
  });

  describe('计数器', () => {
    it('应该增加计数器', () => {
      const { createMetricsService } = require('../../src/services/metrics.service');
      const metrics = createMetricsService();

      metrics.increment('requests');
      metrics.increment('requests');
      metrics.increment('requests');

      expect(metrics.counter('requests')).toBe(3);
    });

    it('应该重置计数器', () => {
      const { createMetricsService } = require('../../src/services/metrics.service');
      const metrics = createMetricsService();

      metrics.increment('requests', 10);
      metrics.resetCounter('requests');

      expect(metrics.counter('requests')).toBe(0);
    });
  });

  describe('导出', () => {
    it('应该导出 Prometheus 格式', () => {
      const { createMetricsService } = require('../../src/services/metrics.service');
      const metrics = createMetricsService();

      metrics.increment('requests', 100);
      metrics.record('latency', 50);

      const exported = metrics.exportPrometheus();

      expect(exported).toContain('requests');
      expect(exported).toContain('latency');
    });
  });
});