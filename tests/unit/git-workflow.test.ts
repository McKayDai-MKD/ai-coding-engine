/**
 * Git Workflow Service - Git 工作流测试
 *
 * TDD: 测试设计文档中定义的 Git 工作流
 *
 * 设计文档 (design/architecture/Detailed-Design.md:1169-1466):
 * - 分支策略
 * - 提交策略
 * - 合并策略
 * - 冲突处理
 */

import { GitWorkflowService, GitBranch, GitCommit, MergeResult } from '../../src/services/git-workflow.service';

describe('Git Workflow', () => {
  let service: GitWorkflowService;

  beforeEach(() => {
    service = new GitWorkflowService();
  });

  // ============================================
  // 测试 1: 分支创建
  // ============================================
  describe('分支创建', () => {
    it('域开发开始时应创建 feature 分支', async () => {
      const branch = await service.createBranch({
        type: 'feature',
        domainId: 'DOMAIN-001',
        domainName: 'user-auth',
      });

      expect(branch.name).toBe('feature/DOMAIN-001-user-auth');
      expect(branch.type).toBe('feature');
    });

    it('分支名应为 feature/DOMAIN-{id}-{name}', async () => {
      const branch = await service.createBranch({
        type: 'feature',
        domainId: 'DOMAIN-002',
        domainName: 'realtime-chat',
      });

      expect(branch.name).toMatch(/^feature\/DOMAIN-\d+-[\w-]+$/);
    });

    it('问题修复应创建 fix 分支', async () => {
      const branch = await service.createBranch({
        type: 'fix',
        issueId: 'ISSUE-001',
        issueType: 'security',
      });

      expect(branch.name).toBe('fix/ISSUE-001-security');
      expect(branch.type).toBe('fix');
    });

    it('回滚前应创建 backup 分支', async () => {
      const branch = await service.createBranch({
        type: 'backup',
        reason: 'before-rollback',
      });

      expect(branch.name).toMatch(/^backup\/before-rollback-/);
      expect(branch.type).toBe('backup');
    });

    it('发布应创建 release 分支', async () => {
      const branch = await service.createBranch({
        type: 'release',
        version: 'v1.0.0',
      });

      expect(branch.name).toBe('release/v1.0.0');
    });
  });

  // ============================================
  // 测试 2: 提交策略
  // ============================================
  describe('提交策略', () => {
    it('RED 完成后应提交测试文件', async () => {
      const commit = await service.commit({
        phase: 'red',
        domainId: 'DOMAIN-001',
        files: ['tests/auth.test.ts'],
        message: 'Add tests for user authentication',
      });

      expect(commit.message).toContain('test(DOMAIN-001)');
      expect(commit.files).toContain('tests/auth.test.ts');
    });

    it('GREEN 完成后应提交实现代码', async () => {
      const commit = await service.commit({
        phase: 'green',
        domainId: 'DOMAIN-001',
        files: ['src/auth/login.ts', 'src/auth/register.ts'],
        message: 'Implement user authentication',
      });

      expect(commit.message).toContain('feat(DOMAIN-001)');
    });

    it('REFACTOR 完成后应提交重构代码', async () => {
      const commit = await service.commit({
        phase: 'refactor',
        domainId: 'DOMAIN-001',
        files: ['src/auth/login.ts'],
        message: 'Refactor login logic',
      });

      expect(commit.message).toContain('refactor(DOMAIN-001)');
    });

    it('提交消息应包含 Domain ID', async () => {
      const commit = await service.commit({
        phase: 'green',
        domainId: 'DOMAIN-002',
        files: ['src/chat.ts'],
        message: 'Add chat functionality',
      });

      expect(commit.message).toContain('DOMAIN-002');
    });

    it('提交消息应包含文件列表', async () => {
      const commit = await service.commit({
        phase: 'green',
        domainId: 'DOMAIN-001',
        files: ['src/auth/login.ts', 'src/auth/register.ts'],
        message: 'Add auth',
      });

      expect(commit.body).toContain('Files:');
      expect(commit.body).toContain('src/auth/login.ts');
    });

    it('提交消息应包含覆盖率', async () => {
      const commit = await service.commit({
        phase: 'green',
        domainId: 'DOMAIN-001',
        files: ['src/auth.ts'],
        message: 'Add auth',
        coverage: 85,
      });

      expect(commit.body).toContain('Coverage: 85%');
    });
  });

  // ============================================
  // 测试 3: 合并策略
  // ============================================
  describe('合并策略', () => {
    it('domain.status == "done" 且 passes == true 时可合并', async () => {
      const result = await service.canMerge({
        branchName: 'feature/DOMAIN-001-auth',
        domainStatus: 'done',
        passes: true,
        allTestsPassed: true,
        healthScore: 85,
      });

      expect(result.canMerge).toBe(true);
    });

    it('domain.status != "done" 时不可合并', async () => {
      const result = await service.canMerge({
        branchName: 'feature/DOMAIN-001-auth',
        domainStatus: 'in_progress',
        passes: false,
        allTestsPassed: false,
        healthScore: 50,
      });

      expect(result.canMerge).toBe(false);
      expect(result.reason).toContain('status');
    });

    it('passes == false 时不可合并', async () => {
      const result = await service.canMerge({
        branchName: 'feature/DOMAIN-001-auth',
        domainStatus: 'done',
        passes: false,
        allTestsPassed: true,
        healthScore: 85,
      });

      expect(result.canMerge).toBe(false);
      expect(result.reason).toContain('passes');
    });

    it('健康度 < 60 时不可合并', async () => {
      const result = await service.canMerge({
        branchName: 'feature/DOMAIN-001-auth',
        domainStatus: 'done',
        passes: true,
        allTestsPassed: true,
        healthScore: 55,
      });

      expect(result.canMerge).toBe(false);
      expect(result.reason).toContain('health');
    });

    it('合并应使用 --no-ff 保留分支历史', async () => {
      const result = await service.merge({
        sourceBranch: 'feature/DOMAIN-001-auth',
        targetBranch: 'main',
        noFf: true,
      });

      expect(result.success).toBe(true);
      expect(result.usedNoFf).toBe(true);
    });

    it('合并成功后应清理特性分支', async () => {
      const result = await service.merge({
        sourceBranch: 'feature/DOMAIN-001-auth',
        targetBranch: 'main',
        cleanup: true,
      });

      expect(result.success).toBe(true);
      expect(result.branchDeleted).toBe(true);
    });
  });

  // ============================================
  // 测试 4: 冲突处理
  // ============================================
  describe('冲突处理', () => {
    it('状态文件冲突应自动合并', async () => {
      const result = await service.resolveConflict({
        file: 'queue.json',
        conflictType: 'state_file',
        ours: { currentTask: 'TASK-001', pendingTasks: ['TASK-002'] },
        theirs: { currentTask: 'TASK-001', pendingTasks: ['TASK-003'] },
      });

      expect(result.resolved).toBe(true);
      expect(result.strategy).toBe('auto_merge');
    });

    it('源代码冲突应尝试自动解决', async () => {
      const result = await service.resolveConflict({
        file: 'src/auth/login.ts',
        conflictType: 'source_code',
        conflictRegions: [
          { start: 10, end: 20, ours: 'function a()', theirs: 'function b()' },
        ],
      });

      // 自动解决尝试
      expect(result.attempted).toBe(true);
    });

    it('无法自动解决的冲突应请求人类介入', async () => {
      const result = await service.resolveConflict({
        file: 'src/core/engine.ts',
        conflictType: 'source_code',
        conflictRegions: [
          { start: 50, end: 80, ours: 'complex logic A', theirs: 'complex logic B' },
        ],
        autoResolvable: false,
      });

      expect(result.resolved).toBe(false);
      expect(result.humanActionNeeded).toBeDefined();
    });

    it('测试文件冲突应保留所有测试', async () => {
      const result = await service.resolveConflict({
        file: 'tests/auth.test.ts',
        conflictType: 'test_file',
        ours: 'test("login", () => {})',
        theirs: 'test("logout", () => {})',
      });

      expect(result.resolved).toBe(true);
      expect(result.mergedContent).toContain('login');
      expect(result.mergedContent).toContain('logout');
    });

    it('冲突记录应包含详细信息', async () => {
      const result = await service.resolveConflict({
        file: 'src/auth.ts',
        conflictType: 'source_code',
        autoResolvable: false,
      });

      expect(result.conflictRecord).toBeDefined();
      expect(result.conflictRecord?.file).toBe('src/auth.ts');
      expect(result.conflictRecord?.timestamp).toBeDefined();
    });
  });

  // ============================================
  // 测试 5: 回滚操作
  // ============================================
  describe('回滚操作', () => {
    it('应能回滚到上一个提交', async () => {
      const result = await service.rollback({
        type: 'last_commit',
      });

      expect(result.success).toBe(true);
      expect(result.backupBranch).toBeDefined();
    });

    it('应能回滚到指定提交', async () => {
      const result = await service.rollback({
        type: 'specific_commit',
        commitHash: 'abc123',
      });

      expect(result.success).toBe(true);
      expect(result.targetCommit).toBe('abc123');
    });

    it('回滚前应创建备份分支', async () => {
      const result = await service.rollback({
        type: 'last_commit',
        createBackup: true,
      });

      expect(result.success).toBe(true);
      expect(result.backupBranch).toMatch(/^backup\//);
    });

    it('回滚后应更新状态文件', async () => {
      const result = await service.rollback({
        type: 'last_commit',
        updateStatus: true,
        domainId: 'DOMAIN-001',
      });

      expect(result.success).toBe(true);
      expect(result.statusUpdated).toBe(true);
    });

    it('应能查找最后一个稳定版本', async () => {
      const commit = await service.findLastStableCommit({
        minHealthScore: 80,
        maxCommits: 10,
      });

      expect(commit).toBeDefined();
      expect(commit?.healthScore).toBeGreaterThanOrEqual(80);
    });
  });

  // ============================================
  // 测试 6: Git 操作权限
  // ============================================
  describe('Git 操作权限', () => {
    it('Builder 应有 add/commit/checkout 权限', () => {
      const permissions = service.getAgentPermissions('builder');

      expect(permissions.canAdd).toBe(true);
      expect(permissions.canCommit).toBe(true);
      expect(permissions.canCheckout).toBe(true);
      expect(permissions.canMerge).toBe(false);
      expect(permissions.canReset).toBe(false);
    });

    it('Verifier 应只有只读权限', () => {
      const permissions = service.getAgentPermissions('verifier');

      expect(permissions.canAdd).toBe(false);
      expect(permissions.canCommit).toBe(false);
      expect(permissions.canPush).toBe(false);
    });

    it('Healer 应有 add/commit/reset 权限', () => {
      const permissions = service.getAgentPermissions('healer');

      expect(permissions.canAdd).toBe(true);
      expect(permissions.canCommit).toBe(true);
      expect(permissions.canReset).toBe(true);
      expect(permissions.canMerge).toBe(false);
    });

    it('Orchestrator 应有 merge/branch 权限', () => {
      const permissions = service.getAgentPermissions('orchestrator');

      expect(permissions.canMerge).toBe(true);
      expect(permissions.canBranch).toBe(true);
      expect(permissions.canAdd).toBe(false);
      expect(permissions.canCommit).toBe(false);
    });
  });

  // ============================================
  // 测试 7: 分支状态查询
  // ============================================
  describe('分支状态查询', () => {
    it('应能获取当前分支', async () => {
      const branch = await service.getCurrentBranch();

      expect(branch).toBeDefined();
      expect(branch.name).toBeDefined();
    });

    it('应能列出所有分支', async () => {
      await service.createBranch({ type: 'feature', domainId: 'DOMAIN-001', domainName: 'auth' });
      await service.createBranch({ type: 'fix', issueId: 'ISSUE-001', issueType: 'bug' });

      const branches = await service.listBranches();

      expect(branches.length).toBeGreaterThanOrEqual(2);
    });

    it('应能检查工作区状态', async () => {
      const status = await service.getWorkingDirectoryStatus();

      expect(status.clean).toBeDefined();
      expect(status.modifiedFiles).toBeDefined();
      expect(status.untrackedFiles).toBeDefined();
    });
  });
});