/**
 * Verifier Agent
 *
 * 负责测试运行、质量检查和问题检测
 */

import type { CommandService } from '../services/command.service';
import type { FileService } from '../services/file.service';
import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * 测试运行选项
 */
interface TestOptions {
  type: 'unit' | 'integration' | 'e2e' | 'all';
  path?: string;
  framework?: 'jest' | 'mocha' | 'vitest';
  coverage?: boolean;
  watch?: boolean;
}

/**
 * 测试结果
 */
interface TestResult {
  success: boolean;
  passed: number;
  failed: number;
  skipped: number;
  duration: number;
  failures?: Array<{
    file: string;
    test: string;
    error: string;
  }>;
  error?: string;
}

/**
 * Lint 选项
 */
interface LintOptions {
  path?: string;
  fix?: boolean;
  rules?: string[];
}

/**
 * Lint 结果
 */
interface LintResult {
  success: boolean;
  errors: Array<{ file: string; line: number; message: string }>;
  warnings: Array<{ file: string; line: number; message: string }>;
  fixed?: number;
}

/**
 * 类型检查选项
 */
interface TypeCheckOptions {
  path?: string;
  strict?: boolean;
}

/**
 * 类型检查结果
 */
interface TypeCheckResult {
  success: boolean;
  errors: Array<{ file: string; line: number; message: string }>;
}

/**
 * 覆盖率选项
 */
interface CoverageOptions {
  path?: string;
  reportFormat?: 'json' | 'lcov' | 'html';
}

/**
 * 覆盖率结果
 */
interface CoverageResult {
  success: boolean;
  coverage: {
    lines: number;
    statements: number;
    branches: number;
    functions: number;
  };
  report?: string;
}

/**
 * 验证选项
 */
interface VerifyOptions {
  runTests?: boolean;
  runLint?: boolean;
  runTypeCheck?: boolean;
  coverageThreshold?: number;
}

/**
 * 验证结果
 */
interface VerifyResult {
  success: boolean;
  checks: Array<{
    name: string;
    success: boolean;
    duration: number;
  }>;
  issues: Array<{
    type: string;
    severity: 'error' | 'warning';
    message: string;
    file?: string;
    line?: number;
  }>;
}

/**
 * 验证记录
 */
interface VerifyRecord {
  id: string;
  type: string;
  result: TestResult | LintResult | TypeCheckResult | CoverageResult | VerifyResult;
  timestamp: string;
  duration: number;
}

/**
 * Verifier Agent 配置
 */
interface VerifierConfig {
  testCommand: string;
  lintCommand: string;
  typeCheckCommand: string;
  defaultCoverageThreshold: number;
  maxHistorySize: number;
}

/**
 * 默认配置
 */
const DEFAULT_CONFIG: VerifierConfig = {
  testCommand: 'npx jest',
  lintCommand: 'npx eslint',
  typeCheckCommand: 'npx tsc --noEmit',
  defaultCoverageThreshold: 80,
  maxHistorySize: 100,
};

/**
 * Verifier Agent 实现
 */
export class VerifierAgent {
  private commandService?: CommandService;
  private fileService?: FileService;
  private config: VerifierConfig;
  private history: VerifyRecord[] = [];
  private logger = createLogger('verifier');

  constructor(options: {
    commandService?: CommandService;
    fileService?: FileService;
    config?: Partial<VerifierConfig>;
    enableLogging?: boolean;
  }) {
    this.commandService = options.commandService;
    this.fileService = options.fileService;
    this.config = { ...DEFAULT_CONFIG, ...options.config };
  }

  /**
   * 运行测试
   */
  async runTests(options: TestOptions): Promise<TestResult> {
    const startTime = Date.now();
    const runId = this.generateId();

    this.logger.info(`[${runId}] Running ${options.type} tests`);

    if (!this.commandService) {
      return { success: false, passed: 0, failed: 0, skipped: 0, duration: 0, error: 'Command service not configured' };
    }

    try {
      // 构建测试命令
      const command = this.buildTestCommand(options);
      const result = await this.commandService.execute(command, [], { timeout: 120000 });

      const testResult: TestResult = {
        success: result.exitCode === 0,
        passed: this.parseTestCount(result.stdout, 'passed'),
        failed: this.parseTestCount(result.stdout, 'failed'),
        skipped: this.parseTestCount(result.stdout, 'skipped'),
        duration: Date.now() - startTime,
        failures: this.parseFailures(result.stderr || result.stdout),
      };

      this.recordRun({ id: runId, type: 'test', result: testResult, timestamp: new Date().toISOString(), duration: testResult.duration });

      this.logger.info(`[${runId}] Tests completed`, {
        success: testResult.success,
        passed: testResult.passed,
        failed: testResult.failed,
      });

      return testResult;

    } catch (error) {
      const testResult: TestResult = {
        success: false,
        passed: 0,
        failed: 0,
        skipped: 0,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : String(error),
      };

      this.recordRun({ id: runId, type: 'test', result: testResult, timestamp: new Date().toISOString(), duration: testResult.duration });
      return testResult;
    }
  }

  /**
   * Lint 检查
   */
  async lint(options: LintOptions): Promise<LintResult> {
    const startTime = Date.now();
    const runId = this.generateId();

    this.logger.info(`[${runId}] Running lint`, { path: options.path, fix: options.fix });

    if (!this.commandService) {
      return { success: false, errors: [], warnings: [], error: 'Command service not configured' } as any;
    }

    try {
      let command = this.config.lintCommand;
      if (options.path) command += ` ${options.path}`;
      if (options.fix) command += ' --fix';

      const result = await this.commandService.execute(command, [], { timeout: 60000 });

      const lintResult: LintResult = {
        success: result.exitCode === 0,
        errors: this.parseLintIssues(result.stderr || result.stdout, 'error'),
        warnings: this.parseLintIssues(result.stderr || result.stdout, 'warning'),
      };

      this.recordRun({ id: runId, type: 'lint', result: lintResult, timestamp: new Date().toISOString(), duration: Date.now() - startTime });

      this.logger.info(`[${runId}] Lint completed`, {
        success: lintResult.success,
        errors: lintResult.errors.length,
        warnings: lintResult.warnings.length,
      });

      return lintResult;

    } catch (error) {
      return {
        success: false,
        errors: [{ file: '', line: 0, message: error instanceof Error ? error.message : String(error) }],
        warnings: [],
      };
    }
  }

  /**
   * 类型检查
   */
  async typeCheck(options: TypeCheckOptions): Promise<TypeCheckResult> {
    const startTime = Date.now();
    const runId = this.generateId();

    this.logger.info(`[${runId}] Running type check`);

    if (!this.commandService) {
      return { success: false, errors: [], error: 'Command service not configured' } as any;
    }

    try {
      let command = this.config.typeCheckCommand;
      if (options.path) command += ` ${options.path}`;
      if (options.strict) command += ' --strict';

      const result = await this.commandService.execute(command, [], { timeout: 60000 });

      const typeCheckResult: TypeCheckResult = {
        success: result.exitCode === 0,
        errors: this.parseTypeErrors(result.stderr || result.stdout),
      };

      this.recordRun({ id: runId, type: 'typecheck', result: typeCheckResult, timestamp: new Date().toISOString(), duration: Date.now() - startTime });

      this.logger.info(`[${runId}] Type check completed`, {
        success: typeCheckResult.success,
        errors: typeCheckResult.errors.length,
      });

      return typeCheckResult;

    } catch (error) {
      return {
        success: false,
        errors: [{ file: '', line: 0, message: error instanceof Error ? error.message : String(error) }],
      };
    }
  }

  /**
   * 获取覆盖率
   */
  async getCoverage(options: CoverageOptions): Promise<CoverageResult> {
    const startTime = Date.now();
    const runId = this.generateId();

    this.logger.info(`[${runId}] Getting coverage`);

    if (!this.commandService) {
      return { success: false, coverage: { lines: 0, statements: 0, branches: 0, functions: 0 } };
    }

    try {
      const command = `${this.config.testCommand} --coverage --coverageReporters=json`;
      const result = await this.commandService.execute(command, [], { timeout: 120000 });

      // 解析覆盖率
      const coverage = this.parseCoverage(result.stdout);

      const coverageResult: CoverageResult = {
        success: true,
        coverage,
      };

      this.recordRun({ id: runId, type: 'coverage', result: coverageResult, timestamp: new Date().toISOString(), duration: Date.now() - startTime });

      return coverageResult;

    } catch (error) {
      return {
        success: false,
        coverage: { lines: 0, statements: 0, branches: 0, functions: 0 },
      };
    }
  }

  /**
   * 检查覆盖率阈值
   */
  async checkCoverageThreshold(options: {
    threshold: number;
    path?: string;
  }): Promise<{ passed: boolean; coverage: CoverageResult }> {
    const result = await this.getCoverage({ path: options.path });
    const passed = result.coverage.lines >= options.threshold;

    return { passed, coverage: result };
  }

  /**
   * 综合验证
   */
  async verify(options: VerifyOptions): Promise<VerifyResult> {
    const startTime = Date.now();
    const runId = this.generateId();
    const checks: VerifyResult['checks'] = [];
    const issues: VerifyResult['issues'] = [];

    this.logger.info(`[${runId}] Running full verification`);

    // 运行测试
    if (options.runTests) {
      const testStart = Date.now();
      const testResult = await this.runTests({ type: 'all' });
      checks.push({ name: 'tests', success: testResult.success, duration: Date.now() - testStart });

      if (!testResult.success) {
        issues.push({
          type: 'test',
          severity: 'error',
          message: `${testResult.failed} tests failed`,
        });
      }
    }

    // 运行 lint
    if (options.runLint) {
      const lintStart = Date.now();
      const lintResult = await this.lint({});
      checks.push({ name: 'lint', success: lintResult.success, duration: Date.now() - lintStart });

      lintResult.errors.forEach(e => {
        issues.push({ type: 'lint', severity: 'error', message: e.message, file: e.file, line: e.line });
      });
    }

    // 运行类型检查
    if (options.runTypeCheck) {
      const typeStart = Date.now();
      const typeResult = await this.typeCheck({});
      checks.push({ name: 'typecheck', success: typeResult.success, duration: Date.now() - typeStart });

      typeResult.errors.forEach(e => {
        issues.push({ type: 'type', severity: 'error', message: e.message, file: e.file, line: e.line });
      });
    }

    const result: VerifyResult = {
      success: checks.every(c => c.success),
      checks,
      issues,
    };

    this.recordRun({ id: runId, type: 'verify', result, timestamp: new Date().toISOString(), duration: Date.now() - startTime });

    this.logger.info(`[${runId}] Verification completed`, {
      success: result.success,
      checks: checks.length,
      issues: issues.length,
    });

    return result;
  }

  /**
   * 生成问题报告
   */
  generateReport(issues: Array<{ type: string; file?: string; line?: number; message: string }>): string {
    let report = '# Verification Report\n\n';

    const grouped = this.groupBySeverity(issues);

    if (grouped.errors.length > 0) {
      report += '## Errors\n\n';
      grouped.errors.forEach(e => {
        report += `- [${e.type}] ${e.file || 'unknown'}${e.line ? `:${e.line}` : ''}: ${e.message}\n`;
      });
    }

    if (grouped.warnings.length > 0) {
      report += '\n## Warnings\n\n';
      grouped.warnings.forEach(w => {
        report += `- [${w.type}] ${w.file || 'unknown'}${w.line ? `:${w.line}` : ''}: ${w.message}\n`;
      });
    }

    if (issues.length === 0) {
      report += 'No issues found! ✓\n';
    }

    return report;
  }

  /**
   * 按严重程度分组
   */
  groupBySeverity(issues: any[]): { errors: any[]; warnings: any[] } {
    return {
      errors: issues.filter(i => i.type === 'error' || i.severity === 'error'),
      warnings: issues.filter(i => i.type === 'warning' || i.severity === 'warning'),
    };
  }

  /**
   * 获取历史记录
   */
  getHistory(): VerifyRecord[] {
    return [...this.history];
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    totalRuns: number;
    byType: Record<string, number>;
    successRate: number;
  } {
    const byType: Record<string, number> = {};
    let successCount = 0;

    for (const record of this.history) {
      byType[record.type] = (byType[record.type] || 0) + 1;
      if ('success' in record.result && record.result.success) {
        successCount++;
      }
    }

    return {
      totalRuns: this.history.length,
      byType,
      successRate: this.history.length > 0 ? successCount / this.history.length : 0,
    };
  }

  /**
   * 构建测试命令
   */
  private buildTestCommand(options: TestOptions): string {
    let command = this.config.testCommand;

    switch (options.type) {
      case 'unit':
        command += ' --testPathPattern=unit';
        break;
      case 'integration':
        command += ' --testPathPattern=integration';
        break;
      case 'e2e':
        command += ' --testPathPattern=e2e';
        break;
    }

    if (options.coverage) {
      command += ' --coverage';
    }

    if (options.path) {
      command += ` ${options.path}`;
    }

    return command;
  }

  /**
   * 解析测试计数
   */
  private parseTestCount(output: string, type: 'passed' | 'failed' | 'skipped'): number {
    const patterns = {
      passed: /(\d+)\s+passed/i,
      failed: /(\d+)\s+failed/i,
      skipped: /(\d+)\s+skipped/i,
    };

    const match = output.match(patterns[type]);
    return match ? parseInt(match[1], 10) : 0;
  }

  /**
   * 解析测试失败
   */
  private parseFailures(output: string): Array<{ file: string; test: string; error: string }> {
    // 简化的失败解析
    const failures: Array<{ file: string; test: string; error: string }> = [];
    const lines = output.split('\n');

    for (const line of lines) {
      if (line.includes('FAIL') || line.includes('Error:')) {
        failures.push({
          file: 'unknown',
          test: 'unknown',
          error: line.trim(),
        });
      }
    }

    return failures;
  }

  /**
   * 解析 Lint 问题
   */
  private parseLintIssues(output: string, severity: 'error' | 'warning'): Array<{ file: string; line: number; message: string }> {
    const issues: Array<{ file: string; line: number; message: string }> = [];
    const pattern = severity === 'error' ? /error/i : /warning/i;

    const lines = output.split('\n');
    for (const line of lines) {
      if (pattern.test(line)) {
        issues.push({
          file: line.split(':')[0] || 'unknown',
          line: parseInt(line.match(/:(\d+)/)?.[1] || '0', 10),
          message: line.trim(),
        });
      }
    }

    return issues;
  }

  /**
   * 解析类型错误
   */
  private parseTypeErrors(output: string): Array<{ file: string; line: number; message: string }> {
    const errors: Array<{ file: string; line: number; message: string }> = [];

    const lines = output.split('\n');
    for (const line of lines) {
      if (line.includes('error TS')) {
        const match = line.match(/(.+)\((\d+),\d+\): (.+)/);
        if (match) {
          errors.push({
            file: match[1],
            line: parseInt(match[2], 10),
            message: match[3],
          });
        }
      }
    }

    return errors;
  }

  /**
   * 解析覆盖率
   */
  private parseCoverage(output: string): { lines: number; statements: number; branches: number; functions: number } {
    try {
      // 尝试解析 JSON
      const jsonMatch = output.match(/\{[\s\S]*"total"[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        return {
          lines: data.total?.lines?.pct || 0,
          statements: data.total?.statements?.pct || 0,
          branches: data.total?.branches?.pct || 0,
          functions: data.total?.functions?.pct || 0,
        };
      }
    } catch {
      // 解析失败，返回默认值
    }

    return { lines: 0, statements: 0, branches: 0, functions: 0 };
  }

  /**
   * 记录运行
   */
  private recordRun(record: VerifyRecord): void {
    this.history.push(record);

    if (this.history.length > this.config.maxHistorySize) {
      this.history.shift();
    }
  }

  /**
   * 生成 ID
   */
  private generateId(): string {
    return `verify-${uuidv4().substring(0, 8)}`;
  }
}

/**
 * 创建 Verifier Agent 实例
 */
export function createVerifierAgent(options: {
  commandService?: CommandService;
  fileService?: FileService;
  config?: Partial<VerifierConfig>;
  enableLogging?: boolean;
} = {}): VerifierAgent {
  return new VerifierAgent(options);
}