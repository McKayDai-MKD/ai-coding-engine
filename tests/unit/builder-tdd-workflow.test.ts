/**
 * Builder Agent - TDD 工作流测试
 *
 * TDD: 测试设计文档中定义的 Builder Agent 工作流
 *
 * 设计文档 (design/agents/Agent-Roles.md:92-126):
 * Phase 1: 理解需求 → 检查澄清
 * Phase 2: 设计 → 输出设计文档
 * Phase 3: RED → 写测试，确认失败
 * Phase 4: GREEN → 最小实现，测试通过
 * Phase 5: REFACTOR → 优化代码
 * Phase 6: 本地验证 → 覆盖率检查
 * Phase 7: 更新状态 → HANDOFF
 */

import { BuilderAgent, TDDPhaseResult, TDDWorkflowResult } from '../../src/agents/builder.agent';

describe('BuilderAgent - TDD 工作流', () => {
  let builder: BuilderAgent;

  beforeEach(() => {
    builder = new BuilderAgent({});
  });

  // ============================================
  // 测试 1: Phase 1 - 需求理解
  // ============================================
  describe('Phase 1: 需求理解', () => {
    it('需求为空时应创建 clarification 介入', async () => {
      const result = await builder.executePhase('understand', {
        taskId: 'TASK-001',
        requirement: '',
      });

      expect(result.success).toBe(true);
      expect(result.phase).toBe('understand');
      expect(result.humanActionNeeded).toBeDefined();
      expect(result.humanActionNeeded?.type).toBe('clarification');
    });

    it('需求包含模糊词汇时应创建 clarification 介入', async () => {
      const result = await builder.executePhase('understand', {
        taskId: 'TASK-001',
        requirement: '可能需要实现一个登录功能',
      });

      expect(result.success).toBe(true);
      expect(result.humanActionNeeded?.type).toBe('clarification');
    });

    it('需求明确时应继续设计阶段', async () => {
      const result = await builder.executePhase('understand', {
        taskId: 'TASK-001',
        requirement: '实现用户登录功能，支持用户名密码登录，登录成功后返回 JWT Token',
      });

      expect(result.success).toBe(true);
      expect(result.humanActionNeeded).toBeUndefined();
      expect(result.nextPhase).toBe('design');
    });
  });

  // ============================================
  // 测试 2: Phase 3 - RED (测试先行)
  // ============================================
  describe('Phase 3: RED', () => {
    it('应先创建测试文件', async () => {
      const result = await builder.executePhase('red', {
        taskId: 'TASK-001',
        requirement: '实现 add(a, b) 函数，返回两数之和',
        design: {
          files: [{ path: 'src/add.ts', purpose: '加法函数' }],
        },
      });

      expect(result.success).toBe(true);
      expect(result.files).toBeDefined();
      expect(result.files?.some(f => f.path.includes('test') || f.path.includes('.spec.'))).toBe(true);
    });

    it('测试应初始失败', async () => {
      const result = await builder.executePhase('red', {
        taskId: 'TASK-001',
        requirement: '实现 add(a, b) 函数',
        design: {
          files: [{ path: 'src/add.ts', purpose: '加法函数' }],
        },
      });

      expect(result.success).toBe(true);
      expect(result.testsPassed).toBe(false);
    });

    it('测试用例应精确描述预期行为', async () => {
      const result = await builder.executePhase('red', {
        taskId: 'TASK-001',
        requirement: '实现 add(a, b) 函数，返回两数之和',
        design: {
          files: [{ path: 'src/add.ts', purpose: '加法函数' }],
        },
      });

      expect(result.success).toBe(true);
      expect(result.testCases).toBeDefined();
      expect(result.testCases?.length).toBeGreaterThan(0);
    });
  });

  // ============================================
  // 测试 3: Phase 4 - GREEN (最小实现)
  // ============================================
  describe('Phase 4: GREEN', () => {
    it('应实现最小代码使测试通过', async () => {
      const result = await builder.executePhase('green', {
        taskId: 'TASK-001',
        requirement: '实现 add(a, b) 函数',
        testFiles: [{ path: 'tests/add.test.ts', content: 'test content' }],
        testResults: { passed: 0, failed: 1 },
      });

      expect(result.success).toBe(true);
      expect(result.files).toBeDefined();
      expect(result.files?.some(f => !f.path.includes('test'))).toBe(true);
    });

    it('不应添加测试未要求的功能', async () => {
      const result = await builder.executePhase('green', {
        taskId: 'TASK-001',
        requirement: '实现 add(a, b) 函数，只返回两数之和',
        testFiles: [{ path: 'tests/add.test.ts', content: 'test add only', created: false, size: 10 }],
        testResults: { passed: 0, failed: 1 },
      });

      expect(result.success).toBe(true);
      // 检查实现代码不应该包含额外功能（如 subtract）
      const implFile = result.files?.find(f => f.path === 'src/add.ts');
      expect(implFile?.content).toBeDefined();
      expect(implFile?.content).not.toContain('subtract');
    });
  });

  // ============================================
  // 测试 4: Phase 5 - REFACTOR
  // ============================================
  describe('Phase 5: REFACTOR', () => {
    it('重构后测试应仍然通过', async () => {
      const result = await builder.executePhase('refactor', {
        taskId: 'TASK-001',
        files: [{ path: 'src/add.ts', content: 'export const add = (a, b) => a + b;' }],
        testResults: { passed: 1, failed: 0 },
      });

      expect(result.success).toBe(true);
      expect(result.testsPassed).toBe(true);
    });

    it('应检查复杂度是否降低', async () => {
      const complexCode = `
export const process = (data) => {
  if (data) {
    if (data.items) {
      if (data.items.length > 0) {
        for (let i = 0; i < data.items.length; i++) {
          if (data.items[i].value) {
            return data.items[i].value;
          }
        }
      }
    }
  }
  return null;
};`;

      const result = await builder.executePhase('refactor', {
        taskId: 'TASK-001',
        files: [{ path: 'src/process.ts', content: complexCode }],
        testResults: { passed: 1, failed: 0 },
      });

      expect(result.success).toBe(true);
      // 重构后复杂度应降低
      expect(result.metrics?.complexityReduced).toBeDefined();
    });
  });

  // ============================================
  // 测试 5: Phase 6 - 本地验证
  // ============================================
  describe('Phase 6: 本地验证', () => {
    it('覆盖率 >= 80% 时应通过', async () => {
      const result = await builder.executePhase('verify', {
        taskId: 'TASK-001',
        files: [{ path: 'src/add.ts', content: 'export const add = (a, b) => a + b;' }],
        testResults: { passed: 5, failed: 0 },
        coverage: { lines: 85, statements: 82, branches: 80, functions: 88 },
      });

      expect(result.success).toBe(true);
      expect(result.coveragePassed).toBe(true);
    });

    it('覆盖率 < 80% 时应补充测试', async () => {
      const result = await builder.executePhase('verify', {
        taskId: 'TASK-001',
        files: [{ path: 'src/add.ts', content: 'export const add = (a, b) => a + b;' }],
        testResults: { passed: 5, failed: 0 },
        coverage: { lines: 65, statements: 62, branches: 60, functions: 68 },
      });

      expect(result.success).toBe(true);
      expect(result.coveragePassed).toBe(false);
      expect(result.suggestedAction).toBe('add_tests');
    });
  });

  // ============================================
  // 测试 6: Phase 7 - 状态更新
  // ============================================
  describe('Phase 7: 状态更新', () => {
    it('完成后应设置 domain.status = "dev_complete"', async () => {
      const result = await builder.executePhase('complete', {
        taskId: 'TASK-001',
        domainId: 'DOMAIN-001',
        allTestsPassed: true,
        coveragePassed: true,
      });

      expect(result.success).toBe(true);
      expect(result.domainStatus).toBe('dev_complete');
    });

    it('应触发 Verifier 调度', async () => {
      const result = await builder.executePhase('complete', {
        taskId: 'TASK-001',
        domainId: 'DOMAIN-001',
        allTestsPassed: true,
        coveragePassed: true,
      });

      expect(result.success).toBe(true);
      expect(result.nextAgent).toBe('verifier');
    });
  });

  // ============================================
  // 测试 7: 完整工作流
  // ============================================
  describe('完整工作流', () => {
    it('应按顺序执行所有阶段', async () => {
      const result = await builder.executeTDDWorkflow({
        taskId: 'TASK-001',
        domainId: 'DOMAIN-001',
        requirement: '实现 add(a, b) 函数，返回两数之和',
      });

      expect(result.success).toBe(true);
      expect(result.phases).toContain('understand');
      expect(result.phases).toContain('design');
      expect(result.phases).toContain('red');
      expect(result.phases).toContain('green');
      expect(result.phases).toContain('refactor');
      expect(result.phases).toContain('verify');
      expect(result.phases).toContain('complete');
    });

    it('需求不明确时应暂停并请求澄清', async () => {
      const result = await builder.executeTDDWorkflow({
        taskId: 'TASK-001',
        domainId: 'DOMAIN-001',
        requirement: '可能需要实现一个功能',
      });

      expect(result.success).toBe(false);
      expect(result.pausedAt).toBe('understand');
      expect(result.humanActionNeeded).toBeDefined();
    });
  });
});