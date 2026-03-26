/**
 * Git 自动化服务
 *
 * 支持自动提交、分支管理、状态检查
 */

import simpleGit, { SimpleGit } from 'simple-git';

/**
 * Git 服务
 */
class GitService {
  private git: SimpleGit;
  private repoPath: string;

  constructor(options: { repoPath?: string } = {}) {
    this.repoPath = options.repoPath || process.cwd();
    this.git = simpleGit(this.repoPath);
  }

  async status(): Promise<{ isRepo: boolean }> {
    const isRepo = await this.git.checkIsRepo();
    return { isRepo };
  }
}

/**
 * 创建 Git 服务实例
 */
export function createGitService(options: { repoPath?: string } = {}): GitService {
  return new GitService(options);
}