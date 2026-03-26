/**
 * KnowledgeList 组件 - 知识库浏览界面
 *
 * 设计文档要求 (Detailed-Design.md:877-1003):
 * - 知识条目列表
 * - 标签索引
 * - 知识评分
 * - 搜索功能
 */

import { useState } from 'react';
import { useApi } from '../hooks/useApi';
import './KnowledgeList.css';

interface KnowledgeEntry {
  id: string;
  title: string;
  summary: string;
  content: string;
  tags: string[];
  type: 'technical' | 'pattern' | 'best_practice';
  relatedDomains: string[];
  usageCount: number;
  helpfulnessScore: number;
  createdAt: string;
  updatedAt: string;
}

interface KnowledgeData {
  entries: KnowledgeEntry[];
  statistics: {
    totalEntries: number;
    byType: {
      technical: number;
      pattern: number;
      best_practice: number;
    };
    totalUsage: number;
    avgHelpfulness: number;
  };
  tags: string[];
}

const TYPE_LABELS: Record<string, string> = {
  technical: '技术',
  pattern: '模式',
  best_practice: '最佳实践',
};

export function KnowledgeList() {
  const { data, loading, error } = useApi<KnowledgeData>('/api/knowledge');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string>('all');

  if (loading) {
    return <div className="knowledge-list loading">加载中...</div>;
  }

  if (error) {
    return <div className="knowledge-list error">错误: {error.message}</div>;
  }

  // 过滤条目
  const filteredEntries = data?.entries?.filter((entry) => {
    // 类型过滤
    if (selectedType !== 'all' && entry.type !== selectedType) {
      return false;
    }
    // 标签过滤
    if (selectedTag && !entry.tags.includes(selectedTag)) {
      return false;
    }
    // 搜索过滤
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        entry.title.toLowerCase().includes(term) ||
        entry.summary.toLowerCase().includes(term) ||
        entry.tags.some((tag) => tag.toLowerCase().includes(term))
      );
    }
    return true;
  });

  return (
    <div className="knowledge-list">
      <h1>知识库</h1>

      {/* 统计信息 */}
      <div className="knowledge-statistics">
        <span>总计: {data?.statistics.totalEntries}</span>
        <span>使用次数: {data?.statistics.totalUsage}</span>
        <span>平均评分: {data?.statistics.avgHelpfulness}</span>
      </div>

      {/* 搜索和过滤 */}
      <div className="knowledge-filters">
        <div className="search-box">
          <input
            type="text"
            placeholder="搜索知识..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button onClick={() => setSearchTerm(searchTerm)}>搜索</button>
        </div>

        {/* 类型过滤 */}
        <div className="type-filters">
          <button
            className={selectedType === 'all' ? 'active' : ''}
            onClick={() => setSelectedType('all')}
          >
            全部
          </button>
          <button
            className={selectedType === 'technical' ? 'active' : ''}
            onClick={() => setSelectedType('technical')}
          >
            技术
          </button>
          <button
            className={selectedType === 'pattern' ? 'active' : ''}
            onClick={() => setSelectedType('pattern')}
          >
            模式
          </button>
          <button
            className={selectedType === 'best_practice' ? 'active' : ''}
            onClick={() => setSelectedType('best_practice')}
          >
            最佳实践
          </button>
        </div>
      </div>

      {/* 标签云 */}
      <div className="tags-section">
        <h3>标签</h3>
        <div className="tags-cloud">
          <span
            className={`tag ${selectedTag === null ? 'active' : ''}`}
            onClick={() => setSelectedTag(null)}
          >
            全部
          </span>
          {data?.tags?.map((tag) => (
            <span
              key={tag}
              className={`tag ${selectedTag === tag ? 'active' : ''}`}
              onClick={() => setSelectedTag(tag)}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* 知识条目列表 */}
      <div className="entries-list">
        {filteredEntries?.map((entry) => (
          <div key={entry.id} className="entry-card">
            <div className="entry-header">
              <h3>{entry.title}</h3>
              <span className="entry-type">{TYPE_LABELS[entry.type] || entry.type}</span>
            </div>

            <p className="entry-summary">{entry.summary}</p>

            <div className="entry-tags">
              {entry.tags.map((tag) => (
                <span key={tag} className="tag">
                  {tag}
                </span>
              ))}
            </div>

            <div className="entry-meta">
              <span className="usage-count">使用: {entry.usageCount}</span>
              <span className="helpfulness-score">评分: {entry.helpfulnessScore}</span>
            </div>

            {entry.relatedDomains.length > 0 && (
              <div className="entry-domains">
                <span className="domains-label">关联:</span>
                {entry.relatedDomains.map((domain) => (
                  <span key={domain} className="domain-tag">
                    {domain}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}