/**
 * DeployerAgent 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('DeployerAgent', () => {
  describe('实例创建', () => {
    it('应该创建 DeployerAgent 实例', () => {
      const { createDeployerAgent } = require('../../src/agents/deployer.agent');
      const deployer = createDeployerAgent();

      expect(deployer).toBeDefined();
    });
  });
});