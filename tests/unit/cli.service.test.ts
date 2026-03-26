/**
 * CLI 服务单元测试
 *
 * TDD: 先定义测试，再实现功能
 */

describe('CLIService', () => {
  let cliService: any;
  let mockRuntime: any;

  beforeEach(() => {
    jest.resetModules();

    // 创建 mock runtime
    mockRuntime = {
      createSession: jest.fn().mockReturnValue({
        sessionId: 'session-test',
        agentType: 'builder',
        taskId: null,
        input: {},
        startTime: new Date().toISOString(),
        status: 'idle',
      }),
      getSession: jest.fn(),
      execute: jest.fn().mockResolvedValue({
        success: true,
        sessionId: 'session-test',
        steps: [],
        duration: 100,
      }),
      getStats: jest.fn().mockReturnValue({
        totalSessions: 1,
        successfulSessions: 1,
        failedSessions: 0,
      }),
      getHistory: jest.fn().mockReturnValue([]),
    };

    // 创建 CLI 服务
    const { createCLIService } = require('../../src/services/cli.service');
    cliService = createCLIService({
      runtime: mockRuntime,
      enableColors: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('命令解析', () => {
    it('应该解析 run 命令', () => {
      const result = cliService.parseCommand('run --agent builder --task "create login"');

      expect(result.command).toBe('run');
      expect(result.options.agentType).toBe('builder');
      expect(result.options.task).toBe('create login');
    });

    it('应该解析 status 命令', () => {
      const result = cliService.parseCommand('status');

      expect(result.command).toBe('status');
    });

    it('应该解析 help 命令', () => {
      const result = cliService.parseCommand('help');

      expect(result.command).toBe('help');
    });

    it('应该解析 exit 命令', () => {
      const result = cliService.parseCommand('exit');

      expect(result.command).toBe('exit');
    });

    it('应该处理未知命令', () => {
      const result = cliService.parseCommand('unknown-command');

      expect(result.command).toBe('help');
    });

    it('应该解析简写选项', () => {
      const result = cliService.parseCommand('run -a builder -t "test task"');

      expect(result.command).toBe('run');
      expect(result.options.agentType).toBe('builder');
      expect(result.options.task).toBe('test task');
    });

    it('应该解析文件选项', () => {
      const result = cliService.parseCommand('run -i input.txt -o output.txt');

      expect(result.options.inputFile).toBe('input.txt');
      expect(result.options.outputFile).toBe('output.txt');
    });
  });

  describe('命令执行', () => {
    it('应该执行 run 命令', async () => {
      const result = await cliService.executeCommand('run --agent builder --task "test"');

      expect(result.success).toBe(true);
      expect(mockRuntime.createSession).toHaveBeenCalled();
      expect(mockRuntime.execute).toHaveBeenCalled();
    });

    it('应该执行 status 命令', async () => {
      const result = await cliService.executeCommand('status');

      expect(result.success).toBe(true);
      expect(mockRuntime.getStats).toHaveBeenCalled();
    });

    it('应该执行 help 命令', async () => {
      const result = await cliService.executeCommand('help');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Available commands');
    });

    it('应该执行 history 命令', async () => {
      const result = await cliService.executeCommand('history');

      expect(result.success).toBe(true);
      expect(mockRuntime.getHistory).toHaveBeenCalled();
    });

    it('应该处理 run 命令缺少参数', async () => {
      const result = await cliService.executeCommand('run');

      expect(result.success).toBe(false);
      expect(result.error).toContain('agent');
    });
  });

  describe('帮助信息', () => {
    it('应该返回完整帮助信息', () => {
      const help = cliService.getHelp();

      expect(help).toContain('run');
      expect(help).toContain('status');
      expect(help).toContain('help');
      expect(help).toContain('exit');
    });

    it('应该返回特定命令的帮助', () => {
      const help = cliService.getHelp('run');

      expect(help).toContain('run');
      expect(help).toContain('--agent');
      expect(help).toContain('--task');
    });
  });

  describe('命令历史', () => {
    it('应该记录命令历史', async () => {
      await cliService.executeCommand('status');
      await cliService.executeCommand('help');

      const history = cliService.getCommandHistory();
      expect(history.length).toBe(2);
      expect(history[0].command).toBe('status');
      expect(history[1].command).toBe('help');
    });

    it('应该清除命令历史', async () => {
      await cliService.executeCommand('status');
      cliService.clearCommandHistory();

      const history = cliService.getCommandHistory();
      expect(history.length).toBe(0);
    });
  });

  describe('格式化输出', () => {
    it('应该格式化成功结果', () => {
      const result = cliService.formatResult({
        success: true,
        message: 'Operation completed',
        data: { count: 5 },
      });

      expect(result).toContain('completed');
      expect(result).toContain('count');
    });

    it('应该格式化错误结果', () => {
      const result = cliService.formatResult({
        success: false,
        error: 'Something went wrong',
      });

      expect(result).toContain('Error');
      expect(result).toContain('wrong');
    });

    it('应该格式化状态信息', () => {
      const result = cliService.formatStatus({
        totalSessions: 10,
        successfulSessions: 8,
        failedSessions: 2,
        averageDuration: 1500,
      });

      expect(result).toContain('10');
      expect(result).toContain('8');
      expect(result).toContain('2');
    });
  });

  describe('交互模式', () => {
    it('应该支持启动交互模式', () => {
      const started = cliService.startInteractive();
      expect(started).toBe(true);
    });

    it('应该支持停止交互模式', () => {
      cliService.startInteractive();
      const stopped = cliService.stopInteractive();
      expect(stopped).toBe(true);
    });
  });
});