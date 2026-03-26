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

  async status(): Promise<{
    isRepo: boolean;
    branch: string;
    modified: string[];
    created: string[];
    deleted: string[];
  }> {
    const isRepo = await this.git.checkIsRepo();

    if (!isRepo) {
      return {
        isRepo: false,
        branch: '',
        modified: [],
        created: [],
        deleted: [],
      };
    }

    const status = await this.git.status();

    return {
      isRepo: true,
      branch: status.current || '',
      modified: status.modified,
      created: status.created,
      deleted: status.deleted,
    };
  }

  async add(files: string | string[]): Promise<{ success: boolean }> {
    await this.git.add(files);
    return { success: true };
  }

  async commit(message: string): Promise<{ success: boolean; commitHash: string }> {
    const result = await this.git.commit(message);
    return {
      success: true,
      commitHash: result.commit,
    };
  }

  async createBranch(branchName: string): Promise<{ success: boolean }> {
    await this.git.checkoutLocalBranch(branchName);
    return { success: true };
  }

  async checkout(branchName: string): Promise<{ success: boolean }> {
    await this.git.checkout(branchName);
    return { success: true };
  }

  async getBranches(): Promise<{ success: boolean; branches: string[] }> {
    const result = await this.git.branchLocal();
    return {
      success: true,
      branches: result.all,
    };
  }

  async push(): Promise<{ success: boolean }> {
    await this.git.push();
    return { success: true };
  }

  async pull(): Promise<{ success: boolean }> {
    await this.git.pull();
    return { success: true };
  }
}

/**
 * 创建 Git 服务实例
 */
export function createGitService(options: { repoPath?: string } = {}): GitService {
  return new GitService(options);
}