/**
 * 文件操作服务类型定义
 */

import type { ID, Timestamp } from '../common';

/**
 * 文件信息
 */
export interface FileInfo {
  path: string;
  exists: boolean;
  isDirectory: boolean;
  isFile: boolean;
  size: number;
  created?: Date;
  modified?: Date;
  permissions?: string;
}

/**
 * 文件读取选项
 */
export interface ReadFileOptions {
  encoding?: BufferEncoding;
  startLine?: number;
  endLine?: number;
}

/**
 * 文件写入选项
 */
export interface WriteFileOptions {
  encoding?: BufferEncoding;
  mode?: number;
  flag?: string;
  createDir?: boolean;
  backup?: boolean;
}

/**
 * 搜索选项
 */
export interface SearchOptions {
  pattern: string;
  path?: string;
  ignoreCase?: boolean;
  includePattern?: string;
  excludePattern?: string;
  maxResults?: number;
}

/**
 * 搜索结果
 */
export interface SearchResult {
  file: string;
  line: number;
  column: number;
  match: string;
  context?: string;
}

/**
 * 文件操作记录
 */
export interface FileOperationRecord {
  id: ID;
  operation: 'read' | 'write' | 'delete' | 'copy' | 'move' | 'search';
  path: string;
  success: boolean;
  error?: string;
  duration: number;
  timestamp: Timestamp;
  metadata?: Record<string, unknown>;
}

/**
 * 批量操作结果
 */
export interface BatchResult {
  total: number;
  successful: number;
  failed: number;
  results: Array<{
    path: string;
    success: boolean;
    error?: string;
  }>;
}

/**
 * 目录列表选项
 */
export interface ListDirOptions {
  recursive?: boolean;
  includeFiles?: boolean;
  includeDirs?: boolean;
  pattern?: string;
  maxDepth?: number;
}

/**
 * 目录项
 */
export interface DirEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  isFile: boolean;
  size?: number;
}