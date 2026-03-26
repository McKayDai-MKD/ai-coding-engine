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

  describe('代码审查', () => {
    it('应该审查代码', async () => {
      const { createReviewerAgent } = require('../../src/agents/reviewer.agent');
      const reviewer = createReviewerAgent();

      const result = await reviewer.review({
        code: 'function add(a, b) { return a + b; }',
        language: 'javascript',
      });

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
      expect(result.issues).toBeDefined();
      expect(result.suggestions).toBeDefined();
    });

    it('应该检测代码问题', async () => {
      const { createReviewerAgent } = require('../../src/agents/reviewer.agent');
      const reviewer = createReviewerAgent();

      // 包含潜在问题的代码
      const code = `
        var x = 1;
        eval("console.log(x)");
      `;

      const result = await reviewer.review({
        code,
        language: 'javascript',
      });

      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues.some(i => i.severity === 'error')).toBe(true);
    });
  });

  describe('安全检查', () => {
    it('应该检测安全问题', async () => {
      const { createReviewerAgent } = require('../../src/agents/reviewer.agent');
      const reviewer = createReviewerAgent();

      const code = `
        const password = "hardcoded-password";
        document.innerHTML = userInput;
      `;

      const result = await reviewer.review({
        code,
        language: 'javascript',
      });

      expect(result.issues.some(i => i.message.includes('密码'))).toBe(true);
    });
  });

  describe('代码质量检查', () => {
    it('应该检测代码质量问题', async () => {
      const { createReviewerAgent } = require('../../src/agents/reviewer.agent');
      const reviewer = createReviewerAgent();

      const code = `
        function test() {
          // TODO: fix this
          // FIXME: bug here
          return null;
        }
      `;

      const result = await reviewer.review({
        code,
        language: 'javascript',
      });

      expect(result.issues.some(i => i.message.includes('TODO') || i.message.includes('FIXME'))).toBe(true);
    });
  });

  describe('审查报告', () => {
    it('应该生成审查报告', async () => {
      const { createReviewerAgent } = require('../../src/agents/reviewer.agent');
      const reviewer = createReviewerAgent();

      const code = 'var x = 1;';

      const result = await reviewer.review({
        code,
        language: 'javascript',
      });

      const report = await reviewer.generateReport(result);

      expect(report).toBeDefined();
      expect(report.summary).toBeDefined();
      expect(report.score).toBeGreaterThanOrEqual(0);
      expect(report.score).toBeLessThanOrEqual(100);
    });
  });
});