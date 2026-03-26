/**
 * Knowledge Integration Service
 *
 * 实现知识库 Agent 集成
 *
 * 设计文档 (design/architecture/Detailed-Design.md:877-1003):
 * - Builder 查询知识
 * - Healer 贡献知识
 * - 自动入库
 */

import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

const logger = createLogger('knowledge');

/**
 * 知识条目类型
 */
export type KnowledgeType = 'technical' | 'pattern' | 'best_practice';

/**
 * 知识条目
 */
export interface KnowledgeEntry {
  id: string;
  title: string;
  tags: string[];
  summary: string;
  content: string;
  type: KnowledgeType;
  relatedDomains: string[];
  usageCount: number;
  helpfulnessScore: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * 知识查询参数
 */
export interface KnowledgeQuery {
  tags?: string[];
  text?: string;
  type?: KnowledgeType;
  limit?: number;
}

/**
 * 添加知识参数
 */
export interface AddEntryParams {
  title: string;
  tags: string[];
  summary: string;
  content: string;
  type: KnowledgeType;
  relatedDomains?: string[];
}

/**
 * 从修复中提取知识参数
 */
export interface ExtractFromFixParams {
  issue: {
    type: string;
    description: string;
  };
  fixAttempts: Array<{
    approach: string;
    success: boolean;
  }>;
  finalSolution: string;
  relatedDomain: string;
}

/**
 * 记录问题参数
 */
export interface RecordIssueParams {
  type: string;
  description: string;
  domain: string;
}

/**
 * 知识库统计
 */
export interface KnowledgeStats {
  totalEntries: number;
  byType: Record<KnowledgeType, number>;
  totalUsage: number;
  avgHelpfulness: number;
}

/**
 * Knowledge Service 实现
 */
export class KnowledgeService {
  private entries: Map<string, KnowledgeEntry> = new Map();
  private issueCounts: Map<string, number> = new Map();
  private tagIndex: Map<string, Set<string>> = new Map();

  /**
   * 添加知识条目
   */
  async addEntry(params: AddEntryParams): Promise<KnowledgeEntry> {
    const id = `TEC-${uuidv4().substring(0, 8)}`;
    const now = new Date().toISOString();

    const entry: KnowledgeEntry = {
      id,
      title: params.title,
      tags: params.tags,
      summary: params.summary,
      content: params.content,
      type: params.type,
      relatedDomains: params.relatedDomains || [],
      usageCount: 0,
      helpfulnessScore: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.entries.set(id, entry);

    // 更新标签索引
    for (const tag of params.tags) {
      if (!this.tagIndex.has(tag)) {
        this.tagIndex.set(tag, new Set());
      }
      this.tagIndex.get(tag)!.add(id);
    }

    logger.info('Knowledge entry added', { id, title: params.title });

    return entry;
  }

  /**
   * 查询知识
   */
  async query(params: KnowledgeQuery): Promise<KnowledgeEntry[]> {
    let results: KnowledgeEntry[] = [];

    // 按标签查询
    if (params.tags && params.tags.length > 0) {
      const matchingIds = new Set<string>();
      for (const tag of params.tags) {
        const ids = this.tagIndex.get(tag);
        if (ids) {
          for (const id of ids) {
            matchingIds.add(id);
          }
        }
      }
      results = Array.from(matchingIds)
        .map(id => this.entries.get(id)!)
        .filter(e => e !== undefined);
    } else {
      results = Array.from(this.entries.values());
    }

    // 按类型过滤
    if (params.type) {
      results = results.filter(e => e.type === params.type);
    }

    // 全文搜索
    if (params.text) {
      const searchText = params.text.toLowerCase();
      results = results.filter(e =>
        e.title.toLowerCase().includes(searchText) ||
        e.summary.toLowerCase().includes(searchText) ||
        e.content.toLowerCase().includes(searchText) ||
        e.tags.some(t => t.toLowerCase().includes(searchText))
      );
    }

    // 按帮助度评分排序
    results.sort((a, b) => b.helpfulnessScore - a.helpfulnessScore);

    // 限制结果数量
    if (params.limit) {
      results = results.slice(0, params.limit);
    }

    return results;
  }

  /**
   * 根据ID获取知识
   */
  async getById(id: string): Promise<KnowledgeEntry | null> {
    return this.entries.get(id) || null;
  }

  /**
   * 从修复中提取知识
   */
  async extractFromFix(params: ExtractFromFixParams): Promise<KnowledgeEntry> {
    // 生成标题 - 使用问题描述中的关键词
    let title = params.issue.description;
    if (title.length > 50) {
      title = title.substring(0, 50) + '...';
    }

    // 生成标签
    const tags = [params.issue.type, 'fix'];
    const descLower = params.issue.description.toLowerCase();
    if (descLower.includes('websocket')) {
      tags.push('websocket');
    }
    if (descLower.includes('null')) {
      tags.push('null-safety');
    }
    if (descLower.includes('timeout')) {
      tags.push('timeout');
    }
    if (descLower.includes('connection')) {
      tags.push('connection');
    }

    // 生成内容
    const content = `# ${title}

## 问题
${params.issue.description}

## 尝试的方案
${params.fixAttempts.map((a, i) => `${i + 1}. ${a.approach} - ${a.success ? '成功' : '失败'}`).join('\n')}

## 最终解决方案
${params.finalSolution}
`;

    const entry = await this.addEntry({
      title,
      tags: [...new Set(tags)],
      summary: params.finalSolution.substring(0, 100),
      content,
      type: 'technical',
      relatedDomains: [params.relatedDomain],
    });

    logger.info('Knowledge extracted from fix', { issueType: params.issue.type });

    return entry;
  }

  /**
   * 记录问题（用于自动入库检测）
   */
  async recordIssue(params: RecordIssueParams): Promise<KnowledgeEntry | null> {
    const key = params.type;
    const count = (this.issueCounts.get(key) || 0) + 1;
    this.issueCounts.set(key, count);

    logger.debug('Issue recorded', { type: params.type, count });

    // 达到阈值时自动入库
    if (count >= 2) {
      // 检查是否已有相关条目
      const existing = await this.query({ tags: [params.type], limit: 1 });
      if (existing.length > 0) {
        // 更新使用计数
        const entry = existing[0];
        entry.usageCount++;
        entry.relatedDomains = [...new Set([...entry.relatedDomains, params.domain])];
        entry.updatedAt = new Date().toISOString();
        this.entries.set(entry.id, entry);
        return entry;
      }

      // 创建新条目
      return this.addEntry({
        title: `${params.type.replace(/_/g, ' ')} 问题`,
        tags: [params.type],
        summary: `自动检测到的重复问题: ${params.description}`,
        content: `# ${params.type} 问题\n\n此问题已出现 ${count} 次。\n\n## 描述\n${params.description}`,
        type: 'technical',
        relatedDomains: [params.domain],
      });
    }

    return null;
  }

  /**
   * 标记知识有帮助
   */
  async markHelpful(id: string): Promise<void> {
    const entry = this.entries.get(id);
    if (entry) {
      entry.helpfulnessScore++;
      entry.usageCount++;
      entry.updatedAt = new Date().toISOString();
      this.entries.set(id, entry);

      logger.debug('Entry marked helpful', { id, score: entry.helpfulnessScore });
    }
  }

  /**
   * 更新知识条目
   */
  async update(id: string, updates: Partial<AddEntryParams>): Promise<KnowledgeEntry | null> {
    const entry = this.entries.get(id);
    if (!entry) {
      return null;
    }

    if (updates.title) entry.title = updates.title;
    if (updates.summary) entry.summary = updates.summary;
    if (updates.content) entry.content = updates.content;
    if (updates.tags) {
      // 更新标签索引
      for (const tag of entry.tags) {
        this.tagIndex.get(tag)?.delete(id);
      }
      entry.tags = updates.tags;
      for (const tag of updates.tags) {
        if (!this.tagIndex.has(tag)) {
          this.tagIndex.set(tag, new Set());
        }
        this.tagIndex.get(tag)!.add(id);
      }
    }
    entry.updatedAt = new Date().toISOString();

    this.entries.set(id, entry);

    logger.info('Entry updated', { id });

    return entry;
  }

  /**
   * 删除知识条目
   */
  async delete(id: string): Promise<boolean> {
    const entry = this.entries.get(id);
    if (!entry) {
      return false;
    }

    // 清理标签索引
    for (const tag of entry.tags) {
      this.tagIndex.get(tag)?.delete(id);
    }

    this.entries.delete(id);

    logger.info('Entry deleted', { id });

    return true;
  }

  /**
   * 获取统计信息
   */
  async getStats(): Promise<KnowledgeStats> {
    const entries = Array.from(this.entries.values());

    const byType: Record<KnowledgeType, number> = {
      technical: 0,
      pattern: 0,
      best_practice: 0,
    };

    let totalUsage = 0;
    let totalHelpfulness = 0;

    for (const entry of entries) {
      byType[entry.type]++;
      totalUsage += entry.usageCount;
      totalHelpfulness += entry.helpfulnessScore;
    }

    return {
      totalEntries: entries.length,
      byType,
      totalUsage,
      avgHelpfulness: entries.length > 0 ? totalHelpfulness / entries.length : 0,
    };
  }
}

/**
 * 创建 KnowledgeService 实例
 */
export function createKnowledgeService(): KnowledgeService {
  return new KnowledgeService();
}