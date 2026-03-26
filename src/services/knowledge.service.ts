/**
 * 知识库服务
 *
 * 支持知识的存储、检索和学习
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * 知识条目
 */
interface KnowledgeEntry {
  id: string;
  title: string;
  type: string;
  content: string;
  tags: string[];
}

/**
 * 知识库服务
 */
class KnowledgeService {
  private entries: KnowledgeEntry[] = [];

  async store(entry: any): Promise<{ success: boolean; id: string }> {
    const id = `kb-${uuidv4().substring(0, 8)}`;
    this.entries.push({ id, ...entry });
    return { success: true, id };
  }

  async search(query: string | { tags: string[] }): Promise<{ success: boolean; entries: KnowledgeEntry[] }> {
    let results: KnowledgeEntry[];

    if (typeof query === 'string') {
      results = this.entries.filter(e =>
        e.title.includes(query) || e.content.includes(query)
      );
    } else {
      // 按标签搜索
      results = this.entries.filter(e =>
        query.tags.some(tag => e.tags.includes(tag))
      );
    }

    return { success: true, entries: results };
  }

  async get(id: string): Promise<{ success: boolean; entry?: KnowledgeEntry }> {
    const entry = this.entries.find(e => e.id === id);
    if (entry) {
      return { success: true, entry };
    }
    return { success: false };
  }

  async update(id: string, updates: Partial<KnowledgeEntry>): Promise<{ success: boolean }> {
    const index = this.entries.findIndex(e => e.id === id);
    if (index >= 0) {
      this.entries[index] = { ...this.entries[index], ...updates };
      return { success: true };
    }
    return { success: false };
  }

  async delete(id: string): Promise<{ success: boolean }> {
    const index = this.entries.findIndex(e => e.id === id);
    if (index >= 0) {
      this.entries.splice(index, 1);
      return { success: true };
    }
    return { success: false };
  }

  async learn(options: {
    type: string;
    context: string;
    solution: string;
    success: boolean;
    tags: string[];
  }): Promise<{ success: boolean; id: string }> {
    const id = `kb-${uuidv4().substring(0, 8)}`;

    this.entries.push({
      id,
      title: options.context,
      type: options.type,
      content: options.solution,
      tags: options.tags,
    });

    return { success: true, id };
  }

  getStats(): { total: number; byType: Record<string, number> } {
    const byType: Record<string, number> = {};

    for (const entry of this.entries) {
      byType[entry.type] = (byType[entry.type] || 0) + 1;
    }

    return {
      total: this.entries.length,
      byType,
    };
  }
}

/**
 * 创建知识库服务实例
 */
export function createKnowledgeService(): KnowledgeService {
  return new KnowledgeService();
}