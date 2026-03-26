/**
 * 文件操作服务单元测试
 *
 * TDD: 先定义测试，再实现功能
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

// Mock fs/promises
jest.mock('fs/promises');
jest.mock('fs');

describe('FileService', () => {
  let fileService: any;
  let mockFs: jest.Mocked<typeof fs>;
  let tempDir: string;

  beforeEach(async () => {
    // 重置模块缓存
    jest.resetModules();

    // 获取 mock
    mockFs = require('fs/promises') as jest.Mocked<typeof fs>;

    // 创建服务实例
    const { createFileService } = require('../../src/services/file.service');
    fileService = createFileService({ enableLogging: false });

    // 模拟临时目录
    tempDir = '/tmp/test-files';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('文件读取', () => {
    it('应该成功读取文件内容', async () => {
      const content = 'Hello, World!';
      mockFs.readFile.mockResolvedValueOnce(content);

      const result = await fileService.readFile('/test/file.txt');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe(content);
      }
      expect(mockFs.readFile).toHaveBeenCalledWith('/test/file.txt', { encoding: 'utf-8' });
    });

    it('应该支持指定编码', async () => {
      const content = Buffer.from('binary content');
      mockFs.readFile.mockResolvedValueOnce(content);

      const result = await fileService.readFile('/test/file.bin', { encoding: 'binary' });

      expect(result.success).toBe(true);
      expect(mockFs.readFile).toHaveBeenCalledWith('/test/file.bin', { encoding: 'binary' });
    });

    it('应该支持读取指定行范围', async () => {
      const content = 'line1\nline2\nline3\nline4\nline5';
      mockFs.readFile.mockResolvedValueOnce(content);

      const result = await fileService.readFile('/test/file.txt', {
        startLine: 1,
        endLine: 3,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        const lines = result.data.split('\n');
        expect(lines.length).toBeLessThanOrEqual(3);
      }
    });

    it('应该处理文件不存在错误', async () => {
      const error = new Error('ENOENT: no such file or directory');
      (error as any).code = 'ENOENT';
      mockFs.readFile.mockRejectedValueOnce(error);

      const result = await fileService.readFile('/nonexistent/file.txt');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('not found');
      }
    });

    it('应该记录读取操作', async () => {
      mockFs.readFile.mockResolvedValueOnce('content');

      await fileService.readFile('/test/file.txt');

      const history = fileService.getOperationHistory();
      expect(history.length).toBe(1);
      expect(history[0].operation).toBe('read');
      expect(history[0].path).toBe('/test/file.txt');
    });
  });

  describe('文件写入', () => {
    it('应该成功写入文件内容', async () => {
      mockFs.writeFile.mockResolvedValueOnce(undefined);
      mockFs.mkdir.mockResolvedValueOnce(undefined);

      const result = await fileService.writeFile('/test/file.txt', 'Hello, World!');

      expect(result.success).toBe(true);
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        '/test/file.txt',
        'Hello, World!',
        expect.any(Object)
      );
    });

    it('应该支持创建目录', async () => {
      mockFs.mkdir.mockResolvedValueOnce(undefined);
      mockFs.writeFile.mockResolvedValueOnce(undefined);

      const result = await fileService.writeFile('/new/dir/file.txt', 'content', {
        createDir: true,
      });

      expect(result.success).toBe(true);
      expect(mockFs.mkdir).toHaveBeenCalled();
    });

    it('应该支持备份现有文件', async () => {
      mockFs.writeFile.mockResolvedValueOnce(undefined);
      mockFs.copyFile.mockResolvedValueOnce(undefined);
      mockFs.access.mockResolvedValueOnce(undefined); // 文件存在

      const result = await fileService.writeFile('/test/file.txt', 'new content', {
        backup: true,
      });

      expect(result.success).toBe(true);
    });

    it('应该处理写入权限错误', async () => {
      const error = new Error('EACCES: permission denied');
      (error as any).code = 'EACCES';
      mockFs.writeFile.mockRejectedValueOnce(error);

      const result = await fileService.writeFile('/readonly/file.txt', 'content');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.toLowerCase()).toContain('permission');
      }
    });
  });

  describe('文件删除', () => {
    it('应该成功删除文件', async () => {
      mockFs.unlink.mockResolvedValueOnce(undefined);

      const result = await fileService.deleteFile('/test/file.txt');

      expect(result.success).toBe(true);
      expect(mockFs.unlink).toHaveBeenCalledWith('/test/file.txt');
    });

    it('应该成功删除目录', async () => {
      mockFs.rm.mockResolvedValueOnce(undefined);

      const result = await fileService.deleteFile('/test/dir', { recursive: true });

      expect(result.success).toBe(true);
      expect(mockFs.rm).toHaveBeenCalledWith('/test/dir', { recursive: true, force: true });
    });
  });

  describe('文件复制', () => {
    it('应该成功复制文件', async () => {
      mockFs.copyFile.mockResolvedValueOnce(undefined);
      mockFs.mkdir.mockResolvedValueOnce(undefined);

      const result = await fileService.copyFile('/src/file.txt', '/dest/file.txt');

      expect(result.success).toBe(true);
      expect(mockFs.copyFile).toHaveBeenCalledWith('/src/file.txt', '/dest/file.txt');
    });
  });

  describe('文件移动', () => {
    it('应该成功移动文件', async () => {
      mockFs.rename.mockResolvedValueOnce(undefined);

      const result = await fileService.moveFile('/src/file.txt', '/dest/file.txt');

      expect(result.success).toBe(true);
      expect(mockFs.rename).toHaveBeenCalledWith('/src/file.txt', '/dest/file.txt');
    });
  });

  describe('文件信息', () => {
    it('应该返回正确的文件信息', async () => {
      mockFs.stat.mockResolvedValueOnce({
        isFile: () => true,
        isDirectory: () => false,
        size: 1024,
        birthtime: new Date('2024-01-01'),
        mtime: new Date('2024-01-02'),
        mode: 0o644,
      } as any);

      const result = await fileService.getFileInfo('/test/file.txt');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.exists).toBe(true);
        expect(result.data.isFile).toBe(true);
        expect(result.data.size).toBe(1024);
      }
    });

    it('应该处理文件不存在', async () => {
      const error = new Error('ENOENT');
      (error as any).code = 'ENOENT';
      mockFs.stat.mockRejectedValueOnce(error);

      const result = await fileService.getFileInfo('/nonexistent.txt');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.exists).toBe(false);
      }
    });
  });

  describe('目录列表', () => {
    it('应该列出目录内容', async () => {
      mockFs.readdir.mockResolvedValueOnce([
        { name: 'file1.txt', isFile: () => true, isDirectory: () => false },
        { name: 'subdir', isFile: () => false, isDirectory: () => true },
      ] as any);

      const result = await fileService.listDir('/test/dir');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(2);
      }
    });

    it('应该支持递归列出', async () => {
      mockFs.readdir
        .mockResolvedValueOnce([
          { name: 'file1.txt', isFile: () => true, isDirectory: () => false },
          { name: 'subdir', isFile: () => false, isDirectory: () => true },
        ] as any)
        .mockResolvedValueOnce([
          { name: 'file2.txt', isFile: () => true, isDirectory: () => false },
        ] as any);

      const result = await fileService.listDir('/test/dir', { recursive: true });

      expect(result.success).toBe(true);
    });
  });

  describe('文件搜索', () => {
    it('应该找到匹配的内容', async () => {
      mockFs.readdir.mockResolvedValueOnce([
        { name: 'file1.txt', isFile: () => true, isDirectory: () => false },
      ] as any);
      mockFs.readFile.mockResolvedValueOnce('Hello World\nTest Hello');

      const result = await fileService.search({
        pattern: 'Hello',
        path: '/test',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeGreaterThan(0);
      }
    });

    it('应该支持忽略大小写', async () => {
      mockFs.readdir.mockResolvedValueOnce([
        { name: 'file1.txt', isFile: () => true, isDirectory: () => false },
      ] as any);
      mockFs.readFile.mockResolvedValueOnce('HELLO world');

      const result = await fileService.search({
        pattern: 'hello',
        path: '/test',
        ignoreCase: true,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeGreaterThan(0);
      }
    });
  });

  describe('批量操作', () => {
    it('应该执行批量写入', async () => {
      mockFs.writeFile.mockResolvedValue(undefined);
      mockFs.mkdir.mockResolvedValue(undefined);

      const files = [
        { path: '/test/file1.txt', content: 'content1' },
        { path: '/test/file2.txt', content: 'content2' },
      ];

      const result = await fileService.writeFiles(files);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.successful).toBe(2);
        expect(result.data.failed).toBe(0);
      }
    });

    it('应该处理部分失败', async () => {
      mockFs.writeFile
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('write error'));

      const files = [
        { path: '/test/file1.txt', content: 'content1' },
        { path: '/test/file2.txt', content: 'content2' },
      ];

      const result = await fileService.writeFiles(files);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.successful).toBe(1);
        expect(result.data.failed).toBe(1);
      }
    });
  });

  describe('操作历史', () => {
    it('应该记录所有操作', async () => {
      mockFs.readFile.mockResolvedValue('content');
      mockFs.writeFile.mockResolvedValue(undefined);

      await fileService.readFile('/test/file.txt');
      await fileService.writeFile('/test/file.txt', 'new content');

      const history = fileService.getOperationHistory();
      expect(history.length).toBe(2);
    });

    it('应该能够清除历史', async () => {
      mockFs.readFile.mockResolvedValue('content');
      await fileService.readFile('/test/file.txt');

      fileService.clearHistory();
      expect(fileService.getOperationHistory().length).toBe(0);
    });
  });

  describe('统计信息', () => {
    it('应该返回正确的统计', async () => {
      mockFs.readFile.mockResolvedValue('content');
      mockFs.writeFile.mockResolvedValue(undefined);

      await fileService.readFile('/test/file.txt');
      await fileService.writeFile('/test/file.txt', 'content');

      const stats = fileService.getStats();
      expect(stats.totalOperations).toBe(2);
      expect(stats.successful).toBe(2);
    });
  });
});