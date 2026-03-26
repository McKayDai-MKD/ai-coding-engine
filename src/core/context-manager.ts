/**
 * ContextManager - 上下文管理器
 *
 * 管理系统和 Agent 的上下文数据
 */

/**
 * ContextManager 上下文管理器
 */
class ContextManager {
  private context: Map<string, any> = new Map();

  get(key: string): any {
    return this.context.get(key);
  }

  set(key: string, value: any): void {
    this.context.set(key, value);
  }

  delete(key: string): void {
    this.context.delete(key);
  }

  getAll(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [key, value] of this.context) {
      result[key] = value;
    }
    return result;
  }

  clear(): void {
    this.context.clear();
  }

  merge(data: Record<string, any>): void {
    for (const [key, value] of Object.entries(data)) {
      this.context.set(key, value);
    }
  }

  has(key: string): boolean {
    return this.context.has(key);
  }
}

/**
 * 创建 ContextManager 实例
 */
export function createContextManager(): ContextManager {
  return new ContextManager();
}