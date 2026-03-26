/**
 * Agent 工作流集成测试
 *
 * 测试 Orchestrator → Builder → Verifier → Healer 协作流程
 */

describe('Agent Workflow Integration', () => {
  describe('工作流初始化', () => {
    it('应该创建完整的工作流实例', () => {
      const { createWorkflowService } = require('../../src/services/workflow.service');
      const workflow = createWorkflowService();

      expect(workflow).toBeDefined();
    });
  });

  describe('Builder-Verifier 集成', () => {
    it('应该构建并验证代码', async () => {
      const { createWorkflowService } = require('../../src/services/workflow.service');
      const workflow = createWorkflowService();

      const result = await workflow.executeBuildVerify({
        requirement: 'Create a hello world function',
        language: 'typescript',
      });

      expect(result).toBeDefined();
      expect(result.buildResult).toBeDefined();
      expect(result.verifyResult).toBeDefined();
    });
  });
});