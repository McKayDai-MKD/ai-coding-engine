/**
 * Git 自动化服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('GitService', () => {
  describe('实例创建', () => {
    it('应该创建 Git 服务实例', () => {
      const { createGitService } = require('../../src/services/git.service');
      const git = createGitService();

      expect(git).toBeDefined();
    });
  });
});