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
});