/**
 * Verifier Agent 单元测试
 *
 * TDD: 先定义测试，再实现功能
 */

describe('VerifierAgent', () => {
  let verifier: any;
  let mockCommandService: any;
  let mockFileService: any;

  beforeEach(() => {
    jest.resetModules();

    // 创建 mock 服务
    mockCommandService = {
      execute: jest.fn().mockResolvedValue({
        success: true,
        exitCode: 0,
        stdout: 'All tests passed',
        stderr: '',
      }),
    };

    mockFileService = {
      readFile: jest.fn().mockResolvedValue({ success: true, data: 'file content' }),
      search: jest.fn().mockResolvedValue({ success: true, data: [] }),
    };

    // 创建 Verifier 实例
    const { createVerifierAgent } = require('../../src/agents/verifier.agent');
    verifier = createVerifierAgent({
      commandService: mockCommandService,
      fileService: mockFileService,
      enableLogging: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('测试运行', () => {
    it('应该运行单元测试', async () => {
      const result = await verifier.runTests({
        type: 'unit',
        path: '/tests/unit',
      });

      expect(result.success).toBe(true);
      expect(mockCommandService.execute).toHaveBeenCalled();
    });

    it('应该处理测试失败', async () => {
      mockCommandService.execute.mockResolvedValueOnce({
        success: false,
        exitCode: 1,
        stdout: '',
        stderr: 'Test failed: expected true to be false',
      });

      const result = await verifier.runTests({
        type: 'unit',
        path: '/tests/unit',
      });

      expect(result.success).toBe(false);
      expect(result.failures).toBeDefined();
    });

    it('应该支持不同测试框架', async () => {
      const result = await verifier.runTests({
        type: 'unit',
        framework: 'jest',
      });

      expect(result.success).toBe(true);
    });
  });

  describe('代码质量检查', () => {
    it('应该运行 lint 检查', async () => {
      mockCommandService.execute.mockResolvedValueOnce({
        success: true,
        exitCode: 0,
        stdout: 'No linting errors',
        stderr: '',
      });

      const result = await verifier.lint({
        path: '/src',
        fix: false,
      });

      expect(result.success).toBe(true);
    });

    it('应该检测 lint 错误', async () => {
      mockCommandService.execute.mockResolvedValueOnce({
        success: false,
        exitCode: 1,
        stdout: '',
        stderr: 'error: Missing semicolon',
      });

      const result = await verifier.lint({
        path: '/src',
      });

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('应该运行类型检查', async () => {
      mockCommandService.execute.mockResolvedValueOnce({
        success: true,
        exitCode: 0,
        stdout: 'No type errors',
        stderr: '',
      });

      const result = await verifier.typeCheck({
        path: '/src',
      });

      expect(result.success).toBe(true);
    });
  });

  describe('覆盖率分析', () => {
    it('应该收集覆盖率数据', async () => {
      mockCommandService.execute.mockResolvedValueOnce({
        success: true,
        exitCode: 0,
        stdout: JSON.stringify({
          total: { lines: { pct: 85 }, branches: { pct: 75 } },
        }),
        stderr: '',
      });

      const result = await verifier.getCoverage({
        path: '/tests',
      });

      expect(result.success).toBe(true);
      expect(result.coverage).toBeDefined();
    });

    it('应该检查覆盖率阈值', async () => {
      mockCommandService.execute.mockResolvedValueOnce({
        success: true,
        exitCode: 0,
        stdout: JSON.stringify({ total: { lines: { pct: 50 } } }),
        stderr: '',
      });

      const result = await verifier.checkCoverageThreshold({
        threshold: 80,
        path: '/tests',
      });

      expect(result.passed).toBe(false);
    });
  });

  describe('综合验证', () => {
    it('应该执行完整验证流程', async () => {
      mockCommandService.execute
        .mockResolvedValueOnce({ success: true, exitCode: 0, stdout: 'Tests passed' })
        .mockResolvedValueOnce({ success: true, exitCode: 0, stdout: 'Lint passed' })
        .mockResolvedValueOnce({ success: true, exitCode: 0, stdout: 'Types OK' });

      const result = await verifier.verify({
        runTests: true,
        runLint: true,
        runTypeCheck: true,
      });

      expect(result.success).toBe(true);
      expect(result.checks.length).toBe(3);
    });

    it('应该汇总所有问题', async () => {
      mockCommandService.execute
        .mockResolvedValueOnce({ success: false, exitCode: 1, stdout: '', stderr: 'Test failed' })
        .mockResolvedValueOnce({ success: true, exitCode: 0, stdout: 'Lint OK' });

      const result = await verifier.verify({
        runTests: true,
        runLint: true,
      });

      expect(result.success).toBe(false);
      expect(result.issues.length).toBeGreaterThan(0);
    });
  });

  describe('问题报告', () => {
    it('应该生成问题报告', async () => {
      const issues = [
        { type: 'error', file: 'a.ts', line: 10, message: 'Error 1' },
        { type: 'warning', file: 'b.ts', line: 20, message: 'Warning 1' },
      ];

      const report = verifier.generateReport(issues);

      expect(report).toContain('Error 1');
      expect(report).toContain('Warning 1');
    });

    it('应该按严重程度分组问题', () => {
      const issues = [
        { type: 'error', message: 'E1' },
        { type: 'warning', message: 'W1' },
        { type: 'error', message: 'E2' },
      ];

      const grouped = verifier.groupBySeverity(issues);

      expect(grouped.errors.length).toBe(2);
      expect(grouped.warnings.length).toBe(1);
    });
  });

  describe('历史记录', () => {
    it('应该记录验证历史', async () => {
      await verifier.runTests({ type: 'unit' });

      const history = verifier.getHistory();
      expect(history.length).toBe(1);
    });

    it('应该返回验证统计', async () => {
      mockCommandService.execute.mockResolvedValue({ success: true, exitCode: 0, stdout: '' });

      await verifier.runTests({ type: 'unit' });
      await verifier.runTests({ type: 'integration' });

      const stats = verifier.getStats();
      expect(stats.totalRuns).toBe(2);
    });
  });
});