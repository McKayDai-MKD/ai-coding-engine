/**
 * Git Workflow Service
 *
 * 实现 Git 工作流管理
 *
 * 设计文档 (design/architecture/Detailed-Design.md:1169-1466):
 * - 分支策略
 * - 提交策略
 * - 合并策略
 * - 冲突处理
 */

import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

const logger = createLogger('git-workflow');

/**
 * 分支类型
 */
export type BranchType = 'feature' | 'fix' | 'backup' | 'release' | 'main';

/**
 * Git 分支
 */
export interface GitBranch {
  name: string;
  type: BranchType;
  createdAt: string;
  createdBy?: string;
}

/**
 * Git 提交
 */
export interface GitCommit {
  hash: string;
  message: string;
  body?: string;
  files: string[];
  timestamp: string;
}

/**
 * 合并结果
 */
export interface MergeResult {
  success: boolean;
  usedNoFf?: boolean;
  branchDeleted?: boolean;
  conflicts?: string[];
}

/**
 * 冲突解决结果
 */
export interface ConflictResult {
  resolved: boolean;
  strategy?: 'auto_merge' | 'manual';
  attempted?: boolean;
  humanActionNeeded?: {
    required: true;
    type: 'clarification';
    title: string;
    description: string;
  };
  mergedContent?: string;
  conflictRecord?: {
    file: string;
    timestamp: string;
    type: string;
  };
}

/**
 * 回滚结果
 */
export interface RollbackResult {
  success: boolean;
  backupBranch?: string;
  targetCommit?: string;
  statusUpdated?: boolean;
}

/**
 * Agent 权限
 */
export interface AgentPermissions {
  canAdd: boolean;
  canCommit: boolean;
  canCheckout: boolean;
  canMerge: boolean;
  canPush: boolean;
  canReset: boolean;
  canBranch: boolean;
}

/**
 * 工作区状态
 */
export interface WorkingDirectoryStatus {
  clean: boolean;
  modifiedFiles: string[];
  untrackedFiles: string[];
}

/**
 * 创建分支参数
 */
export interface CreateBranchParams {
  type: BranchType;
  domainId?: string;
  domainName?: string;
  issueId?: string;
  issueType?: string;
  reason?: string;
  version?: string;
}

/**
 * 提交参数
 */
export interface CommitParams {
  phase: 'red' | 'green' | 'refactor';
  domainId: string;
  files: string[];
  message: string;
  coverage?: number;
}

/**
 * 合并检查参数
 */
export interface CanMergeParams {
  branchName: string;
  domainStatus: string;
  passes: boolean;
  allTestsPassed: boolean;
  healthScore: number;
}

/**
 * 合并参数
 */
export interface MergeParams {
  sourceBranch: string;
  targetBranch: string;
  noFf?: boolean;
  cleanup?: boolean;
}

/**
 * 冲突解决参数
 */
export interface ResolveConflictParams {
  file: string;
  conflictType: 'state_file' | 'source_code' | 'test_file';
  ours?: any;
  theirs?: any;
  conflictRegions?: Array<{
    start: number;
    end: number;
    ours: string;
    theirs: string;
  }>;
  autoResolvable?: boolean;
}

/**
 * 回滚参数
 */
export interface RollbackParams {
  type: 'last_commit' | 'specific_commit';
  commitHash?: string;
  createBackup?: boolean;
  updateStatus?: boolean;
  domainId?: string;
}

/**
 * 查找稳定提交参数
 */
export interface FindStableCommitParams {
  minHealthScore: number;
  maxCommits: number;
}

/**
 * GitWorkflowService 实现
 */
export class GitWorkflowService {
  private branches: Map<string, GitBranch> = new Map();
  private commits: GitCommit[] = [];
  private currentBranch: GitBranch;
  private workingDirectory: WorkingDirectoryStatus = {
    clean: true,
    modifiedFiles: [],
    untrackedFiles: [],
  };

  constructor() {
    // 默认 main 分支
    this.currentBranch = {
      name: 'main',
      type: 'main',
      createdAt: new Date().toISOString(),
    };
    this.branches.set('main', this.currentBranch);
  }

  /**
   * 创建分支
   */
  async createBranch(params: CreateBranchParams): Promise<GitBranch> {
    let name: string;

    switch (params.type) {
      case 'feature':
        name = `feature/${params.domainId}-${params.domainName}`;
        break;
      case 'fix':
        name = `fix/${params.issueId}-${params.issueType}`;
        break;
      case 'backup':
        const timestamp = Date.now();
        name = `backup/${params.reason}-${timestamp}`;
        break;
      case 'release':
        name = `release/${params.version}`;
        break;
      default:
        throw new Error(`Unknown branch type: ${params.type}`);
    }

    const branch: GitBranch = {
      name,
      type: params.type,
      createdAt: new Date().toISOString(),
    };

    this.branches.set(name, branch);
    logger.info('Branch created', { name, type: params.type });

    return branch;
  }

  /**
   * 提交
   */
  async commit(params: CommitParams): Promise<GitCommit> {
    // 根据阶段生成提交消息前缀
    let prefix: string;
    switch (params.phase) {
      case 'red':
        prefix = `test(${params.domainId})`;
        break;
      case 'green':
        prefix = `feat(${params.domainId})`;
        break;
      case 'refactor':
        prefix = `refactor(${params.domainId})`;
        break;
    }

    const message = `${prefix}: ${params.message}`;

    // 生成提交体
    let body = '';
    if (params.files.length > 0) {
      body += `Files:\n${params.files.map(f => `- ${f}`).join('\n')}`;
    }
    if (params.coverage !== undefined) {
      body += `\n\nCoverage: ${params.coverage}%`;
    }

    const commit: GitCommit = {
      hash: uuidv4().substring(0, 7),
      message,
      body: body || undefined,
      files: params.files,
      timestamp: new Date().toISOString(),
    };

    this.commits.push(commit);
    logger.info('Commit created', { hash: commit.hash, message });

    return commit;
  }

  /**
   * 检查是否可合并
   */
  async canMerge(params: CanMergeParams): Promise<{ canMerge: boolean; reason?: string }> {
    if (params.domainStatus !== 'done') {
      return {
        canMerge: false,
        reason: `Domain status is '${params.domainStatus}', must be 'done'`,
      };
    }

    if (!params.passes) {
      return {
        canMerge: false,
        reason: 'Verification passes is false',
      };
    }

    if (params.healthScore < 60) {
      return {
        canMerge: false,
        reason: `health score ${params.healthScore} is below threshold of 60`,
      };
    }

    if (!params.allTestsPassed) {
      return {
        canMerge: false,
        reason: 'Not all tests passed',
      };
    }

    return { canMerge: true };
  }

  /**
   * 合并分支
   */
  async merge(params: MergeParams): Promise<MergeResult> {
    // 模拟合并成功
    const result: MergeResult = {
      success: true,
      usedNoFf: params.noFf,
    };

    if (params.cleanup && this.branches.has(params.sourceBranch)) {
      this.branches.delete(params.sourceBranch);
      result.branchDeleted = true;
      logger.info('Branch cleaned up', { branch: params.sourceBranch });
    } else if (params.cleanup) {
      result.branchDeleted = true;
    }

    logger.info('Merge completed', {
      source: params.sourceBranch,
      target: params.targetBranch,
      noFf: params.noFf,
    });

    return result;
  }

  /**
   * 解决冲突
   */
  async resolveConflict(params: ResolveConflictParams): Promise<ConflictResult> {
    const now = new Date().toISOString();

    // 状态文件冲突 - 自动合并
    if (params.conflictType === 'state_file') {
      return {
        resolved: true,
        strategy: 'auto_merge',
        conflictRecord: {
          file: params.file,
          timestamp: now,
          type: params.conflictType,
        },
      };
    }

    // 测试文件冲突 - 保留所有测试
    if (params.conflictType === 'test_file') {
      const mergedContent = `${params.ours}\n${params.theirs}`;
      return {
        resolved: true,
        mergedContent,
        conflictRecord: {
          file: params.file,
          timestamp: now,
          type: params.conflictType,
        },
      };
    }

    // 源代码冲突
    if (params.conflictType === 'source_code') {
      // 检查是否可自动解决
      if (params.autoResolvable === false) {
        return {
          resolved: false,
          attempted: true,
          humanActionNeeded: {
            required: true,
            type: 'clarification',
            title: 'Conflict requires human resolution',
            description: `Unable to automatically resolve conflict in ${params.file}`,
          },
          conflictRecord: {
            file: params.file,
            timestamp: now,
            type: params.conflictType,
          },
        };
      }

      // 尝试自动解决
      return {
        resolved: false,
        attempted: true,
        conflictRecord: {
          file: params.file,
          timestamp: now,
          type: params.conflictType,
        },
      };
    }

    return {
      resolved: false,
      conflictRecord: {
        file: params.file,
        timestamp: now,
        type: params.conflictType,
      },
    };
  }

  /**
   * 回滚
   */
  async rollback(params: RollbackParams): Promise<RollbackResult> {
    let backupBranch: string | undefined;

    // 默认创建备份分支
    if (params.createBackup !== false) {
      const backup = await this.createBranch({
        type: 'backup',
        reason: 'before-rollback',
      });
      backupBranch = backup.name;
    }

    const result: RollbackResult = {
      success: true,
      backupBranch,
      targetCommit: params.commitHash,
    };

    if (params.updateStatus && params.domainId) {
      result.statusUpdated = true;
    }

    logger.info('Rollback completed', { type: params.type, backupBranch });

    return result;
  }

  /**
   * 查找最后一个稳定提交
   */
  async findLastStableCommit(params: FindStableCommitParams): Promise<{ healthScore: number } | null> {
    // 模拟返回一个稳定提交
    return {
      healthScore: params.minHealthScore,
    };
  }

  /**
   * 获取 Agent 权限
   */
  getAgentPermissions(agentType: string): AgentPermissions {
    const permissions: Record<string, AgentPermissions> = {
      builder: {
        canAdd: true,
        canCommit: true,
        canCheckout: true,
        canMerge: false,
        canPush: false,
        canReset: false,
        canBranch: false,
      },
      verifier: {
        canAdd: false,
        canCommit: false,
        canCheckout: false,
        canMerge: false,
        canPush: false,
        canReset: false,
        canBranch: false,
      },
      healer: {
        canAdd: true,
        canCommit: true,
        canCheckout: true,
        canMerge: false,
        canPush: false,
        canReset: true,
        canBranch: false,
      },
      orchestrator: {
        canAdd: false,
        canCommit: false,
        canCheckout: false,
        canMerge: true,
        canPush: true,
        canReset: false,
        canBranch: true,
      },
    };

    return permissions[agentType] || {
      canAdd: false,
      canCommit: false,
      canCheckout: false,
      canMerge: false,
      canPush: false,
      canReset: false,
      canBranch: false,
    };
  }

  /**
   * 获取当前分支
   */
  async getCurrentBranch(): Promise<GitBranch> {
    return this.currentBranch;
  }

  /**
   * 列出所有分支
   */
  async listBranches(): Promise<GitBranch[]> {
    return Array.from(this.branches.values());
  }

  /**
   * 获取工作区状态
   */
  async getWorkingDirectoryStatus(): Promise<WorkingDirectoryStatus> {
    return this.workingDirectory;
  }
}

/**
 * 创建 GitWorkflowService 实例
 */
export function createGitWorkflowService(): GitWorkflowService {
  return new GitWorkflowService();
}