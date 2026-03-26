/**
 * Logger 单元测试
 */

import { Logger, createLogger, LogLevel } from '../../src/utils/logger';

// Mock console methods
const originalConsole = {
  debug: console.debug,
  info: console.info,
  warn: console.warn,
  error: console.error,
};

describe('Logger', () => {
  let logger: Logger;
  let mockConsole: {
    debug: jest.Mock;
    info: jest.Mock;
    warn: jest.Mock;
    error: jest.Mock;
  };

  beforeEach(() => {
    // Setup mocks
    mockConsole = {
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };

    console.debug = mockConsole.debug;
    console.info = mockConsole.info;
    console.warn = mockConsole.warn;
    console.error = mockConsole.error;

    // Create logger with debug level to capture all logs
    logger = createLogger('test-module', { level: 'debug', colorize: false });
  });

  afterEach(() => {
    // Restore console
    console.debug = originalConsole.debug;
    console.info = originalConsole.info;
    console.warn = originalConsole.warn;
    console.error = originalConsole.error;
  });

  describe('基础日志功能', () => {
    it('应该输出 debug 级别日志', () => {
      logger.debug('test debug message');

      expect(mockConsole.debug).toHaveBeenCalledTimes(1);
      const output = mockConsole.debug.mock.calls[0][0];
      expect(output).toContain('DEBUG');
      expect(output).toContain('test debug message');
      expect(output).toContain('[test-module]');
    });

    it('应该输出 info 级别日志', () => {
      logger.info('test info message');

      expect(mockConsole.info).toHaveBeenCalledTimes(1);
      const output = mockConsole.info.mock.calls[0][0];
      expect(output).toContain('INFO');
      expect(output).toContain('test info message');
    });

    it('应该输出 warn 级别日志', () => {
      logger.warn('test warn message');

      expect(mockConsole.warn).toHaveBeenCalledTimes(1);
      const output = mockConsole.warn.mock.calls[0][0];
      expect(output).toContain('WARN');
      expect(output).toContain('test warn message');
    });

    it('应该输出 error 级别日志', () => {
      logger.error('test error message');

      expect(mockConsole.error).toHaveBeenCalledTimes(1);
      const output = mockConsole.error.mock.calls[0][0];
      expect(output).toContain('ERROR');
      expect(output).toContain('test error message');
    });
  });

  describe('日志级别过滤', () => {
    it('info 级别应该过滤 debug 日志', () => {
      const infoLogger = createLogger('info-test', { level: 'info', colorize: false });

      infoLogger.debug('should be filtered');
      infoLogger.info('should appear');

      expect(mockConsole.debug).not.toHaveBeenCalled();
      expect(mockConsole.info).toHaveBeenCalledTimes(1);
    });

    it('warn 级别应该过滤 debug 和 info 日志', () => {
      const warnLogger = createLogger('warn-test', { level: 'warn', colorize: false });

      warnLogger.debug('should be filtered');
      warnLogger.info('should be filtered');
      warnLogger.warn('should appear');

      expect(mockConsole.debug).not.toHaveBeenCalled();
      expect(mockConsole.info).not.toHaveBeenCalled();
      expect(mockConsole.warn).toHaveBeenCalledTimes(1);
    });

    it('silent 级别应该过滤所有日志', () => {
      const silentLogger = createLogger('silent-test', { level: 'silent', colorize: false });

      silentLogger.debug('should be filtered');
      silentLogger.info('should be filtered');
      silentLogger.warn('should be filtered');
      silentLogger.error('should be filtered');

      expect(mockConsole.debug).not.toHaveBeenCalled();
      expect(mockConsole.info).not.toHaveBeenCalled();
      expect(mockConsole.warn).not.toHaveBeenCalled();
      expect(mockConsole.error).not.toHaveBeenCalled();
    });
  });

  describe('上下文信息', () => {
    it('应该包含模块名', () => {
      logger.info('message with module');

      const output = mockConsole.info.mock.calls[0][0];
      expect(output).toContain('[test-module]');
    });

    it('应该包含额外上下文', () => {
      logger.info('message with context', { userId: 'user-123', action: 'login' });

      const output = mockConsole.info.mock.calls[0][0];
      expect(output).toContain('userId=user-123');
      expect(output).toContain('action=login');
    });

    it('应该包含 traceId', () => {
      logger.setTraceId('trace-abc-123');
      logger.info('message with trace');

      const output = mockConsole.info.mock.calls[0][0];
      expect(output).toContain('traceId=trace-abc-123');
    });
  });

  describe('错误日志', () => {
    it('应该输出错误信息和堆栈', () => {
      const error = new Error('Test error');
      logger.error('An error occurred', error);

      const output = mockConsole.error.mock.calls[0][0];
      expect(output).toContain('An error occurred');
      expect(output).toContain('Error: Test error');
    });

    it('应该处理非 Error 对象', () => {
      logger.error('String error', 'simple error string');

      const output = mockConsole.error.mock.calls[0][0];
      expect(output).toContain('String error');
    });
  });

  describe('计时功能', () => {
    it('应该测量同步函数执行时间', () => {
      const result = logger.time('sync operation', () => {
        return 42;
      });

      expect(result).toBe(42);
      expect(mockConsole.debug).toHaveBeenCalledTimes(2);

      const startLog = mockConsole.debug.mock.calls[0][0];
      const endLog = mockConsole.debug.mock.calls[1][0];

      expect(startLog).toContain('[START]');
      expect(endLog).toContain('[END]');
      expect(endLog).toContain('duration=');
    });

    it('应该测量异步函数执行时间', async () => {
      const result = await logger.time('async operation', async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
        return 'async result';
      });

      expect(result).toBe('async result');
      expect(mockConsole.debug).toHaveBeenCalledTimes(2);

      const endLog = mockConsole.debug.mock.calls[1][0];
      expect(endLog).toContain('[END]');
    });

    it('应该记录异步函数错误', async () => {
      await expect(
        logger.time('failing operation', async () => {
          throw new Error('Async error');
        })
      ).rejects.toThrow('Async error');

      const failedLog = mockConsole.error.mock.calls[0][0];
      expect(failedLog).toContain('[FAILED]');
    });
  });

  describe('方法调用记录', () => {
    it('应该记录方法开始和结束', () => {
      const tracker = logger.method('testMethod', { arg1: 'value1' });
      tracker.end({ result: 'success' });

      expect(mockConsole.debug).toHaveBeenCalledTimes(2);

      const startLog = mockConsole.debug.mock.calls[0][0];
      const endLog = mockConsole.debug.mock.calls[1][0];

      expect(startLog).toContain('→ testMethod');
      expect(startLog).toContain('arg1');
      expect(endLog).toContain('← testMethod');
    });

    it('应该记录方法错误', () => {
      const tracker = logger.method('failingMethod');
      tracker.error(new Error('Method failed'));

      expect(mockConsole.error).toHaveBeenCalledTimes(1);
      const errorLog = mockConsole.error.mock.calls[0][0];
      expect(errorLog).toContain('✗ failingMethod');
    });
  });

  describe('子 Logger', () => {
    it('应该创建带有子模块名的 Logger', () => {
      const childLogger = logger.child('submodule');

      childLogger.info('child message');

      const output = mockConsole.info.mock.calls[0][0];
      expect(output).toContain('[test-module:submodule]');
    });

    it('子 Logger 应该继承 traceId', () => {
      logger.setTraceId('parent-trace');
      const childLogger = logger.child('sub');

      childLogger.info('child with trace');

      const output = mockConsole.info.mock.calls[0][0];
      expect(output).toContain('traceId=parent-trace');
    });
  });

  describe('时间戳', () => {
    it('应该包含有效的 ISO 时间戳', () => {
      logger.info('message with timestamp');

      const output = mockConsole.info.mock.calls[0][0];
      const timestampMatch = output.match(/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)/);

      expect(timestampMatch).toBeTruthy();
      expect(() => new Date(timestampMatch![1])).not.toThrow();
    });
  });
});