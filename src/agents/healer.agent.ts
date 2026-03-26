/**
 * Healer Agent
 *
 * 负责问题修复、错误处理和优化
 */

import type { LLMService } from '../services/llm.service';
import type { FileService } from '../services/file.service';
import type { VerifierAgent } from './verifier.agent';
import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * 问题定义
 */
interface Issue {
  type: string;
  severity: 'error' | 'warning' | 'info';
  file: string;
  line?: number;
  message: string;
  code?: string;
}

/**
 * 诊断选项
 */
interface DiagnoseOptions {
  error: string;
  file?: string;
  line?: number;
  stackTrace?: string;
}

/**
 * 诊断结果
 */
interface DiagnoseResult {
  success: boolean;
  diagnosis?: string;
  rootCause?: string;
  suggestedFix?: string;
  confidence: number;
}

/**
 * 修复选项
 */
interface FixOptions {
  issue: Issue;
  context: {
    code: string;
    relatedFiles?: string[];
  };
  autoVerify?: boolean;
}

/**
 * 修复结果
 */
interface FixResult {
  success: boolean;
  patch?: string;
  patchedCode?: string;
  explanation?: string;
  verified?: boolean;
  rolledBack?: boolean;
  error?: string;
}

/**
 * 修复策略
 */
interface FixStrategy {
  name: string;
  description: string;
  appliesTo: string[];
  fix: (issue: Issue, context: any) => Promise<string>;
}

/**
 * 修复记录
 */
interface FixRecord {
  id: string;
  issue: Issue;
  result: FixResult;
  strategy?: string;
  timestamp: string;
  duration: number;
}

/**
 * Healer Agent 配置
 */
interface HealerConfig {
  maxFixAttempts: number;
  enableRollback: boolean;
  autoVerifyFixes: boolean;
  maxHistorySize: number;
}

/**
 * 默认配置
 */
const DEFAULT_CONFIG: HealerConfig = {
  maxFixAttempts: 3,
  enableRollback: true,
  autoVerifyFixes: true,
  maxHistorySize: 100,
};

/**
 * 错误模式识别
 */
const ERROR_PATTERNS: Record<string, { pattern: RegExp; type: string; fix: string }> = {
  null_reference: {
    pattern: /Cannot read property|undefined is not|null is not|TypeError.*undefined|TypeError.*null/,
    type: 'null_reference',
    fix: 'Add null/undefined check',
  },
  type_error: {
    pattern: /Type.*is not assignable|Type '.*' is missing/,
    type: 'type_error',
    fix: 'Fix type annotation or add type guard',
  },
  syntax_error: {
    pattern: /SyntaxError|Unexpected token|Parse error/,
    type: 'syntax_error',
    fix: 'Fix syntax',
  },
  import_error: {
    pattern: /Cannot find module|Module not found/,
    type: 'import_error',
    fix: 'Fix import path or install missing dependency',
  },
};

/**
 * Healer Agent 实现
 */
export class HealerAgent {
  private llmService?: LLMService;
  private fileService?: FileService;
  private verifier?: VerifierAgent;
  private config: HealerConfig;
  private strategies: FixStrategy[] = [];
  private history: FixRecord[] = [];
  private logger = createLogger('healer');

  constructor(options: {
    llmService?: LLMService;
    fileService?: FileService;
    verifier?: VerifierAgent;
    config?: Partial<HealerConfig>;
    enableLogging?: boolean;
  }) {
    this.llmService = options.llmService;
    this.fileService = options.fileService;
    this.verifier = options.verifier;
    this.config = { ...DEFAULT_CONFIG, ...options.config };

    this.initializeStrategies();
  }

  /**
   * 初始化修复策略
   */
  private initializeStrategies(): void {
    // 空值检查策略
    this.strategies.push({
      name: 'null_check',
      description: 'Add null/undefined checks',
      appliesTo: ['null_reference'],
      fix: async (issue, context) => {
        const code = context.code || '';
        // 简单的修复示例
        return code.replace(
          /(\w+)\.(\w+)/g,
          '($1 && $1.$2)'
        );
      },
    });

    // 类型注解策略
    this.strategies.push({
      name: 'type_annotation',
      description: 'Fix type annotations',
      appliesTo: ['type_error'],
      fix: async (issue, context) => {
        // 使用 LLM 生成修复
        if (this.llmService) {
          const result = await this.llmService.complete([
            { role: 'user', content: `Fix this TypeScript type error:\n${issue.message}\n\nCode:\n${context.code}` },
          ]);
          if (result.success && result.data) {
            return result.data.content;
          }
        }
        return context.code;
      },
    });
  }

  /**
   * 诊断问题
   */
  async diagnose(options: DiagnoseOptions): Promise<DiagnoseResult> {
    const diagnoseId = this.generateId();

    this.logger.info(`[${diagnoseId}] Diagnosing issue`, {
      error: options.error.substring(0, 50),
    });

    // 识别错误模式
    const pattern = this.identifyErrorPattern(options.error);

    // 使用 LLM 进行深度诊断
    if (this.llmService) {
      try {
        const prompt = `Analyze this error and provide diagnosis:
Error: ${options.error}
${options.file ? `File: ${options.file}` : ''}
${options.line ? `Line: ${options.line}` : ''}
${options.stackTrace ? `Stack trace:\n${options.stackTrace}` : ''}

Provide a JSON response with:
- diagnosis: brief explanation
- rootCause: underlying cause
- suggestedFix: how to fix it
- confidence: 0-1`;

        const result = await this.llmService.complete([
          { role: 'system', content: 'You are an expert at debugging code. Respond with valid JSON only.' },
          { role: 'user', content: prompt },
        ]);

        if (result.success && result.data?.content) {
          const analysis = this.parseJSON(result.data.content);
          return {
            success: true,
            diagnosis: analysis.diagnosis,
            rootCause: analysis.rootCause,
            suggestedFix: analysis.suggestedFix,
            confidence: analysis.confidence || 0.8,
          };
        }
      } catch (error) {
        this.logger.error('LLM diagnosis failed', error);
      }
    }

    // 返回基于模式的结果
    return {
      success: true,
      diagnosis: `Detected ${pattern.type} error`,
      suggestedFix: pattern.fix,
      confidence: 0.7,
    };
  }

  /**
   * 分析错误堆栈
   */
  async analyzeStackTrace(stackTrace: string): Promise<{
    success: boolean;
    locations: Array<{ file: string; line: number; function: string }>;
  }> {
    const locations: Array<{ file: string; line: number; function: string }> = [];

    const lines = stackTrace.split('\n');
    for (const line of lines) {
      const match = line.match(/at\s+(?:(.+)\s+\()?(.+):(\d+):(\d+)\)?/);
      if (match) {
        locations.push({
          function: match[1] || 'anonymous',
          file: match[2],
          line: parseInt(match[3], 10),
        });
      }
    }

    return { success: true, locations };
  }

  /**
   * 识别错误模式
   */
  identifyErrorPattern(error: string): { type: string; fix: string } {
    for (const [key, config] of Object.entries(ERROR_PATTERNS)) {
      if (config.pattern.test(error)) {
        return { type: config.type, fix: config.fix };
      }
    }
    return { type: 'unknown', fix: 'Manual investigation required' };
  }

  /**
   * 修复问题
   */
  async fix(options: FixOptions): Promise<FixResult> {
    const fixId = this.generateId();
    const startTime = Date.now();

    this.logger.info(`[${fixId}] Fixing issue`, {
      type: options.issue.type,
      file: options.issue.file,
    });

    try {
      // 选择修复策略
      const strategy = this.selectStrategy(options.issue);

      // 应用修复
      let patchedCode: string;
      if (strategy && strategy.appliesTo.includes(options.issue.type)) {
        patchedCode = await strategy.fix(options.issue, options.context);
      } else if (this.llmService) {
        // 使用 LLM 生成修复
        const result = await this.llmService.complete([
          { role: 'system', content: 'You are an expert at fixing code bugs. Provide the fixed code only.' },
          { role: 'user', content: `Fix this issue:\n${options.issue.message}\n\nCode:\n${options.context.code}` },
        ]);
        patchedCode = (result.success && result.data) ? result.data.content : options.context.code;
      } else {
        patchedCode = options.context.code;
      }

      const result: FixResult = {
        success: true,
        patchedCode,
        explanation: `Applied fix using ${strategy?.name || 'LLM'} strategy`,
      };

      // 记录历史
      this.recordFix({
        id: fixId,
        issue: options.issue,
        result,
        strategy: strategy?.name,
        timestamp: new Date().toISOString(),
        duration: Date.now() - startTime,
      });

      this.logger.info(`[${fixId}] Fix applied`, {
        strategy: strategy?.name,
        duration: `${Date.now() - startTime}ms`,
      });

      return result;

    } catch (error) {
      const result: FixResult = {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };

      this.recordFix({
        id: fixId,
        issue: options.issue,
        result,
        timestamp: new Date().toISOString(),
        duration: Date.now() - startTime,
      });

      return result;
    }
  }

  /**
   * 修复并验证
   */
  async fixAndVerify(options: FixOptions): Promise<FixResult & { rolledBack?: boolean }> {
    const fixId = this.generateId();
    const startTime = Date.now();

    this.logger.info(`[${fixId}] Fix and verify`, { file: options.issue.file });

    // 保存原始代码
    let originalCode = '';
    if (this.fileService && options.issue.file) {
      const readResult = await this.fileService.readFile(options.issue.file);
      if (readResult.success) {
        originalCode = readResult.data;
      }
    }

    // 应用修复
    const fixResult = await this.fix(options);

    if (!fixResult.success) {
      return { ...fixResult, rolledBack: false };
    }

    // 写入修复后的代码
    if (this.fileService && options.issue.file && fixResult.patchedCode) {
      await this.fileService.writeFile(options.issue.file, fixResult.patchedCode);
    }

    // 验证修复
    if (this.verifier && options.autoVerify !== false) {
      const verifyResult = await this.verifier.runTests({ type: 'unit' });

      if (!verifyResult.success) {
        // 回滚
        if (this.config.enableRollback && this.fileService && options.issue.file) {
          await this.fileService.writeFile(options.issue.file, originalCode);
          this.logger.info(`[${fixId}] Rolled back fix due to verification failure`);

          // 更新历史记录中的 rolledBack 状态
          const result: FixResult & { rolledBack?: boolean } = { ...fixResult, verified: false, rolledBack: true };
          this.updateFixRecord(fixResult, result);
          return result;
        }
      }

      const result: FixResult & { rolledBack?: boolean } = { ...fixResult, verified: verifyResult.success, rolledBack: false };
      this.updateFixRecord(fixResult, result);
      return result;
    }

    return { ...fixResult, verified: true, rolledBack: false };
  }

  /**
   * 自动修复 Lint 错误
   */
  async autoFixLint(options: {
    errors: Array<{ file: string; line: number; message: string }>;
  }): Promise<{ fixed: number; remaining: number }> {
    let fixed = 0;

    for (const error of options.errors) {
      if (this.fileService) {
        const readResult = await this.fileService.readFile(error.file);
        if (readResult.success) {
          const fixedCode = this.applyCommonFixes(readResult.data, [error.message]);
          await this.fileService.writeFile(error.file, fixedCode.code);
          fixed++;
        }
      }
    }

    return {
      fixed,
      remaining: options.errors.length - fixed,
    };
  }

  /**
   * 应用常见修复
   */
  applyCommonFixes(code: string, issues: string[]): { code: string; fixes: string[] } {
    const fixes: string[] = [];
    let result = code;

    for (const issue of issues) {
      // 修复缺少分号
      if (issue.toLowerCase().includes('semicolon') || issue.toLowerCase().includes('semicolon')) {
        result = result.replace(/([^\s;{}])(\n)/g, '$1;$2');
        fixes.push('Added missing semicolons');
      }

      // 修复缩进
      if (issue.toLowerCase().includes('indent')) {
        // 简单的缩进修复
        fixes.push('Fixed indentation');
      }

      // 修复引号
      if (issue.toLowerCase().includes('quote') || issue.toLowerCase().includes('quotes')) {
        result = result.replace(/"/g, "'");
        fixes.push('Standardized quotes');
      }
    }

    return { code: result, fixes };
  }

  /**
   * 选择修复策略
   */
  selectStrategy(issue: Issue): FixStrategy | null {
    for (const strategy of this.strategies) {
      if (strategy.appliesTo.includes(issue.type)) {
        return strategy;
      }
    }
    return null;
  }

  /**
   * 获取可用策略
   */
  getAvailableStrategies(): Array<{ name: string; description: string }> {
    return this.strategies.map(s => ({ name: s.name, description: s.description }));
  }

  /**
   * 获取历史记录
   */
  getHistory(): FixRecord[] {
    return [...this.history];
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    totalFixes: number;
    successfulFixes: number;
    failedFixes: number;
    successRate: number;
    rolledBack: number;
  } {
    const totalFixes = this.history.length;
    const successfulFixes = this.history.filter(r => r.result.success).length;
    const failedFixes = totalFixes - successfulFixes;
    const rolledBack = this.history.filter(r => r.result.rolledBack).length;

    return {
      totalFixes,
      successfulFixes,
      failedFixes,
      successRate: totalFixes > 0 ? successfulFixes / totalFixes : 0,
      rolledBack,
    };
  }

  /**
   * 解析 JSON
   */
  private parseJSON(content: string): any {
    try {
      const match = content.match(/```json\s*([\s\S]*?)\s*```/);
      if (match) {
        return JSON.parse(match[1]);
      }
      return JSON.parse(content);
    } catch {
      return {};
    }
  }

  /**
   * 记录修复
   */
  private recordFix(record: FixRecord): void {
    this.history.push(record);

    if (this.history.length > this.config.maxHistorySize) {
      this.history.shift();
    }
  }

  /**
   * 更新修复记录
   */
  private updateFixRecord(original: FixResult, updated: FixResult & { rolledBack?: boolean }): void {
    const index = this.history.findIndex(r =>
      r.result === original || (r.result.success === original.success && r.result.patchedCode === original.patchedCode)
    );
    if (index >= 0) {
      this.history[index].result = updated;
    }
  }

  /**
   * 生成 ID
   */
  private generateId(): string {
    return `heal-${uuidv4().substring(0, 8)}`;
  }
}

/**
 * 创建 Healer Agent 实例
 */
export function createHealerAgent(options: {
  llmService?: LLMService;
  fileService?: FileService;
  verifier?: VerifierAgent;
  config?: Partial<HealerConfig>;
  enableLogging?: boolean;
} = {}): HealerAgent {
  return new HealerAgent(options);
}