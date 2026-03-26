/**
 * ConfigService - 配置管理服务
 *
 * 提供配置读取、验证、环境变量加载、监听功能
 */

/**
 * 配置验证规则
 */
interface ValidationRule {
  type?: 'string' | 'number' | 'boolean';
  required?: boolean;
  min?: number;
  max?: number;
}

/**
 * ConfigService 配置服务
 */
class ConfigService {
  private config: Map<string, any> = new Map();
  private listeners: Map<string, (() => void)[]> = new Map();

  get(key: string, defaultValue?: any): any {
    if (this.config.has(key)) {
      return this.config.get(key);
    }
    return defaultValue;
  }

  set(key: string, value: any): void {
    const oldValue = this.config.get(key);
    this.config.set(key, value);

    // 触发监听器
    if (oldValue !== value) {
      const listeners = this.listeners.get(key) || [];
      listeners.forEach(fn => fn());
    }
  }

  validate(schema: Record<string, ValidationRule>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    for (const [key, rule] of Object.entries(schema)) {
      const value = this.get(key);

      if (rule.required && value === undefined) {
        errors.push(`${key} is required`);
        continue;
      }

      if (value !== undefined && rule.type) {
        const actualType = typeof value;
        if (actualType !== rule.type) {
          errors.push(`${key} must be ${rule.type}, got ${actualType}`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  loadFromEnv(prefix: string, namespace?: string): void {
    for (const [key, value] of Object.entries(process.env)) {
      if (key.startsWith(prefix)) {
        const configKey = key.substring(prefix.length).toLowerCase();
        const fullKey = namespace ? `${namespace}.${configKey}` : configKey;
        this.set(fullKey, value);
      }
    }
  }

  merge(data: Record<string, any>): void {
    for (const [key, value] of Object.entries(data)) {
      const existing = this.config.get(key);

      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // 深度合并对象
        const merged = typeof existing === 'object' && existing !== null
          ? { ...existing, ...value }
          : value;
        this.set(key, merged);
      } else {
        this.set(key, value);
      }
    }
  }

  onChange(key: string, callback: () => void): void {
    if (!this.listeners.has(key)) {
      this.listeners.set(key, []);
    }
    this.listeners.get(key)!.push(callback);
  }
}

/**
 * 创建 ConfigService 实例
 */
export function createConfigService(): ConfigService {
  return new ConfigService();
}