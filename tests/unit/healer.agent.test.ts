/**
 * Healer Agent 单元测试
 *
 * TDD: 先定义测试，再实现功能
 */

describe('HealerAgent', () => {
  let healer: any;
  let mockLlmService: any;
  let mockFileService: any;
  let mockVerifier: any;

  beforeEach(() => {
    jest.resetModules();

    // 创建 mock 服务
    mockLlmService = {
      complete: jest.fn().mockResolvedValue({
        success: true,
        data: {
          content: JSON.stringify({
            diagnosis: 'Missing null check',
            fix: 'Add null check before accessing property',
            patchedCode: 'if (user && user.name) { return user.name; }',
          }),
        },
      }),
    };

    mockFileService = {
      readFile: jest.fn().mockResolvedValue({ success: true, data: 'original code' }),
      writeFile: jest.fn().mockResolvedValue({ success: true }),
    };

    mockVerifier = {
      lint: jest.fn().mockResolvedValue({ success: true, errors: [], warnings: [] }),
      runTests: jest.fn().mockResolvedValue({ success: true, passed: 10, failed: 0 }),
    };

    // 创建 Healer 实例
    const { createHealerAgent } = require('../../src/agents/healer.agent');
    healer = createHealerAgent({
      llmService: mockLlmService,
      fileService: mockFileService,
      verifier: mockVerifier,
      enableLogging: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('问题诊断', () => {
    it('应该诊断代码问题', async () => {
      const result = await healer.diagnose({
        error: 'TypeError: Cannot read property "name" of undefined',
        file: '/src/user.ts',
        line: 42,
      });

      expect(result.success).toBe(true);
      expect(result.diagnosis).toBeDefined();
    });

    it('应该分析错误堆栈', async () => {
      const result = await healer.analyzeStackTrace(`
Error: Test failed
  at Object.<anonymous> (/src/test.ts:10:5)
  at runTest (/src/runner.ts:25:12)
      `);

      expect(result.success).toBe(true);
      expect(result.locations.length).toBeGreaterThan(0);
    });

    it('应该识别错误模式', async () => {
      const result = healer.identifyErrorPattern('TypeError: Cannot read property "x" of undefined');

      expect(result.type).toBe('null_reference');
    });
  });

  describe('问题修复', () => {
    it('应该修复代码问题', async () => {
      const result = await healer.fix({
        issue: {
          type: 'bug',
          file: '/src/bug.ts',
          line: 10,
          message: 'Null pointer exception',
        },
        context: { code: 'return user.name;' },
      });

      expect(result.success).toBe(true);
      expect(result.patchedCode).toBeDefined();
    });

    it('应该验证修复是否有效', async () => {
      mockVerifier.runTests.mockResolvedValueOnce({
        success: true,
        passed: 10,
        failed: 0,
      });

      const result = await healer.fixAndVerify({
        issue: { type: 'bug', file: '/src/test.ts', message: 'Test' },
        context: { code: 'test' },
      });

      expect(result.success).toBe(true);
      expect(result.verified).toBe(true);
    });

    it('应该在修复失败时回滚', async () => {
      mockFileService.writeFile.mockResolvedValueOnce({ success: true });
      mockVerifier.runTests.mockResolvedValueOnce({
        success: false,
        passed: 5,
        failed: 5,
      });

      const result = await healer.fixAndVerify({
        issue: { type: 'bug', file: '/src/test.ts', message: 'Bug' },
        context: { code: 'broken code' },
      });

      expect(result.rolledBack).toBe(true);
    });
  });

  describe('自动修复', () => {
    it('应该自动修复 lint 错误', async () => {
      const result = await healer.autoFixLint({
        errors: [
          { file: '/src/a.ts', line: 5, message: 'Missing semicolon' },
        ],
      });

      expect(result.fixed).toBeGreaterThan(0);
    });

    it('应该自动修复常见模式', async () => {
      const code = 'const x = 1\nconst y = 2';
      const result = healer.applyCommonFixes(code, ['missing_semicolon']);

      expect(result.code).toContain(';');
    });
  });

  describe('修复策略', () => {
    it('应该选择合适的修复策略', () => {
      const issue = { type: 'null_reference', severity: 'error' };
      const strategy = healer.selectStrategy(issue);

      expect(strategy).toBeDefined();
      expect(strategy.name).toBeDefined();
    });

    it('应该支持多种修复策略', () => {
      const strategies = healer.getAvailableStrategies();

      expect(strategies.length).toBeGreaterThan(0);
    });
  });

  describe('历史记录', () => {
    it('应该记录修复历史', async () => {
      await healer.fix({
        issue: { type: 'bug', file: '/src/test.ts', message: 'Test' },
        context: { code: 'test' },
      });

      const history = healer.getHistory();
      expect(history.length).toBe(1);
    });

    it('应该返回修复统计', async () => {
      mockVerifier.runTests.mockResolvedValue({ success: true, passed: 10, failed: 0 });

      await healer.fix({ issue: { type: 'bug', file: '/a.ts', message: 'A' }, context: { code: '' } });
      await healer.fix({ issue: { type: 'bug', file: '/b.ts', message: 'B' }, context: { code: '' } });

      const stats = healer.getStats();
      expect(stats.totalFixes).toBe(2);
    });

    it('应该跟踪修复成功率', async () => {
      mockVerifier.runTests
        .mockResolvedValueOnce({ success: true, passed: 10, failed: 0 })
        .mockResolvedValueOnce({ success: false, passed: 5, failed: 5 });

      await healer.fixAndVerify({ issue: { type: 'bug', file: '/a.ts', message: 'A' }, context: { code: '' } });
      await healer.fixAndVerify({ issue: { type: 'bug', file: '/b.ts', message: 'B' }, context: { code: '' } });

      const stats = healer.getStats();
      // 两次修复都成功应用，其中一次验证失败并回滚
      expect(stats.rolledBack).toBe(1);
    });
  });
});