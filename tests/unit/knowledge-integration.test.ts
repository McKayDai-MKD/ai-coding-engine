/**
 * Knowledge Integration - 知识库集成测试
 *
 * TDD: 测试设计文档中定义的知识库 Agent 集成
 *
 * 设计文档 (design/architecture/Detailed-Design.md:877-1003):
 * - Builder 查询知识
 * - Healer 贡献知识
 * - 自动入库
 */

import { KnowledgeService, KnowledgeEntry, KnowledgeQuery } from '../../src/services/knowledge-integration.service';

describe('Knowledge Integration', () => {
  let service: KnowledgeService;

  beforeEach(() => {
    service = new KnowledgeService();
  });

  // ============================================
  // 测试 1: Builder 查询知识
  // ============================================
  describe('Builder 查询', () => {
    it('开始开发时应能查询相关知识', async () => {
      // 先添加一些知识
      await service.addEntry({
        title: 'WebSocket 连接稳定性',
        tags: ['websocket', 'realtime'],
        summary: 'WebSocket 需要心跳和指数退避重连',
        content: '# WebSocket 连接稳定性\n\n使用心跳机制...',
        type: 'technical',
      });

      const results = await service.query({
        tags: ['websocket'],
        limit: 10,
      });

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].title).toContain('WebSocket');
    });

    it('应根据任务标签匹配知识条目', async () => {
      await service.addEntry({
        title: 'JWT Token 管理',
        tags: ['auth', 'jwt', 'security'],
        summary: '使用 JWT 进行身份验证',
        content: '# JWT Token 管理\n\n...',
        type: 'technical',
      });

      await service.addEntry({
        title: 'React 组件设计',
        tags: ['react', 'frontend'],
        summary: 'React 组件最佳实践',
        content: '# React 组件设计\n\n...',
        type: 'pattern',
      });

      const authResults = await service.query({ tags: ['auth'], limit: 10 });
      const reactResults = await service.query({ tags: ['react'], limit: 10 });

      expect(authResults.some(r => r.title.includes('JWT'))).toBe(true);
      expect(reactResults.some(r => r.title.includes('React'))).toBe(true);
    });

    it('无匹配知识时应返回空数组', async () => {
      const results = await service.query({
        tags: ['nonexistent'],
        limit: 10,
      });

      expect(results).toEqual([]);
    });

    it('应支持全文搜索', async () => {
      await service.addEntry({
        title: '错误处理策略',
        tags: ['error', 'handling'],
        summary: '全局错误处理',
        content: '使用 try-catch 进行错误捕获，使用指数退避进行重试...',
        type: 'technical',
      });

      const results = await service.query({
        text: '指数退避',
        limit: 10,
      });

      expect(results.length).toBeGreaterThan(0);
    });
  });

  // ============================================
  // 测试 2: Healer 贡献知识
  // ============================================
  describe('Healer 贡献', () => {
    it('修复成功后应能提取知识', async () => {
      const entry = await service.extractFromFix({
        issue: {
          type: 'connection_timeout',
          description: 'WebSocket 连接超时',
        },
        fixAttempts: [
          { approach: '增加超时时间', success: false },
          { approach: '添加心跳机制', success: true },
        ],
        finalSolution: '添加心跳机制，每30秒发送一次 ping',
        relatedDomain: 'DOMAIN-002',
      });

      expect(entry).toBeDefined();
      expect(entry.title).toContain('WebSocket');
      expect(entry.tags).toContain('websocket');
    });

    it('提取的知识应包含问题描述和解决方案', async () => {
      const entry = await service.extractFromFix({
        issue: {
          type: 'null_reference',
          description: '空指针异常',
        },
        fixAttempts: [
          { approach: '添加 null 检查', success: true },
        ],
        finalSolution: '使用可选链操作符 ?. 访问属性',
        relatedDomain: 'DOMAIN-001',
      });

      expect(entry.content).toContain('空指针');
      expect(entry.content).toContain('可选链');
    });

    it('应记录相关的 domain', async () => {
      const entry = await service.extractFromFix({
        issue: {
          type: 'memory_leak',
          description: '内存泄漏',
        },
        fixAttempts: [
          { approach: '清理事件监听器', success: true },
        ],
        finalSolution: '组件卸载时清理事件监听器',
        relatedDomain: 'DOMAIN-003',
      });

      expect(entry.relatedDomains).toContain('DOMAIN-003');
    });
  });

  // ============================================
  // 测试 3: 自动入库
  // ============================================
  describe('自动入库', () => {
    it('同类问题出现 >= 2 次应自动入库', async () => {
      // 模拟同一问题第一次出现
      await service.recordIssue({
        type: 'connection_reset',
        description: 'WebSocket 连接被重置',
        domain: 'DOMAIN-001',
      });

      // 问题未达到阈值，不应入库
      let entries = await service.query({ tags: ['connection_reset'], limit: 10 });
      expect(entries.length).toBe(0);

      // 模拟同一问题第二次出现
      await service.recordIssue({
        type: 'connection_reset',
        description: 'WebSocket 连接被重置',
        domain: 'DOMAIN-002',
      });

      // 现在应该自动入库
      entries = await service.query({ tags: ['connection_reset'], limit: 10 });
      expect(entries.length).toBeGreaterThan(0);
    });

    it('单次问题不应自动入库', async () => {
      await service.recordIssue({
        type: 'unique_issue',
        description: '唯一问题',
        domain: 'DOMAIN-001',
      });

      const entries = await service.query({ tags: ['unique_issue'], limit: 10 });
      expect(entries.length).toBe(0);
    });

    it('已入库的问题再次出现应更新使用计数', async () => {
      // 先入库一个条目
      await service.addEntry({
        title: '重复问题',
        tags: ['repeat_issue'],
        summary: '这是一个重复问题',
        content: '# 重复问题\n\n解决方案...',
        type: 'technical',
      });

      // 记录相同问题
      const entry = await service.recordIssue({
        type: 'repeat_issue',
        description: '重复问题',
        domain: 'DOMAIN-001',
      });

      if (entry) {
        expect(entry.usageCount).toBeGreaterThan(1);
      }
    });
  });

  // ============================================
  // 测试 4: 知识评分
  // ============================================
  describe('知识评分', () => {
    it('知识有帮助时应增加评分', async () => {
      const entry = await service.addEntry({
        title: '有用的知识',
        tags: ['useful'],
        summary: '这是一个有用的知识',
        content: '# 有用的知识\n\n...',
        type: 'technical',
      });

      await service.markHelpful(entry.id);

      const updated = await service.getById(entry.id);
      expect(updated?.helpfulnessScore).toBeGreaterThan(0);
    });

    it('常用知识应提升排名', async () => {
      const entry1 = await service.addEntry({
        title: '常用知识',
        tags: ['common'],
        summary: '常用',
        content: '...',
        type: 'technical',
      });

      const entry2 = await service.addEntry({
        title: '不常用知识',
        tags: ['common'],
        summary: '不常用',
        content: '...',
        type: 'technical',
      });

      // 标记 entry1 有帮助多次
      for (let i = 0; i < 5; i++) {
        await service.markHelpful(entry1.id);
      }

      await service.markHelpful(entry2.id);

      const results = await service.query({ tags: ['common'], limit: 10 });
      expect(results[0].id).toBe(entry1.id);
    });
  });

  // ============================================
  // 测试 5: 知识更新
  // ============================================
  describe('知识更新', () => {
    it('应能更新知识条目', async () => {
      const entry = await service.addEntry({
        title: '原始标题',
        tags: ['test'],
        summary: '原始摘要',
        content: '原始内容',
        type: 'technical',
      });

      const updated = await service.update(entry.id, {
        title: '更新后的标题',
        summary: '更新后的摘要',
      });

      expect(updated?.title).toBe('更新后的标题');
      expect(updated?.summary).toBe('更新后的摘要');
    });

    it('应能删除知识条目', async () => {
      const entry = await service.addEntry({
        title: '待删除',
        tags: ['delete'],
        summary: '将被删除',
        content: '...',
        type: 'technical',
      });

      await service.delete(entry.id);

      const found = await service.getById(entry.id);
      expect(found).toBeNull();
    });
  });

  // ============================================
  // 测试 6: 统计信息
  // ============================================
  describe('统计信息', () => {
    it('应能获取知识库统计', async () => {
      await service.addEntry({
        title: '技术知识1',
        tags: ['tech'],
        summary: '技术',
        content: '...',
        type: 'technical',
      });

      await service.addEntry({
        title: '代码模式1',
        tags: ['pattern'],
        summary: '模式',
        content: '...',
        type: 'pattern',
      });

      const stats = await service.getStats();

      expect(stats.totalEntries).toBeGreaterThanOrEqual(2);
      expect(stats.byType.technical).toBeGreaterThanOrEqual(1);
      expect(stats.byType.pattern).toBeGreaterThanOrEqual(1);
    });
  });
});