/**
 * Domain State Machine
 *
 * 实现 Domain 状态机，管理 Domain 生命周期状态转换
 *
 * 设计文档 (design/architecture/Detailed-Design.md:246-280):
 * - 7 种状态: pending, in_progress, dev_complete, verifying, healing, done, blocked
 * - 状态转换矩阵
 * - 超时处理
 * - passes 状态管理
 */

import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

const logger = createLogger('domain-state-machine');

/**
 * Domain 状态
 */
export type DomainStatus =
  | 'pending'
  | 'in_progress'
  | 'dev_complete'
  | 'verifying'
  | 'healing'
  | 'done'
  | 'blocked';

/**
 * 状态转换触发器
 */
export type TransitionTrigger =
  | 'builder_start'
  | 'dependency_not_met'
  | 'tdd_cycle_complete'
  | 'clarification_needed'
  | 'verify_start'
  | 'verify_passed'
  | 'issues_found'
  | 'fix_completed'
  | 'fix_failed_max_retries'
  | 'blocker_resolved'
  | 'manual_replan'
  | 'regression_detected'
  | 'invalid';

/**
 * 问题定义
 */
export interface Issue {
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  message?: string;
}

/**
 * 状态转换请求
 */
export interface TransitionRequest {
  domainId: string;
  fromStatus: DomainStatus;
  toStatus: DomainStatus;
  trigger: TransitionTrigger;
  reason?: string;
  passes?: boolean;
  issues?: Issue[];
  retryCount?: number;
}

/**
 * 状态转换结果
 */
export interface DomainTransitionResult {
  success: boolean;
  domainId: string;
  newStatus?: DomainStatus;
  passes?: boolean;
  error?: string;
  timestamp: string;
}

/**
 * 超时检查请求
 */
export interface TimeoutCheckRequest {
  domainId: string;
  status: DomainStatus;
  startedAt: Date;
}

/**
 * 超时检查结果
 */
export interface TimeoutCheckResult {
  domainId: string;
  status: DomainStatus;
  timeout: boolean;
  duration: number;
  recommendedAction: 'none' | 'block' | 'retry' | 'notify';
  message?: string;
}

/**
 * Passes 设置请求
 */
export interface SetPassesRequest {
  domainId: string;
  passes: boolean;
  agent: string;
  checks: {
    e2ePassed: boolean;
    healthScore: number;
    noCriticalIssues: boolean;
    coverageMet: boolean;
  };
}

/**
 * Passes 设置结果
 */
export interface SetPassesResult {
  success: boolean;
  domainId: string;
  passes?: boolean;
  error?: string;
}

/**
 * 有效状态转换映射
 * key: 当前状态
 * value: 允许转换到的状态列表
 */
const VALID_TRANSITIONS: Record<DomainStatus, DomainStatus[]> = {
  'pending': ['in_progress', 'blocked'],
  'in_progress': ['dev_complete', 'blocked'],
  'dev_complete': ['verifying'],
  'verifying': ['done', 'healing', 'blocked'],
  'healing': ['verifying', 'blocked'],
  'done': ['healing'], // 仅用于回归修复
  'blocked': ['in_progress', 'pending'],
};

/**
 * 状态超时配置（毫秒）
 */
const TIMEOUT_CONFIG: Record<DomainStatus, { duration: number; action: 'block' | 'retry' }> = {
  'pending': { duration: Infinity, action: 'block' },
  'in_progress': { duration: 4 * 60 * 60 * 1000, action: 'block' }, // 4 小时
  'dev_complete': { duration: 30 * 60 * 1000, action: 'block' }, // 30 分钟
  'verifying': { duration: 1 * 60 * 60 * 1000, action: 'retry' }, // 1 小时
  'healing': { duration: 2 * 60 * 60 * 1000, action: 'block' }, // 2 小时
  'done': { duration: Infinity, action: 'block' },
  'blocked': { duration: Infinity, action: 'block' },
};

/**
 * Domain State Machine 实现
 */
export class DomainStateMachine {
  /**
   * 执行状态转换
   */
  transition(request: TransitionRequest): DomainTransitionResult {
    const { domainId, fromStatus, toStatus, trigger, reason, passes, issues, retryCount } = request;

    logger.info('Processing transition', {
      domainId,
      fromStatus,
      toStatus,
      trigger,
    });

    // 验证转换是否有效
    const validTargets = VALID_TRANSITIONS[fromStatus];
    if (!validTargets.includes(toStatus)) {
      const error = `Invalid transition from '${fromStatus}' to '${toStatus}'`;
      logger.warn(error, { domainId });
      return {
        success: false,
        domainId,
        error,
        timestamp: new Date().toISOString(),
      };
    }

    // 特殊处理：修复失败检查
    if (trigger === 'fix_failed_max_retries' && retryCount !== undefined && retryCount < 3) {
      return {
        success: false,
        domainId,
        error: `Retry count (${retryCount}) has not reached maximum (3)`,
        timestamp: new Date().toISOString(),
      };
    }

    // 记录转换
    logger.info('Transition successful', {
      domainId,
      fromStatus,
      toStatus,
      trigger,
      reason,
    });

    const result: DomainTransitionResult = {
      success: true,
      domainId,
      newStatus: toStatus,
      timestamp: new Date().toISOString(),
    };

    // 处理 passes 状态
    if (toStatus === 'done' && passes === true) {
      result.passes = true;
    }

    // 回归时重置 passes
    if (trigger === 'regression_detected') {
      result.passes = false;
    }

    return result;
  }

  /**
   * 检查状态超时
   */
  checkTimeout(request: TimeoutCheckRequest): TimeoutCheckResult {
    const { domainId, status, startedAt } = request;
    const config = TIMEOUT_CONFIG[status];

    const now = Date.now();
    const startTime = startedAt.getTime();
    const duration = now - startTime;

    const result: TimeoutCheckResult = {
      domainId,
      status,
      timeout: false,
      duration,
      recommendedAction: 'none',
    };

    if (duration > config.duration) {
      result.timeout = true;
      result.recommendedAction = config.action;
      result.message = `Status '${status}' has exceeded timeout of ${config.duration / 1000 / 60} minutes`;

      logger.warn('Timeout detected', {
        domainId,
        status,
        duration: `${Math.round(duration / 1000 / 60)} minutes`,
        recommendedAction: config.action,
      });
    }

    return result;
  }

  /**
   * 设置 passes 状态
   *
   * 只有 Verifier 可以设置 passes=true
   * 需要满足所有条件：
   * - E2E 测试通过
   * - 健康度 >= 60
   * - 无 Critical 问题
   * - 覆盖率达标
   */
  setPasses(request: SetPassesRequest): SetPassesResult {
    const { domainId, passes, agent, checks } = request;

    // 只有 Verifier 可以设置 passes=true
    if (passes && agent !== 'verifier') {
      const error = 'Only Verifier Agent can set passes=true';
      logger.warn(error, { domainId, agent });
      return { success: false, domainId, error };
    }

    // 检查所有条件
    if (passes) {
      const conditions = [
        { met: checks.e2ePassed, name: 'E2E tests passed' },
        { met: checks.healthScore >= 60, name: `Health score >= 60 (current: ${checks.healthScore})` },
        { met: checks.noCriticalIssues, name: 'No critical issues' },
        { met: checks.coverageMet, name: 'Coverage threshold met' },
      ];

      const unmetConditions = conditions.filter(c => !c.met);

      if (unmetConditions.length > 0) {
        const error = `Conditions not met: ${unmetConditions.map(c => c.name).join(', ')}`;
        logger.warn(error, { domainId });
        return { success: false, domainId, error };
      }
    }

    logger.info('Passes status updated', {
      domainId,
      passes,
      agent,
    });

    return { success: true, domainId, passes };
  }

  /**
   * 获取状态的所有有效转换
   */
  getValidTransitions(status: DomainStatus): DomainStatus[] {
    return [...VALID_TRANSITIONS[status]];
  }

  /**
   * 获取状态的超时配置
   */
  getTimeoutConfig(status: DomainStatus): { duration: number; action: 'block' | 'retry' } {
    return { ...TIMEOUT_CONFIG[status] };
  }
}

/**
 * 创建 DomainStateMachine 实例
 */
export function createDomainStateMachine(): DomainStateMachine {
  return new DomainStateMachine();
}