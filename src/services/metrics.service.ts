/**
 * MetricsService - 性能监控指标服务
 *
 * 提供指标记录、统计计算、Prometheus 导出
 */

/**
 * 指标值
 */
interface MetricValue {
  value: number;
  timestamp: Date;
  labels?: Record<string, string>;
}

/**
 * MetricsService 指标服务
 */
class MetricsService {
  private metrics: Map<string, MetricValue[]> = new Map();
  private counters: Map<string, number> = new Map();

  record(name: string, value: number, labels?: Record<string, string>): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    this.metrics.get(name)!.push({
      value,
      timestamp: new Date(),
      labels,
    });
  }

  getValues(name: string): MetricValue[] {
    return this.metrics.get(name) || [];
  }

  average(name: string): number {
    const values = this.getValues(name);
    if (values.length === 0) return 0;
    const sum = values.reduce((acc, v) => acc + v.value, 0);
    return sum / values.length;
  }

  max(name: string): number {
    const values = this.getValues(name);
    if (values.length === 0) return 0;
    return Math.max(...values.map(v => v.value));
  }

  min(name: string): number {
    const values = this.getValues(name);
    if (values.length === 0) return 0;
    return Math.min(...values.map(v => v.value));
  }

  percentile(name: string, p: number): number {
    const values = this.getValues(name);
    if (values.length === 0) return 0;

    const sorted = values.map(v => v.value).sort((a, b) => a - b);
    const index = Math.ceil((p / 100) * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  }

  increment(name: string, value: number = 1): void {
    const current = this.counters.get(name) || 0;
    this.counters.set(name, current + value);
  }

  counter(name: string): number {
    return this.counters.get(name) || 0;
  }

  resetCounter(name: string): void {
    this.counters.set(name, 0);
  }

  exportPrometheus(): string {
    const lines: string[] = [];

    // 导出计数器
    for (const [name, value] of this.counters) {
      lines.push(`# TYPE ${name} counter`);
      lines.push(`${name} ${value}`);
    }

    // 导出指标
    for (const [name, values] of this.metrics) {
      lines.push(`# TYPE ${name} gauge`);
      for (const v of values) {
        lines.push(`${name} ${v.value}`);
      }
    }

    return lines.join('\n');
  }
}

/**
 * 创建 MetricsService 实例
 */
export function createMetricsService(): MetricsService {
  return new MetricsService();
}