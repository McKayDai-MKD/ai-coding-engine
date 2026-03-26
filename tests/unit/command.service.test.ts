/**
 * 命令执行服务单元测试
 *
 * TDD: 先定义测试，再实现功能
 */

import { spawn, ChildProcess } from 'child_process';

// Mock child_process
jest.mock('child_process', () => ({
  spawn: jest.fn(),
}));

describe('CommandService', () => {
  let commandService: any;
  let mockSpawn: jest.MockedFunction<typeof spawn>;

  beforeEach(() => {
    jest.resetModules();

    // 获取 mock
    mockSpawn = require('child_process').spawn as jest.MockedFunction<typeof spawn>;

    // 创建服务实例
    const { createCommandService } = require('../../src/services/command.service');
    commandService = createCommandService({
      enableLogging: false,
      defaultTimeout: 30000,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('基础命令执行', () => {
    it('应该成功执行命令并返回输出', async () => {
      // 模拟成功进程
      const mockProcess = createMockProcess({
        pid: 1234,
        stdout: 'Hello, World!',
        stderr: '',
        exitCode: 0,
      });
      mockSpawn.mockReturnValue(mockProcess);

      const result = await commandService.execute('echo "Hello, World!"');

      expect(result.success).toBe(true);
      expect(result.stdout).toBe('Hello, World!');
      expect(result.exitCode).toBe(0);
    });

    it('应该正确处理命令失败', async () => {
      const mockProcess = createMockProcess({
        pid: 1235,
        stdout: '',
        stderr: 'Error: Command failed',
        exitCode: 1,
      });
      mockSpawn.mockReturnValue(mockProcess);

      const result = await commandService.execute('exit 1');

      expect(result.success).toBe(false);
      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain('Error');
    });

    it('应该支持指定工作目录', async () => {
      const mockProcess = createMockProcess({
        pid: 1236,
        stdout: '/tmp',
        stderr: '',
        exitCode: 0,
      });
      mockSpawn.mockReturnValue(mockProcess);

      await commandService.execute('pwd', [], { cwd: '/tmp' });

      expect(mockSpawn).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Array),
        expect.objectContaining({ cwd: '/tmp' })
      );
    });

    it('应该支持环境变量', async () => {
      const mockProcess = createMockProcess({
        pid: 1237,
        stdout: 'test-value',
        stderr: '',
        exitCode: 0,
      });
      mockSpawn.mockReturnValue(mockProcess);

      await commandService.execute('echo $TEST', [], {
        env: { TEST: 'test-value' },
      });

      expect(mockSpawn).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Array),
        expect.objectContaining({
          env: expect.objectContaining({ TEST: 'test-value' }),
        })
      );
    });
  });

  describe('超时处理', () => {
    it('应该在超时后终止命令', async () => {
      const mockProcess = createMockProcess({
        pid: 1238,
        stdout: '',
        stderr: '',
        exitCode: null,
        hang: true,
      });
      mockSpawn.mockReturnValue(mockProcess as any);

      // 使用较短的超时时间进行测试
      const result = await commandService.execute('sleep 100', [], { timeout: 50 });

      expect(result.success).toBe(false);
      expect(result.timedOut).toBe(true);
      expect(mockProcess.kill).toHaveBeenCalled();
    });

    it('应该使用默认超时时间', async () => {
      const service = require('../../src/services/command.service').createCommandService({
        enableLogging: false,
        defaultTimeout: 5000,
      });

      const mockProcess = createMockProcess({
        pid: 1239,
        stdout: 'done',
        stderr: '',
        exitCode: 0,
      });
      mockSpawn.mockReturnValue(mockProcess);

      await service.execute('echo test');

      // 验证 spawn 调用成功
      expect(mockSpawn).toHaveBeenCalled();
    });
  });

  describe('输入处理', () => {
    it('应该支持向 stdin 写入', async () => {
      const mockStdin = {
        write: jest.fn(),
        end: jest.fn(),
      };
      const mockProcess = createMockProcess({
        pid: 1240,
        stdout: 'processed input',
        stderr: '',
        exitCode: 0,
        stdin: mockStdin,
      });
      mockSpawn.mockReturnValue(mockProcess);

      const result = await commandService.execute('cat', [], { input: 'test input' });

      expect(mockStdin.write).toHaveBeenCalledWith('test input');
      expect(result.success).toBe(true);
    });
  });

  describe('命令参数', () => {
    it('应该正确处理带参数的命令', async () => {
      const mockProcess = createMockProcess({
        pid: 1241,
        stdout: 'file1.txt\nfile2.txt',
        stderr: '',
        exitCode: 0,
      });
      mockSpawn.mockReturnValue(mockProcess);

      const result = await commandService.execute('ls', ['-la', '/tmp']);

      expect(result.success).toBe(true);
      expect(mockSpawn).toHaveBeenCalledWith('ls', ['-la', '/tmp'], expect.any(Object));
    });

    it('应该处理带空格的参数', async () => {
      const mockProcess = createMockProcess({
        pid: 1242,
        stdout: 'file with spaces.txt',
        stderr: '',
        exitCode: 0,
      });
      mockSpawn.mockReturnValue(mockProcess);

      const result = await commandService.execute('ls', ['file with spaces.txt']);

      expect(result.success).toBe(true);
    });
  });

  describe('错误处理', () => {
    it('应该处理命令不存在错误', async () => {
      const mockProcess = createMockProcess({
        pid: 1243,
        stdout: '',
        stderr: 'command not found: nonexistent',
        exitCode: 127,
      });
      mockSpawn.mockReturnValue(mockProcess);

      const result = await commandService.execute('nonexistent-command');

      expect(result.success).toBe(false);
      expect(result.exitCode).toBe(127);
    });

    it('应该处理权限错误', async () => {
      const mockProcess = createMockProcess({
        pid: 1244,
        stdout: '',
        stderr: 'Permission denied',
        exitCode: 126,
      });
      mockSpawn.mockReturnValue(mockProcess);

      const result = await commandService.execute('./protected-script.sh');

      expect(result.success).toBe(false);
      expect(result.stderr).toContain('Permission denied');
    });
  });

  describe('执行历史', () => {
    it('应该记录命令执行历史', async () => {
      const mockProcess = createMockProcess({
        pid: 1245,
        stdout: 'output',
        stderr: '',
        exitCode: 0,
      });
      mockSpawn.mockReturnValue(mockProcess);

      await commandService.execute('echo test');

      const history = commandService.getHistory();
      expect(history.length).toBe(1);
      expect(history[0].command).toBe('echo test');
    });

    it('应该能够清除历史', async () => {
      const mockProcess = createMockProcess({
        pid: 1246,
        stdout: 'output',
        stderr: '',
        exitCode: 0,
      });
      mockSpawn.mockReturnValue(mockProcess);

      await commandService.execute('echo test');
      commandService.clearHistory();

      expect(commandService.getHistory().length).toBe(0);
    });
  });

  describe('统计信息', () => {
    it('应该返回正确的统计', async () => {
      const successProcess = createMockProcess({
        pid: 1247,
        stdout: 'ok',
        stderr: '',
        exitCode: 0,
      });
      const failProcess = createMockProcess({
        pid: 1248,
        stdout: '',
        stderr: 'error',
        exitCode: 1,
      });

      mockSpawn
        .mockReturnValueOnce(successProcess)
        .mockReturnValueOnce(failProcess);

      await commandService.execute('echo ok');
      await commandService.execute('exit 1');

      const stats = commandService.getStats();
      expect(stats.totalCommands).toBe(2);
      expect(stats.successful).toBe(1);
      expect(stats.failed).toBe(1);
    });
  });
});

/**
 * 创建模拟进程
 */
function createMockProcess(options: {
  pid: number;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  hang?: boolean;
  stdin?: { write: jest.Mock; end: jest.Mock };
}): ChildProcess {
  // 存储事件监听器
  const listeners: Record<string, Array<(arg?: any) => void>> = {
    close: [],
    error: [],
  };

  const stdoutHandler = {
    on: (event: string, callback: (data: Buffer) => void) => {
      if (event === 'data' && options.stdout) {
        setTimeout(() => callback(Buffer.from(options.stdout)), 0);
      }
    },
  };

  const stderrHandler = {
    on: (event: string, callback: (data: Buffer) => void) => {
      if (event === 'data' && options.stderr) {
        setTimeout(() => callback(Buffer.from(options.stderr)), 0);
      }
    },
  };

  const processObj = {
    pid: options.pid,
    stdin: options.stdin || { write: jest.fn(), end: jest.fn() },
    stdout: stdoutHandler,
    stderr: stderrHandler,
    on: (event: string, callback: (code: number | null) => void) => {
      if (listeners[event]) {
        listeners[event].push(callback);
      }
      // 非挂起情况下，立即触发 close 事件
      if (event === 'close' && !options.hang) {
        setTimeout(() => callback(options.exitCode), 10);
      }
    },
    kill: jest.fn(() => {
      // 当 kill 被调用时，触发 close 事件
      setTimeout(() => {
        listeners.close.forEach(cb => cb(-1));
      }, 5);
      return true;
    }),
    disconnected: false,
    killed: false,
    spawnargs: [],
    spawnfile: '',
    stdio: [null, null, null, null, null] as any,
  };

  return processObj as unknown as ChildProcess;
}