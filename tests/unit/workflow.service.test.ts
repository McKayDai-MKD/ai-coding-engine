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
  });
});