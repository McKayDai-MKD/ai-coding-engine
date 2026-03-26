/**
 * 域服务
 *
 * 支持域管理、状态流转、依赖追踪
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * 域状态
 */
type DomainStatus = 'pending' | 'in_dev' | 'dev_complete' | 'verifying' | 'completed' | 'blocked';

/**
 * 域
 */
interface Domain {
  id: string;
  name: string;
  description: string;
  priority: number;
  status: DomainStatus;
  dependencies: string[];
}

/**
 * 域服务
 */
class DomainService {
  private domains: Domain[] = [];

  async create(options: {
    name: string;
    description: string;
    priority: number;
  }): Promise<{ success: boolean; domainId: string }> {
    const domain: Domain = {
      id: `domain-${uuidv4().substring(0, 8)}`,
      name: options.name,
      description: options.description,
      priority: options.priority,
      status: 'pending',
      dependencies: [],
    };

    this.domains.push(domain);

    return { success: true, domainId: domain.id };
  }

  async get(domainId: string): Promise<{ success: boolean; domain?: Domain }> {
    const domain = this.domains.find(d => d.id === domainId);
    if (domain) {
      return { success: true, domain };
    }
    return { success: false };
  }

  async updateStatus(domainId: string, status: DomainStatus): Promise<{ success: boolean }> {
    const domain = this.domains.find(d => d.id === domainId);
    if (domain) {
      domain.status = status;
      return { success: true };
    }
    return { success: false };
  }

  async addDependency(domainId: string, dependencyId: string): Promise<{ success: boolean }> {
    const domain = this.domains.find(d => d.id === domainId);
    if (domain) {
      if (!domain.dependencies.includes(dependencyId)) {
        domain.dependencies.push(dependencyId);
      }
      return { success: true };
    }
    return { success: false };
  }

  async canStart(domainId: string): Promise<boolean> {
    const domain = this.domains.find(d => d.id === domainId);
    if (!domain || domain.dependencies.length === 0) {
      return true;
    }

    // 检查所有依赖是否已完成
    for (const depId of domain.dependencies) {
      const dep = this.domains.find(d => d.id === depId);
      if (!dep || dep.status !== 'completed') {
        return false;
      }
    }

    return true;
  }

  async getNextDomain(): Promise<Domain | null> {
    // 获取所有 pending 状态且依赖已完成的域
    const available = this.domains.filter(
      d => d.status === 'pending'
    );

    // 检查依赖
    const ready: Domain[] = [];
    for (const domain of available) {
      const canStart = await this.canStart(domain.id);
      if (canStart) {
        ready.push(domain);
      }
    }

    // 按优先级排序
    ready.sort((a, b) => a.priority - b.priority);

    return ready[0] || null;
  }

  getStats(): { total: number; pending: number; inDev: number; completed: number } {
    return {
      total: this.domains.length,
      pending: this.domains.filter(d => d.status === 'pending').length,
      inDev: this.domains.filter(d => d.status === 'in_dev').length,
      completed: this.domains.filter(d => d.status === 'completed').length,
    };
  }

  getAll(): Domain[] {
    return [...this.domains].sort((a, b) => a.priority - b.priority);
  }
}

/**
 * 创建域服务实例
 */
export function createDomainService(): DomainService {
  return new DomainService();
}