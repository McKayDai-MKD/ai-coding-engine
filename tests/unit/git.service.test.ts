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

  describe('状态检查', () => {
    it('应该获取 Git 仓库状态', async () => {
      const { createGitService } = require('../../src/services/git.service');
      const git = createGitService({ repoPath: process.cwd() });

      const status = await git.status();

      expect(status).toBeDefined();
      expect(status.isRepo).toBe(true);
    });

    it('应该返回分支和文件状态', async () => {
      const { createGitService } = require('../../src/services/git.service');
      const git = createGitService({ repoPath: process.cwd() });

      const status = await git.status();

      expect(status.branch).toBeDefined();
      expect(status.modified).toBeDefined();
      expect(status.created).toBeDefined();
      expect(status.deleted).toBeDefined();
    });
  });

  describe('暂存操作', () => {
    it('应该添加文件到暂存区', async () => {
      const { createGitService } = require('../../src/services/git.service');
      const git = createGitService({ repoPath: process.cwd() });

      const result = await git.add('.');

      expect(result.success).toBe(true);
    });

    it('应该提交更改', async () => {
      const { createGitService } = require('../../src/services/git.service');
      const git = createGitService({ repoPath: process.cwd() });

      const result = await git.commit('test: add test file');

      expect(result.success).toBe(true);
      expect(result.commitHash).toBeDefined();
    });
  });

  describe('分支管理', () => {
    it('应该创建新分支', async () => {
      const { createGitService } = require('../../src/services/git.service');
      const git = createGitService({ repoPath: process.cwd() });

      const result = await git.createBranch('test-branch-' + Date.now());

      expect(result.success).toBe(true);
    });

    it('应该切换到指定分支', async () => {
      const { createGitService } = require('../../src/services/git.service');
      const git = createGitService({ repoPath: process.cwd() });

      const result = await git.checkout('main');

      expect(result.success).toBe(true);
    });

    it('应该获取所有分支列表', async () => {
      const { createGitService } = require('../../src/services/git.service');
      const git = createGitService({ repoPath: process.cwd() });

      const result = await git.getBranches();

      expect(result.success).toBe(true);
      expect(result.branches).toBeDefined();
      expect(Array.isArray(result.branches)).toBe(true);
    });
  });

  describe('远程操作', () => {
    it('应该推送到远程仓库', async () => {
      const { createGitService } = require('../../src/services/git.service');
      const git = createGitService({ repoPath: process.cwd() });

      // 先切换到 main 确保在正确分支
      await git.checkout('main');

      const result = await git.push();

      expect(result.success).toBe(true);
    });

    it('应该从远程仓库拉取', async () => {
      const { createGitService } = require('../../src/services/git.service');
      const git = createGitService({ repoPath: process.cwd() });

      const result = await git.pull();

      expect(result.success).toBe(true);
    });
  });
});