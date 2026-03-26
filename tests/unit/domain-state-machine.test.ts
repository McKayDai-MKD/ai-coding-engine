/**
 * Domain State Machine - 状态机测试
 *
 * TDD: 测试设计文档中定义的 Domain 状态转换
 *
 * 设计文档 (design/architecture/Detailed-Design.md:246-280):
 * - 7 种状态: pending, in_progress, dev_complete, verifying, healing, done, blocked
 * - 状态转换矩阵
 * - 超时处理
 * - passes 状态管理
 */

import { DomainStateMachine, DomainStatus, DomainTransitionResult } from '../../src/core/domain-state-machine';

describe('DomainStateMachine', () => {
  let stateMachine: DomainStateMachine;

  beforeEach(() => {
    stateMachine = new DomainStateMachine();
  });

  // ============================================
  // 测试 1: 状态转换
  // ============================================
  describe('状态转换', () => {
    it('pending → in_progress (Builder 开始)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'pending',
        toStatus: 'in_progress',
        trigger: 'builder_start',
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('in_progress');
    });

    it('pending → blocked (依赖未就绪)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'pending',
        toStatus: 'blocked',
        trigger: 'dependency_not_met',
        reason: '依赖 DOMAIN-000 未完成',
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('blocked');
    });

    it('in_progress → dev_complete (TDD 循环完成)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'in_progress',
        toStatus: 'dev_complete',
        trigger: 'tdd_cycle_complete',
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('dev_complete');
    });

    it('in_progress → blocked (需求不清)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'in_progress',
        toStatus: 'blocked',
        trigger: 'clarification_needed',
        reason: '需求描述包含模糊词汇',
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('blocked');
    });

    it('dev_complete → verifying (开始验证)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'dev_complete',
        toStatus: 'verifying',
        trigger: 'verify_start',
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('verifying');
    });

    it('verifying → done (检查通过)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'verifying',
        toStatus: 'done',
        trigger: 'verify_passed',
        passes: true,
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('done');
      expect(result.passes).toBe(true);
    });

    it('verifying → healing (发现问题)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'verifying',
        toStatus: 'healing',
        trigger: 'issues_found',
        issues: [{ type: 'test_failure', severity: 'critical' }],
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('healing');
    });

    it('healing → verifying (修复完成)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'healing',
        toStatus: 'verifying',
        trigger: 'fix_completed',
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('verifying');
    });

    it('healing → blocked (修复失败3次)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'healing',
        toStatus: 'blocked',
        trigger: 'fix_failed_max_retries',
        reason: '修复尝试已达最大次数 (3次)',
        retryCount: 3,
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('blocked');
    });

    it('blocked → in_progress (blocker 清除)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'blocked',
        toStatus: 'in_progress',
        trigger: 'blocker_resolved',
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('in_progress');
    });

    it('blocked → pending (人工重新规划)', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'blocked',
        toStatus: 'pending',
        trigger: 'manual_replan',
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('pending');
    });
  });

  // ============================================
  // 测试 2: 无效状态转换
  // ============================================
  describe('无效状态转换', () => {
    it('pending → done 应该失败（需要经过中间状态）', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'pending',
        toStatus: 'done',
        trigger: 'invalid',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid transition');
    });

    it('done → pending 应该失败（已完成不能回退）', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'done',
        toStatus: 'pending',
        trigger: 'invalid',
      });

      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // 测试 3: 超时处理
  // ============================================
  describe('超时处理', () => {
    it('in_progress 超过 4h 应返回超时警告', () => {
      const startedAt = new Date(Date.now() - 5 * 60 * 60 * 1000); // 5 小时前

      const result = stateMachine.checkTimeout({
        domainId: 'DOMAIN-001',
        status: 'in_progress',
        startedAt,
      });

      expect(result.timeout).toBe(true);
      expect(result.recommendedAction).toBe('block');
    });

    it('verifying 超过 1h 应返回重试建议', () => {
      const startedAt = new Date(Date.now() - 2 * 60 * 60 * 1000); // 2 小时前

      const result = stateMachine.checkTimeout({
        domainId: 'DOMAIN-001',
        status: 'verifying',
        startedAt,
      });

      expect(result.timeout).toBe(true);
      expect(result.recommendedAction).toBe('retry');
    });

    it('healing 超过 2h 应返回阻塞建议', () => {
      const startedAt = new Date(Date.now() - 3 * 60 * 60 * 1000); // 3 小时前

      const result = stateMachine.checkTimeout({
        domainId: 'DOMAIN-001',
        status: 'healing',
        startedAt,
      });

      expect(result.timeout).toBe(true);
      expect(result.recommendedAction).toBe('block');
    });

    it('未超时状态应返回正常', () => {
      const startedAt = new Date(Date.now() - 30 * 60 * 1000); // 30 分钟前

      const result = stateMachine.checkTimeout({
        domainId: 'DOMAIN-001',
        status: 'in_progress',
        startedAt,
      });

      expect(result.timeout).toBe(false);
    });
  });

  // ============================================
  // 测试 4: passes 状态管理
  // ============================================
  describe('passes 状态管理', () => {
    it('只有 Verifier 可以设置 passes=true', () => {
      const result = stateMachine.setPasses({
        domainId: 'DOMAIN-001',
        passes: true,
        agent: 'verifier',
        checks: {
          e2ePassed: true,
          healthScore: 85,
          noCriticalIssues: true,
          coverageMet: true,
        },
      });

      expect(result.success).toBe(true);
      expect(result.passes).toBe(true);
    });

    it('非 Verifier 不能设置 passes=true', () => {
      const result = stateMachine.setPasses({
        domainId: 'DOMAIN-001',
        passes: true,
        agent: 'builder',
        checks: {
          e2ePassed: true,
          healthScore: 85,
          noCriticalIssues: true,
          coverageMet: true,
        },
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Only Verifier');
    });

    it('passes=true 需要满足所有条件', () => {
      const result = stateMachine.setPasses({
        domainId: 'DOMAIN-001',
        passes: true,
        agent: 'verifier',
        checks: {
          e2ePassed: false, // 失败
          healthScore: 85,
          noCriticalIssues: true,
          coverageMet: true,
        },
      });

      expect(result.success).toBe(false);
      expect(result.error?.toLowerCase()).toContain('conditions not met');
    });

    it('健康度 < 60 不能设置 passes=true', () => {
      const result = stateMachine.setPasses({
        domainId: 'DOMAIN-001',
        passes: true,
        agent: 'verifier',
        checks: {
          e2ePassed: true,
          healthScore: 50, // < 60
          noCriticalIssues: true,
          coverageMet: true,
        },
      });

      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // 测试 5: 状态查询
  // ============================================
  describe('状态查询', () => {
    it('应能获取状态的所有可能转换', () => {
      const transitions = stateMachine.getValidTransitions('pending');

      expect(transitions).toContain('in_progress');
      expect(transitions).toContain('blocked');
      expect(transitions).not.toContain('done');
    });

    it('done 状态应无后续转换', () => {
      const transitions = stateMachine.getValidTransitions('done');

      expect(transitions).toContain('healing'); // 回归修复
      expect(transitions.length).toBe(1);
    });
  });

  // ============================================
  // 测试 6: 回归处理
  // ============================================
  describe('回归处理', () => {
    it('done → healing 当检测到回归问题时', () => {
      const result = stateMachine.transition({
        domainId: 'DOMAIN-001',
        fromStatus: 'done',
        toStatus: 'healing',
        trigger: 'regression_detected',
        issues: [{ type: 'regression', severity: 'high' }],
      });

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('healing');
      expect(result.passes).toBe(false); // 回归时 passes 应变为 false
    });
  });
});