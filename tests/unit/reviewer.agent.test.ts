/**
 * Reviewer Agent 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('ReviewerAgent', () => {
  describe('实例创建', () => {
    it('应该创建 ReviewerAgent 实例', () => {
      const { createReviewerAgent } = require('../../src/agents/reviewer.agent');
      const reviewer = createReviewerAgent();

      expect(reviewer).toBeDefined();
    });
  });
});