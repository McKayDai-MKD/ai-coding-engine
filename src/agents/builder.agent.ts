/**
 * Builder Agent
 *
 * 负责代码生成、文件创建和修改
 */

import type { LLMService } from '../services/llm.service';
import type { FileService } from '../services/file.service';
import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * 构建请求
 */
interface BuildRequest {
  taskId: string;
  requirement: string;
  language: string;
  context: Record<string, unknown>;
  existingFiles?: string[];
}

/**
 * 构建结果
 */
interface BuildResult {
  success: boolean;
  files: GeneratedFile[];
  explanation?: string;
  error?: string;
  duration: number;
}

/**
 * 生成的文件
 */
interface GeneratedFile {
  path: string;
  content: string;
  created: boolean;
  size: number;
}

/**
 * 文件修改
 */
interface FileModification {
  type: 'append' | 'prepend' | 'replace' | 'delete';
  content: string;
  target?: string;
}

/**
 * 模板参数
 */
interface TemplateParams {
  [key: string]: unknown;
}

/**
 * 代码分析结果
 */
interface CodeAnalysis {
  success: boolean;
  structure?: {
    classes: string[];
    functions: string[];
    imports: string[];
    exports: string[];
  };
  error?: string;
}

/**
 * 构建历史记录
 */
interface BuildRecord {
  id: string;
  taskId: string;
  requirement: string;
  result: BuildResult;
  timestamp: string;
}

/**
 * Builder Agent 配置
 */
interface BuilderConfig {
  maxFileSize: number;
  defaultLanguage: string;
  enableBackup: boolean;
  maxHistorySize: number;
}

/**
 * 默认配置
 */
const DEFAULT_CONFIG: BuilderConfig = {
  maxFileSize: 100000,
  defaultLanguage: 'typescript',
  enableBackup: true,
  maxHistorySize: 100,
};

/**
 * 代码模板
 */
const CODE_TEMPLATES: Record<string, (params: TemplateParams) => string> = {
  'react-component': (params) => `
import React from 'react';

interface ${params.componentName || 'Component'}Props {
  ${(params.props as string[] || []).map(p => `${p}: any;`).join('\n  ')}
}

export const ${params.componentName || 'Component'}: React.FC<${params.componentName || 'Component'}Props> = (props) => {
  return (
    <div>
      {/* TODO: Implement component */}
    </div>
  );
};
`.trim(),

  'node-module': (params) => `
/**
 * ${params.moduleName || 'module'} - ${params.description || ''}
 */

export function ${params.functionName || 'main'}() {
  // TODO: Implement
}
`.trim(),

  'typescript-class': (params) => `
export class ${params.className || 'Service'} {
  private data: any;

  constructor() {
    this.data = null;
  }

  async init(): Promise<void> {
    // TODO: Initialize
  }
}
`.trim(),

  'api-handler': (params) => `
import { Request, Response } from 'express';

export async function ${params.handlerName || 'handler'}(req: Request, res: Response) {
  try {
    // TODO: Implement handler
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}
`.trim(),
};

/**
 * Builder Agent 实现
 */
export class BuilderAgent {
  private llmService?: LLMService;
  private fileService?: FileService;
  private config: BuilderConfig;
  private history: BuildRecord[] = [];
  private logger = createLogger('builder');

  constructor(options: {
    llmService?: LLMService;
    fileService?: FileService;
    config?: Partial<BuilderConfig>;
    enableLogging?: boolean;
  }) {
    this.llmService = options.llmService;
    this.fileService = options.fileService;
    this.config = { ...DEFAULT_CONFIG, ...options.config };
  }

  /**
   * 根据需求生成代码
   */
  async build(request: BuildRequest): Promise<BuildResult> {
    const startTime = Date.now();
    const buildId = this.generateId();

    this.logger.info(`[${buildId}] Starting build`, {
      taskId: request.taskId,
      requirement: request.requirement.substring(0, 50),
    });

    try {
      // 构建提示
      const prompt = this.buildPrompt(request);

      // 调用 LLM
      if (!this.llmService) {
        throw new Error('LLM service not configured');
      }

      const llmResult = await this.llmService.complete([
        { role: 'system', content: this.getSystemPrompt(request.language) },
        { role: 'user', content: prompt },
      ]);

      if (!llmResult.success) {
        throw new Error(llmResult.error || 'LLM call failed');
      }

      // 解析响应
      const response = this.parseLLMResponse(llmResult.data?.content || '');
      const files: GeneratedFile[] = [];

      // 写入文件
      for (const file of response.files || []) {
        if (this.fileService) {
          const writeResult = await this.fileService.writeFile(file.path, file.content);
          files.push({
            path: file.path,
            content: file.content,
            created: writeResult.success,
            size: Buffer.byteLength(file.content),
          });
        } else {
          files.push({
            path: file.path,
            content: file.content,
            created: false,
            size: Buffer.byteLength(file.content),
          });
        }
      }

      const result: BuildResult = {
        success: true,
        files,
        explanation: response.explanation,
        duration: Date.now() - startTime,
      };

      // 记录历史
      this.recordBuild({
        id: buildId,
        taskId: request.taskId,
        requirement: request.requirement,
        result,
        timestamp: new Date().toISOString(),
      });

      this.logger.info(`[${buildId}] Build completed`, {
        files: files.length,
        duration: `${result.duration}ms`,
      });

      return result;

    } catch (error) {
      const result: BuildResult = {
        success: false,
        files: [],
        error: error instanceof Error ? error.message : String(error),
        duration: Date.now() - startTime,
      };

      this.logger.error(`[${buildId}] Build failed`, error);

      return result;
    }
  }

  /**
   * 创建单个文件
   */
  async createFile(options: {
    path: string;
    content: string;
    description?: string;
  }): Promise<{ success: boolean; path: string; error?: string }> {
    this.logger.debug('Creating file', { path: options.path });

    if (!this.fileService) {
      return { success: false, path: options.path, error: 'File service not configured' };
    }

    const result = await this.fileService.writeFile(options.path, options.content);

    return {
      success: result.success,
      path: options.path,
      error: result.success ? undefined : result.error,
    };
  }

  /**
   * 修改文件
   */
  async modifyFile(options: {
    path: string;
    modifications: FileModification[];
  }): Promise<{ success: boolean; path: string; error?: string }> {
    this.logger.debug('Modifying file', { path: options.path });

    if (!this.fileService) {
      return { success: false, path: options.path, error: 'File service not configured' };
    }

    // 读取现有内容
    const readResult = await this.fileService.readFile(options.path);
    if (!readResult.success) {
      return { success: false, path: options.path, error: readResult.error };
    }

    let content = readResult.data;

    // 应用修改
    for (const mod of options.modifications) {
      switch (mod.type) {
        case 'append':
          content += mod.content;
          break;
        case 'prepend':
          content = mod.content + content;
          break;
        case 'replace':
          if (mod.target) {
            content = content.replace(new RegExp(mod.target, 'g'), mod.content);
          }
          break;
      }
    }

    const result = await this.fileService.writeFile(options.path, content);

    return {
      success: result.success,
      path: options.path,
      error: result.success ? undefined : result.error,
    };
  }

  /**
   * 批量创建文件
   */
  async createFiles(files: Array<{ path: string; content: string }>): Promise<{
    success: boolean;
    created: number;
    failed: number;
    errors: string[];
  }> {
    let created = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const file of files) {
      const result = await this.createFile(file);
      if (result.success) {
        created++;
      } else {
        failed++;
        errors.push(`${file.path}: ${result.error}`);
      }
    }

    return {
      success: failed === 0,
      created,
      failed,
      errors,
    };
  }

  /**
   * 分析代码结构
   */
  async analyzeCode(filePath: string): Promise<CodeAnalysis> {
    this.logger.debug('Analyzing code', { path: filePath });

    if (!this.fileService) {
      return { success: false, error: 'File service not configured' };
    }

    const result = await this.fileService.readFile(filePath);
    if (!result.success) {
      return { success: false, error: result.error };
    }

    const code = result.data;
    const structure = {
      classes: this.extractPattern(code, /class\s+(\w+)/g),
      functions: this.extractPattern(code, /(?:function|async\s+function|const\s+\w+\s*=\s*(?:async\s+)?(?:\([^)]*\)|[^=])*=>)/g),
      imports: this.extractPattern(code, /import\s+.*?from\s+['"]([^'"]+)['"]/g),
      exports: this.extractPattern(code, /export\s+(?:default\s+)?(?:class|function|const|let|var)\s+(\w+)/g),
    };

    return { success: true, structure };
  }

  /**
   * 识别代码模式
   */
  async identifyPatterns(keywords: string[]): Promise<{ patterns: string[] }> {
    // 简单的模式识别
    const patterns: string[] = [];

    if (keywords.includes('class')) {
      patterns.push('object-oriented');
    }
    if (keywords.includes('function')) {
      patterns.push('functional');
    }
    if (keywords.includes('export')) {
      patterns.push('module');
    }
    if (keywords.includes('async')) {
      patterns.push('asynchronous');
    }

    return { patterns };
  }

  /**
   * 使用模板生成代码
   */
  fromTemplate(templateName: string, params: TemplateParams): {
    success: boolean;
    code: string;
    error?: string;
  } {
    const template = CODE_TEMPLATES[templateName];

    if (!template) {
      return {
        success: false,
        code: '',
        error: `Template '${templateName}' not found`,
      };
    }

    try {
      const code = template(params);
      return { success: true, code };
    } catch (error) {
      return {
        success: false,
        code: '',
        error: error instanceof Error ? error.message : 'Template error',
      };
    }
  }

  /**
   * 获取可用模板列表
   */
  getAvailableTemplates(): Array<{ name: string; description: string }> {
    return [
      { name: 'react-component', description: 'React functional component' },
      { name: 'node-module', description: 'Node.js module' },
      { name: 'typescript-class', description: 'TypeScript class' },
      { name: 'api-handler', description: 'Express API handler' },
    ];
  }

  /**
   * 获取构建历史
   */
  getHistory(): BuildRecord[] {
    return [...this.history];
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    totalBuilds: number;
    successfulBuilds: number;
    failedBuilds: number;
    totalFiles: number;
    avgDuration: number;
  } {
    const totalBuilds = this.history.length;
    const successfulBuilds = this.history.filter(r => r.result.success).length;
    const failedBuilds = totalBuilds - successfulBuilds;
    const totalFiles = this.history.reduce(
      (sum, r) => sum + (r.result.files?.length || 0),
      0
    );
    const totalDuration = this.history.reduce(
      (sum, r) => sum + r.result.duration,
      0
    );

    return {
      totalBuilds,
      successfulBuilds,
      failedBuilds,
      totalFiles,
      avgDuration: totalBuilds > 0 ? totalDuration / totalBuilds : 0,
    };
  }

  /**
   * 构建提示
   */
  private buildPrompt(request: BuildRequest): string {
    let prompt = `Task: ${request.requirement}\n\n`;
    prompt += `Language: ${request.language}\n\n`;

    if (request.existingFiles?.length) {
      prompt += `Existing files to consider: ${request.existingFiles.join(', ')}\n\n`;
    }

    prompt += `Please generate the necessary code files. Return a JSON object with:
- files: array of { path: string, content: string }
- explanation: brief description of what was created`;

    return prompt;
  }

  /**
   * 获取系统提示
   */
  private getSystemPrompt(language: string): string {
    return `You are an expert ${language} developer. Generate clean, well-structured, and documented code.
Follow best practices and include appropriate error handling.
Return your response as valid JSON.`;
  }

  /**
   * 解析 LLM 响应
   */
  private parseLLMResponse(content: string): {
    files: Array<{ path: string; content: string }>;
    explanation?: string;
  } {
    try {
      // 尝试提取 JSON
      const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }

      // 尝试直接解析
      return JSON.parse(content);
    } catch {
      // 返回默认结构
      return {
        files: [],
        explanation: content.substring(0, 200),
      };
    }
  }

  /**
   * 提取模式
   */
  private extractPattern(code: string, regex: RegExp): string[] {
    const matches: string[] = [];
    let match;

    while ((match = regex.exec(code)) !== null) {
      matches.push(match[1] || match[0]);
    }

    return matches;
  }

  /**
   * 记录构建
   */
  private recordBuild(record: BuildRecord): void {
    this.history.push(record);

    if (this.history.length > this.config.maxHistorySize) {
      this.history.shift();
    }
  }

  /**
   * 生成 ID
   */
  private generateId(): string {
    return `build-${uuidv4().substring(0, 8)}`;
  }
}

/**
 * 创建 Builder Agent 实例
 */
export function createBuilderAgent(options: {
  llmService?: LLMService;
  fileService?: FileService;
  config?: Partial<BuilderConfig>;
  enableLogging?: boolean;
} = {}): BuilderAgent {
  return new BuilderAgent(options);
}