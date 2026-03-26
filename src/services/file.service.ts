/**
 * 文件操作服务
 *
 * 提供统一的文件操作接口，包含详细日志记录
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import type {
  FileInfo,
  ReadFileOptions,
  WriteFileOptions,
  SearchOptions,
  SearchResult,
  FileOperationRecord,
  BatchResult,
  ListDirOptions,
  DirEntry,
} from '../types/file';
import { createLogger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * 文件服务配置
 */
export interface FileServiceConfig {
  basePath?: string;
  enableLogging: boolean;
  maxFileSize?: number;
}

/**
 * 默认配置
 */
const DEFAULT_CONFIG: FileServiceConfig = {
  enableLogging: true,
  maxFileSize: 10 * 1024 * 1024, // 10MB
};

/**
 * 文件操作服务
 */
export class FileService {
  private config: FileServiceConfig;
  private operationHistory: FileOperationRecord[] = [];
  private logger = createLogger('file-service');

  constructor(config: Partial<FileServiceConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * 读取文件
   */
  async readFile(
    filePath: string,
    options: ReadFileOptions = {}
  ): Promise<{ success: true; data: string } | { success: false; error: string }> {
    const operationId = this.generateId();
    const startTime = Date.now();
    const resolvedPath = this.resolvePath(filePath);

    this.logger.info(`[${operationId}] Reading file`, { path: resolvedPath });

    try {
      const content = await fs.readFile(resolvedPath, {
        encoding: options.encoding || 'utf-8',
      });

      let result = content.toString();

      // 处理行范围
      if (options.startLine !== undefined || options.endLine !== undefined) {
        const lines = result.split('\n');
        const start = options.startLine ?? 0;
        const end = options.endLine ?? lines.length;
        result = lines.slice(start, end + 1).join('\n');

        this.logger.debug(`[${operationId}] Read lines ${start}-${end}`);
      }

      this.recordOperation({
        id: operationId,
        operation: 'read',
        path: resolvedPath,
        success: true,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        metadata: { lines: result.split('\n').length },
      });

      return { success: true, data: result };

    } catch (error) {
      const errorMessage = this.formatError(error);
      this.logger.error(`[${operationId}] Failed to read file`, error);

      this.recordOperation({
        id: operationId,
        operation: 'read',
        path: resolvedPath,
        success: false,
        error: errorMessage,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * 写入文件
   */
  async writeFile(
    filePath: string,
    content: string | Buffer,
    options: WriteFileOptions = {}
  ): Promise<{ success: true; data: { path: string; size: number } } | { success: false; error: string }> {
    const operationId = this.generateId();
    const startTime = Date.now();
    const resolvedPath = this.resolvePath(filePath);

    this.logger.info(`[${operationId}] Writing file`, { path: resolvedPath });

    try {
      // 创建目录
      if (options.createDir !== false) {
        const dir = path.dirname(resolvedPath);
        await fs.mkdir(dir, { recursive: true });
        this.logger.debug(`[${operationId}] Created directory: ${dir}`);
      }

      // 备份
      if (options.backup) {
        const backupPath = `${resolvedPath}.backup-${Date.now()}`;
        try {
          await fs.copyFile(resolvedPath, backupPath);
          this.logger.debug(`[${operationId}] Created backup: ${backupPath}`);
        } catch {
          // 文件不存在，忽略
        }
      }

      // 写入
      await fs.writeFile(resolvedPath, content, {
        encoding: options.encoding || 'utf-8',
        mode: options.mode,
        flag: options.flag as any,
      });

      const size = typeof content === 'string' ? Buffer.byteLength(content) : content.length;

      this.recordOperation({
        id: operationId,
        operation: 'write',
        path: resolvedPath,
        success: true,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        metadata: { size },
      });

      this.logger.info(`[${operationId}] File written`, { size: `${size} bytes` });

      return { success: true, data: { path: resolvedPath, size } };

    } catch (error) {
      const errorMessage = this.formatError(error);
      this.logger.error(`[${operationId}] Failed to write file`, error);

      this.recordOperation({
        id: operationId,
        operation: 'write',
        path: resolvedPath,
        success: false,
        error: errorMessage,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * 删除文件
   */
  async deleteFile(
    filePath: string,
    options: { recursive?: boolean } = {}
  ): Promise<{ success: true } | { success: false; error: string }> {
    const operationId = this.generateId();
    const startTime = Date.now();
    const resolvedPath = this.resolvePath(filePath);

    this.logger.info(`[${operationId}] Deleting file`, { path: resolvedPath, recursive: options.recursive });

    try {
      if (options.recursive) {
        await fs.rm(resolvedPath, { recursive: true, force: true });
      } else {
        await fs.unlink(resolvedPath);
      }

      this.recordOperation({
        id: operationId,
        operation: 'delete',
        path: resolvedPath,
        success: true,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      });

      return { success: true };

    } catch (error) {
      const errorMessage = this.formatError(error);
      this.logger.error(`[${operationId}] Failed to delete file`, error);

      this.recordOperation({
        id: operationId,
        operation: 'delete',
        path: resolvedPath,
        success: false,
        error: errorMessage,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * 复制文件
   */
  async copyFile(
    srcPath: string,
    destPath: string
  ): Promise<{ success: true; data: { src: string; dest: string } } | { success: false; error: string }> {
    const operationId = this.generateId();
    const startTime = Date.now();
    const resolvedSrc = this.resolvePath(srcPath);
    const resolvedDest = this.resolvePath(destPath);

    this.logger.info(`[${operationId}] Copying file`, { src: resolvedSrc, dest: resolvedDest });

    try {
      // 创建目标目录
      await fs.mkdir(path.dirname(resolvedDest), { recursive: true });

      await fs.copyFile(resolvedSrc, resolvedDest);

      this.recordOperation({
        id: operationId,
        operation: 'copy',
        path: resolvedSrc,
        success: true,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        metadata: { dest: resolvedDest },
      });

      return { success: true, data: { src: resolvedSrc, dest: resolvedDest } };

    } catch (error) {
      const errorMessage = this.formatError(error);
      this.logger.error(`[${operationId}] Failed to copy file`, error);

      this.recordOperation({
        id: operationId,
        operation: 'copy',
        path: resolvedSrc,
        success: false,
        error: errorMessage,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * 移动文件
   */
  async moveFile(
    srcPath: string,
    destPath: string
  ): Promise<{ success: true; data: { src: string; dest: string } } | { success: false; error: string }> {
    const operationId = this.generateId();
    const startTime = Date.now();
    const resolvedSrc = this.resolvePath(srcPath);
    const resolvedDest = this.resolvePath(destPath);

    this.logger.info(`[${operationId}] Moving file`, { src: resolvedSrc, dest: resolvedDest });

    try {
      // 创建目标目录
      await fs.mkdir(path.dirname(resolvedDest), { recursive: true });

      await fs.rename(resolvedSrc, resolvedDest);

      this.recordOperation({
        id: operationId,
        operation: 'move',
        path: resolvedSrc,
        success: true,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        metadata: { dest: resolvedDest },
      });

      return { success: true, data: { src: resolvedSrc, dest: resolvedDest } };

    } catch (error) {
      const errorMessage = this.formatError(error);
      this.logger.error(`[${operationId}] Failed to move file`, error);

      this.recordOperation({
        id: operationId,
        operation: 'move',
        path: resolvedSrc,
        success: false,
        error: errorMessage,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * 获取文件信息
   */
  async getFileInfo(filePath: string): Promise<{ success: true; data: FileInfo } | { success: false; error: string }> {
    const resolvedPath = this.resolvePath(filePath);

    this.logger.debug('Getting file info', { path: resolvedPath });

    try {
      const stats = await fs.stat(resolvedPath);

      const info: FileInfo = {
        path: resolvedPath,
        exists: true,
        isFile: stats.isFile(),
        isDirectory: stats.isDirectory(),
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        permissions: (stats.mode & 0o777).toString(8),
      };

      return { success: true, data: info };

    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return {
          success: true,
          data: {
            path: resolvedPath,
            exists: false,
            isFile: false,
            isDirectory: false,
            size: 0,
          },
        };
      }

      return { success: false, error: this.formatError(error) };
    }
  }

  /**
   * 列出目录内容
   */
  async listDir(
    dirPath: string,
    options: ListDirOptions = {}
  ): Promise<{ success: true; data: DirEntry[] } | { success: false; error: string }> {
    const resolvedPath = this.resolvePath(dirPath);

    this.logger.info('Listing directory', { path: resolvedPath, recursive: options.recursive });

    try {
      const entries: DirEntry[] = [];
      await this.listDirRecursive(resolvedPath, entries, options, 0);
      return { success: true, data: entries };

    } catch (error) {
      return { success: false, error: this.formatError(error) };
    }
  }

  /**
   * 递归列出目录
   */
  private async listDirRecursive(
    dirPath: string,
    entries: DirEntry[],
    options: ListDirOptions,
    depth: number
  ): Promise<void> {
    if (options.maxDepth !== undefined && depth > options.maxDepth) {
      return;
    }

    const files = await fs.readdir(dirPath, { withFileTypes: true });

    for (const file of files) {
      const fullPath = path.join(dirPath, file.name);

      // 应用模式过滤
      if (options.pattern && !file.name.match(new RegExp(options.pattern))) {
        continue;
      }

      const isFile = file.isFile();
      const isDir = file.isDirectory();

      // 根据选项过滤
      if (options.includeFiles === false && isFile) continue;
      if (options.includeDirs === false && isDir) continue;

      entries.push({
        name: file.name,
        path: fullPath,
        isFile,
        isDirectory: isDir,
      });

      // 递归处理子目录
      if (options.recursive && isDir) {
        await this.listDirRecursive(fullPath, entries, options, depth + 1);
      }
    }
  }

  /**
   * 搜索文件内容
   */
  async search(
    options: SearchOptions
  ): Promise<{ success: true; data: SearchResult[] } | { success: false; error: string }> {
    const operationId = this.generateId();
    const startTime = Date.now();
    const searchPath = this.resolvePath(options.path || '.');

    this.logger.info(`[${operationId}] Searching in files`, {
      pattern: options.pattern,
      path: searchPath,
      ignoreCase: options.ignoreCase,
    });

    try {
      const results: SearchResult[] = [];
      const regex = new RegExp(
        options.pattern,
        options.ignoreCase ? 'gi' : 'g'
      );

      // 获取所有文件
      const files = await this.getAllFiles(searchPath, {
        includePattern: options.includePattern,
        excludePattern: options.excludePattern,
      });

      this.logger.debug(`[${operationId}] Searching ${files.length} files`);

      // 搜索每个文件
      for (const file of files) {
        if (options.maxResults && results.length >= options.maxResults) {
          break;
        }

        try {
          const content = await fs.readFile(file, 'utf-8');
          const lines = content.split('\n');

          for (let i = 0; i < lines.length; i++) {
            if (options.maxResults && results.length >= options.maxResults) {
              break;
            }

            const line = lines[i];
            let match;

            while ((match = regex.exec(line)) !== null) {
              results.push({
                file,
                line: i + 1,
                column: match.index + 1,
                match: match[0],
                context: this.getContext(lines, i),
              });
            }

            // 重置正则状态
            regex.lastIndex = 0;
          }
        } catch {
          // 忽略读取错误
        }
      }

      this.recordOperation({
        id: operationId,
        operation: 'search',
        path: searchPath,
        success: true,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        metadata: { pattern: options.pattern, results: results.length },
      });

      this.logger.info(`[${operationId}] Search complete`, { results: results.length });

      return { success: true, data: results };

    } catch (error) {
      const errorMessage = this.formatError(error);
      this.logger.error(`[${operationId}] Search failed`, error);

      this.recordOperation({
        id: operationId,
        operation: 'search',
        path: searchPath,
        success: false,
        error: errorMessage,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * 批量写入文件
   */
  async writeFiles(
    files: Array<{ path: string; content: string | Buffer; options?: WriteFileOptions }>
  ): Promise<{ success: true; data: BatchResult } | { success: false; error: string }> {
    const results: BatchResult = {
      total: files.length,
      successful: 0,
      failed: 0,
      results: [],
    };

    for (const file of files) {
      const result = await this.writeFile(file.path, file.content, file.options);

      if (result.success) {
        results.successful++;
        results.results.push({ path: file.path, success: true });
      } else {
        results.failed++;
        results.results.push({ path: file.path, success: false, error: result.error });
      }
    }

    return { success: true, data: results };
  }

  /**
   * 获取操作历史
   */
  getOperationHistory(): FileOperationRecord[] {
    return [...this.operationHistory];
  }

  /**
   * 清除历史
   */
  clearHistory(): void {
    this.operationHistory = [];
    this.logger.info('Operation history cleared');
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    totalOperations: number;
    successful: number;
    failed: number;
    byOperation: Record<string, number>;
  } {
    const stats = {
      totalOperations: this.operationHistory.length,
      successful: this.operationHistory.filter(r => r.success).length,
      failed: this.operationHistory.filter(r => !r.success).length,
      byOperation: {} as Record<string, number>,
    };

    for (const record of this.operationHistory) {
      stats.byOperation[record.operation] = (stats.byOperation[record.operation] || 0) + 1;
    }

    return stats;
  }

  /**
   * 解析路径
   */
  private resolvePath(filePath: string): string {
    if (this.config.basePath) {
      return path.resolve(this.config.basePath, filePath);
    }
    return path.resolve(filePath);
  }

  /**
   * 获取所有文件
   */
  private async getAllFiles(
    dirPath: string,
    options: { includePattern?: string; excludePattern?: string } = {}
  ): Promise<string[]> {
    const files: string[] = [];

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        if (entry.isDirectory()) {
          // 排除隐藏目录和 node_modules
          if (entry.name.startsWith('.') || entry.name === 'node_modules') {
            continue;
          }
          const subFiles = await this.getAllFiles(fullPath, options);
          files.push(...subFiles);
        } else if (entry.isFile()) {
          // 应用包含/排除模式
          if (options.includePattern && !entry.name.match(new RegExp(options.includePattern))) {
            continue;
          }
          if (options.excludePattern && entry.name.match(new RegExp(options.excludePattern))) {
            continue;
          }
          files.push(fullPath);
        }
      }
    } catch {
      // 忽略错误
    }

    return files;
  }

  /**
   * 获取上下文
   */
  private getContext(lines: string[], lineIndex: number, contextLines: number = 2): string {
    const start = Math.max(0, lineIndex - contextLines);
    const end = Math.min(lines.length - 1, lineIndex + contextLines);

    return lines.slice(start, end + 1).join('\n');
  }

  /**
   * 记录操作
   */
  private recordOperation(record: FileOperationRecord): void {
    this.operationHistory.push(record);
  }

  /**
   * 格式化错误
   */
  private formatError(error: unknown): string {
    if (error instanceof Error) {
      const err = error as any;
      switch (err.code) {
        case 'ENOENT':
          return `File not found`;
        case 'EACCES':
          return `Permission denied`;
        case 'EISDIR':
          return `Is a directory`;
        case 'ENOTDIR':
          return `Not a directory`;
        case 'EMFILE':
          return `Too many open files`;
        default:
          return error.message;
      }
    }
    return String(error);
  }

  /**
   * 生成 ID
   */
  private generateId(): string {
    return `file-${uuidv4().substring(0, 8)}`;
  }
}

/**
 * 创建文件服务实例
 */
export function createFileService(config: Partial<FileServiceConfig> = {}): FileService {
  return new FileService(config);
}