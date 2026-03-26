/**
 * Agent Runtime 服务单元测试
 *
 * TDD: 先定义测试，再实现功能
 */

import { spawn, ChildProcess } from 'child_process';

// Mock dependencies
jest.mock('child_process');
jest.mock('../../src/services/llm.service');
jest.mock('../../src/services/file.service');

describe('AgentRuntime', () => {
  let runtime: any;
  let mockLlmService: any;
  let mockFileService: any;
  let mockCommandService: any;

  beforeEach(() => {
    jest.resetModules();

    // 创建 mock 服务
    mockLlmService = {
      complete: jest.fn().mockResolvedValue({
        success: true,
        data: { content: 'AI response', usage: { totalTokens: 100 } },
      }),
      completeStream: jest.fn(),
      getStats: jest.fn().mockReturnValue({ totalCalls: 0 }),
    };

    mockFileService = {
      readFile: jest.fn().mockResolvedValue({ success: true, data: 'file content' }),
      writeFile: jest.fn().mockResolvedValue({ success: true, data: { path: '/test/file.ts', size: 100 } }),
      getFileInfo: jest.fn().mockResolvedValue({ success: true, data: { exists: true } }),
      getOperationHistory: jest.fn().mockReturnValue([]),
    };

    // 创建 runtime 实例
    const { createAgentRuntime } = require('../../src/services/agent-runtime.service');
    runtime = createAgentRuntime({
      llmService: mockLlmService,
      fileService: mockFileService,
      enableLogging: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('会话管理', () => {
    it('应该创建新的执行会话', () => {
      const session = runtime.createSession({
        agentType: 'builder',
        taskId: 'task-123',
        input: { requirement: '创建用户登录功能' },
      });

      expect(session.sessionId).toBeDefined();
      expect(session.agentType).toBe('builder');
      expect(session.taskId).toBe('task-123');
      expect(session.status).toBe('idle');
    });

    it('应该支持获取现有会话', () => {
      const created = runtime.createSession({
        agentType: 'orchestrator',
        taskId: null,
        input: {},
      });

      const session = runtime.getSession(created.sessionId);
      expect(session).toBeDefined();
      expect(session.sessionId).toBe(created.sessionId);
    });

    it('应该支持删除会话', () => {
      const session = runtime.createSession({
        agentType: 'verifier',
        taskId: 'task-456',
        input: {},
      });

      runtime.deleteSession(session.sessionId);
      expect(runtime.getSession(session.sessionId)).toBeUndefined();
    });

    it('应该列出所有会话', () => {
      runtime.createSession({ agentType: 'builder', taskId: 't1', input: {} });
      runtime.createSession({ agentType: 'verifier', taskId: 't2', input: {} });

      const sessions = runtime.listSessions();
      expect(sessions.length).toBe(2);
    });
  });

  describe('执行流程', () => {
    it('应该执行简单的单步骤任务', async () => {
      const session = runtime.createSession({
        agentType: 'builder',
        taskId: 'task-789',
        input: { requirement: 'test' },
      });

      const result = await runtime.execute(session.sessionId, {
        steps: [
          { action: 'llm', params: { prompt: 'Generate code' } },
        ],
      });

      expect(result.success).toBe(true);
      expect(result.steps.length).toBe(1);
      expect(mockLlmService.complete).toHaveBeenCalled();
    });

    it('应该执行文件操作步骤', async () => {
      const session = runtime.createSession({
        agentType: 'builder',
        taskId: 'task-file',
        input: {},
      });

      const result = await runtime.execute(session.sessionId, {
        steps: [
          { action: 'read', params: { path: '/src/test.ts' } },
          { action: 'write', params: { path: '/src/output.ts', content: 'test' } },
        ],
      });

      expect(result.success).toBe(true);
      expect(mockFileService.readFile).toHaveBeenCalled();
      expect(mockFileService.writeFile).toHaveBeenCalled();
    });

    it('应该正确处理执行失败', async () => {
      // 模拟所有调用都失败
      mockFileService.readFile.mockResolvedValue({ success: false, error: 'File not found' });

      const session = runtime.createSession({
        agentType: 'builder',
        taskId: 'task-fail',
        input: {},
      });

      const result = await runtime.execute(session.sessionId, {
        steps: [
          { action: 'read', params: { path: '/nonexistent.ts' } },
        ],
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });
  });

  describe('事件监听', () => {
    it('应该触发执行事件', async () => {
      const listener = jest.fn();
      runtime.on('step', listener);

      const session = runtime.createSession({
        agentType: 'builder',
        taskId: 'event-test',
        input: {},
      });

      await runtime.execute(session.sessionId, {
        steps: [{ action: 'llm', params: { prompt: 'test' } }],
      });

      expect(listener).toHaveBeenCalled();
    });

    it('应该触发完成事件', async () => {
      const listener = jest.fn();
      runtime.on('complete', listener);

      const session = runtime.createSession({
        agentType: 'builder',
        taskId: 'complete-test',
        input: {},
      });

      await runtime.execute(session.sessionId, {
        steps: [{ action: 'llm', params: { prompt: 'test' } }],
      });

      expect(listener).toHaveBeenCalled();
    });
  });

  describe('重试机制', () => {
    it('应该在失败时重试', async () => {
      mockLlmService.complete
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          success: true,
          data: { content: 'Success after retry' },
        });

      const session = runtime.createSession({
        agentType: 'builder',
        taskId: 'retry-test',
        input: {},
      });

      const result = await runtime.execute(session.sessionId, {
        steps: [{ action: 'llm', params: { prompt: 'test' } }],
        retry: { maxRetries: 2, delay: 10 },
      });

      expect(result.success).toBe(true);
      expect(result.retryCount).toBe(1);
    });

    it('应该在超过最大重试次数后失败', async () => {
      mockLlmService.complete.mockRejectedValue(new Error('Persistent error'));

      const session = runtime.createSession({
        agentType: 'builder',
        taskId: 'max-retry-test',
        input: {},
      });

      const result = await runtime.execute(session.sessionId, {
        steps: [{ action: 'llm', params: { prompt: 'test' } }],
        retry: { maxRetries: 2, delay: 10 },
      });

      expect(result.success).toBe(false);
      expect(result.retryCount).toBe(2);
    });
  });

  describe('统计信息', () => {
    it('应该返回正确的统计', async () => {
      const session1 = runtime.createSession({
        agentType: 'builder',
        taskId: 'stats-1',
        input: {},
      });

      const session2 = runtime.createSession({
        agentType: 'verifier',
        taskId: 'stats-2',
        input: {},
      });

      await runtime.execute(session1.sessionId, {
        steps: [{ action: 'llm', params: { prompt: 'test' } }],
      });

      await runtime.execute(session2.sessionId, {
        steps: [{ action: 'read', params: { path: '/test' } }],
      });

      const stats = runtime.getStats();
      expect(stats.totalSessions).toBe(2);
      expect(stats.totalSteps).toBe(2);
    });
  });

  describe('暂停和恢复', () => {
    it('应该支持暂停执行', async () => {
      const session = runtime.createSession({
        agentType: 'builder',
        taskId: 'pause-test',
        input: {},
      });

      // 启动执行但不等待
      const executePromise = runtime.execute(session.sessionId, {
        steps: [
          { action: 'llm', params: { prompt: 'step1' } },
          { action: 'llm', params: { prompt: 'step2' } },
        ],
      });

      // 立即暂停
      runtime.pause(session.sessionId);

      const result = await executePromise;
      expect(result.status).toBe('paused');
    });
  });
});