/**
 * Agent 工作流编排服务测试
 *
 * 严格 TDD：一次一个测试
 */

describe('WorkflowService', () => {
  describe('实例创建', () => {
    it('应该创建工作流服务实例', () => {
      const { createWorkflowService } = require('../../src/services/workflow.service');
      const workflow = createWorkflowService();

      expect(workflow).toBeDefined();
    });

    it('应该接收 agents 配置', () => {
      const { createWorkflowService } = require('../../src/services/workflow.service');

      const mockOrchestrator = { makeDecision: jest.fn() };
      const mockBuilder = { build: jest.fn() };
      const mockVerifier = { verify: jest.fn() };
      const mockHealer = { fix: jest.fn() };

      const workflow = createWorkflowService({
        orchestrator: mockOrchestrator,
        builder: mockBuilder,
        verifier: mockVerifier,
        healer: mockHealer,
      });

      expect(workflow).toBeDefined();
    });
  });

  describe('工作流执行', () => {
    it('应该执行简单工作流', async () => {
      const { createWorkflowService } = require('../../src/services/workflow.service');

      const mockOrchestrator = {
        makeDecision: jest.fn().mockResolvedValue({
          type: 'route_task',
          agent: 'builder',
          confidence: 0.9,
        }),
      };
      const mockBuilder = {
        build: jest.fn().mockResolvedValue({
          success: true,
          files: [{ path: '/src/test.ts', content: 'code' }],
        }),
      };
      const mockVerifier = {
        verify: jest.fn().mockResolvedValue({
          success: true,
          checks: [],
          issues: [],
        }),
      };
      const mockHealer = {
        fix: jest.fn().mockResolvedValue({ success: true }),
      };

      const workflow = createWorkflowService({
        orchestrator: mockOrchestrator,
        builder: mockBuilder,
        verifier: mockVerifier,
        healer: mockHealer,
      });

      const result = await workflow.execute({
        task: '创建登录功能',
      });

      expect(result.success).toBe(true);
    });

    it('应该调用 orchestrator 进行决策', async () => {
      const { createWorkflowService } = require('../../src/services/workflow.service');

      const mockOrchestrator = {
        makeDecision: jest.fn().mockResolvedValue({
          type: 'route_task',
          agent: 'builder',
        }),
      };
      const mockBuilder = {
        build: jest.fn().mockResolvedValue({ success: true, files: [] }),
      };
      const mockVerifier = {
        verify: jest.fn().mockResolvedValue({ success: true }),
      };
      const mockHealer = {
        fix: jest.fn(),
      };

      const workflow = createWorkflowService({
        orchestrator: mockOrchestrator,
        builder: mockBuilder,
        verifier: mockVerifier,
        healer: mockHealer,
      });

      await workflow.execute({ task: '测试任务' });

      expect(mockOrchestrator.makeDecision).toHaveBeenCalled();
    });

    it('应该根据决策调用 builder', async () => {
      const { createWorkflowService } = require('../../src/services/workflow.service');

      const mockOrchestrator = {
        makeDecision: jest.fn().mockResolvedValue({
          type: 'route_task',
          agent: 'builder',
        }),
      };
      const mockBuilder = {
        build: jest.fn().mockResolvedValue({ success: true, files: [] }),
      };
      const mockVerifier = {
        verify: jest.fn().mockResolvedValue({ success: true }),
      };
      const mockHealer = {
        fix: jest.fn(),
      };

      const workflow = createWorkflowService({
        orchestrator: mockOrchestrator,
        builder: mockBuilder,
        verifier: mockVerifier,
        healer: mockHealer,
      });

      await workflow.execute({ task: '创建功能' });

      expect(mockBuilder.build).toHaveBeenCalled();
    });

    it('应该在构建后调用 verifier 验证', async () => {
      const { createWorkflowService } = require('../../src/services/workflow.service');

      const mockOrchestrator = {
        makeDecision: jest.fn().mockResolvedValue({
          type: 'route_task',
          agent: 'builder',
        }),
      };
      const mockBuilder = {
        build: jest.fn().mockResolvedValue({ success: true, files: [] }),
      };
      const mockVerifier = {
        verify: jest.fn().mockResolvedValue({ success: true }),
      };
      const mockHealer = {
        fix: jest.fn(),
      };

      const workflow = createWorkflowService({
        orchestrator: mockOrchestrator,
        builder: mockBuilder,
        verifier: mockVerifier,
        healer: mockHealer,
      });

      await workflow.execute({ task: '创建功能' });

      expect(mockVerifier.verify).toHaveBeenCalled();
    });

    it('应该在验证失败时调用 healer 修复', async () => {
      const { createWorkflowService } = require('../../src/services/workflow.service');

      const mockOrchestrator = {
        makeDecision: jest.fn().mockResolvedValue({
          type: 'route_task',
          agent: 'builder',
        }),
      };
      const mockBuilder = {
        build: jest.fn().mockResolvedValue({ success: true, files: [] }),
      };
      const mockVerifier = {
        verify: jest.fn().mockResolvedValue({
          success: false,
          issues: [{ type: 'error', message: 'Test failed' }],
        }),
      };
      const mockHealer = {
        fix: jest.fn().mockResolvedValue({ success: true }),
      };

      const workflow = createWorkflowService({
        orchestrator: mockOrchestrator,
        builder: mockBuilder,
        verifier: mockVerifier,
        healer: mockHealer,
      });

      await workflow.execute({ task: '创建功能' });

      expect(mockHealer.fix).toHaveBeenCalled();
    });

    it('应该返回完整执行结果', async () => {
      const { createWorkflowService } = require('../../src/services/workflow.service');

      const mockOrchestrator = {
        makeDecision: jest.fn().mockResolvedValue({
          type: 'route_task',
          agent: 'builder',
        }),
      };
      const mockBuilder = {
        build: jest.fn().mockResolvedValue({
          success: true,
          files: [{ path: '/src/test.ts', content: 'code' }],
        }),
      };
      const mockVerifier = {
        verify: jest.fn().mockResolvedValue({ success: true, issues: [] }),
      };
      const mockHealer = {
        fix: jest.fn(),
      };

      const workflow = createWorkflowService({
        orchestrator: mockOrchestrator,
        builder: mockBuilder,
        verifier: mockVerifier,
        healer: mockHealer,
      });

      const result = await workflow.execute({ task: '创建功能' });

      expect(result.success).toBe(true);
      expect(result.steps).toBeDefined();
      expect(result.steps.length).toBeGreaterThan(0);
    });
  });
});