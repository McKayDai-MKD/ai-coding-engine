/**
 * 知识库服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('KnowledgeService', () => {
  describe('实例创建', () => {
    it('应该创建知识库服务实例', () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const knowledge = createKnowledgeService();

      expect(knowledge).toBeDefined();
    });
  });

  describe('知识存储', () => {
    it('应该存储知识条目', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const knowledge = createKnowledgeService();

      const result = await knowledge.store({
        title: '如何处理空值检查',
        type: 'pattern',
        content: '使用可选链操作符 ?. 避免空引用错误',
        tags: ['typescript', 'null-safety'],
      });

      expect(result.success).toBe(true);
      expect(result.id).toBeDefined();
    });

    it('应该存储后能检索到知识', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const knowledge = createKnowledgeService();

      await knowledge.store({
        title: '测试知识',
        type: 'pattern',
        content: '这是测试内容',
        tags: ['test'],
      });

      const result = await knowledge.search('测试');

      expect(result.success).toBe(true);
      expect(result.entries.length).toBeGreaterThan(0);
    });

    it('应该能按标签检索知识', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const knowledge = createKnowledgeService();

      await knowledge.store({
        title: 'TypeScript模式',
        type: 'pattern',
        content: '使用泛型提高代码复用',
        tags: ['typescript', 'generics'],
      });

      const result = await knowledge.search({ tags: ['typescript'] });

      expect(result.success).toBe(true);
      expect(result.entries.length).toBeGreaterThan(0);
    });
  });

  describe('知识获取', () => {
    it('应该能通过ID获取单个知识', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const knowledge = createKnowledgeService();

      const stored = await knowledge.store({
        title: '测试知识',
        type: 'tip',
        content: '内容',
        tags: [],
      });

      const result = await knowledge.get(stored.id);

      expect(result.success).toBe(true);
      expect(result.entry.title).toBe('测试知识');
    });

    it('应该能更新知识内容', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const knowledge = createKnowledgeService();

      const stored = await knowledge.store({
        title: '原始标题',
        type: 'tip',
        content: '原始内容',
        tags: [],
      });

      const result = await knowledge.update(stored.id, {
        title: '更新后的标题',
      });

      expect(result.success).toBe(true);

      const updated = await knowledge.get(stored.id);
      expect(updated.entry.title).toBe('更新后的标题');
    });

    it('应该能删除知识', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const knowledge = createKnowledgeService();

      const stored = await knowledge.store({
        title: '待删除',
        type: 'tip',
        content: '内容',
        tags: [],
      });

      const result = await knowledge.delete(stored.id);

      expect(result.success).toBe(true);

      const deleted = await knowledge.get(stored.id);
      expect(deleted.success).toBe(false);
    });
  });

  describe('知识学习', () => {
    it('应该能从执行结果中学习', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const knowledge = createKnowledgeService();

      const result = await knowledge.learn({
        type: 'pattern',
        context: '处理空值检查',
        solution: '使用可选链操作符 ?.',
        success: true,
        tags: ['typescript', 'null-safety'],
      });

      expect(result.success).toBe(true);
      expect(result.id).toBeDefined();
    });
  });

  describe('统计信息', () => {
    it('应该返回知识库统计', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const knowledge = createKnowledgeService();

      await knowledge.store({
        title: '知识1',
        type: 'pattern',
        content: '内容1',
        tags: ['typescript'],
      });

      await knowledge.store({
        title: '知识2',
        type: 'tip',
        content: '内容2',
        tags: ['react'],
      });

      const stats = knowledge.getStats();

      expect(stats.total).toBe(2);
      expect(stats.byType.pattern).toBe(1);
      expect(stats.byType.tip).toBe(1);
    });
  });
});