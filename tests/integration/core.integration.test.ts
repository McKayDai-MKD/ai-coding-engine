/**
 * Core 模块集成测试
 *
 * 测试 SessionManager, StateMachine, ContextManager 协作
 */

describe('Core Integration', () => {
  describe('Session-State 集成', () => {
    it('应该创建会话并管理状态', async () => {
      const { createSessionManager } = require('../../src/core/session-manager');
      const { createStateMachine } = require('../../src/core/state-machine');

      const sessionManager = createSessionManager();
      const stateMachine = createStateMachine();

      // 定义状态转换
      stateMachine.defineTransitions({
        idle: ['created'],
        created: ['running'],
        running: ['completed', 'failed'],
      });

      // 创建会话
      const session = await sessionManager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      // 状态转换
      stateMachine.transition('created');
      stateMachine.transition('running');
      stateMachine.transition('completed');

      // 更新会话状态
      await sessionManager.updateStatus(session.id, 'completed');

      const updatedSession = await sessionManager.getSession(session.id);
      expect(updatedSession.status).toBe('completed');
      expect(stateMachine.getCurrentState()).toBe('completed');
    });
  });

  describe('Session-Context 集成', () => {
    it('应该为会话管理上下文', async () => {
      const { createSessionManager } = require('../../src/core/session-manager');
      const { createContextManager } = require('../../src/core/context-manager');

      const sessionManager = createSessionManager();
      const contextManager = createContextManager();

      // 创建会话
      const session = await sessionManager.createSession({
        agentType: 'builder',
        taskId: 'task-1',
      });

      // 设置上下文
      contextManager.set('sessionId', session.id);
      contextManager.set('taskData', { priority: 'high', deadline: '2024-12-31' });

      // 验证上下文
      expect(contextManager.get('sessionId')).toBe(session.id);
      expect(contextManager.get('taskData').priority).toBe('high');
    });
  });

  describe('Orchestrator-Session-State 集成', () => {
    it('应该协调 Orchestrator 与会话管理', async () => {
      const { createOrchestrator } = require('../../src/core/orchestrator');
      const { createSessionManager } = require('../../src/core/session-manager');
      const { createStateMachine } = require('../../src/core/state-machine');

      const orchestrator = createOrchestrator();
      const sessionManager = createSessionManager();
      const stateMachine = createStateMachine();

      // 注册服务
      orchestrator.registerService('sessionManager', sessionManager);
      orchestrator.registerService('stateMachine', stateMachine);

      // 验证服务注册
      expect(orchestrator.getService('sessionManager')).toBe(sessionManager);
      expect(orchestrator.getService('stateMachine')).toBe(stateMachine);

      // 执行决策
      const decision = await orchestrator.decide({
        hasPendingTasks: true,
        currentTask: null,
        systemHealth: 100,
      });

      expect(decision.action).toBe('start_task');
    });
  });
});