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

  describe('部署操作', () => {
    it('应该部署到指定环境', async () => {
      const { createDeployerAgent } = require('../../src/agents/deployer.agent');
      const deployer = createDeployerAgent();

      const result = await deployer.deploy({
        environment: 'staging',
        version: '1.0.0',
      });

      expect(result.success).toBe(true);
      expect(result.environment).toBe('staging');
      expect(result.version).toBe('1.0.0');
    });

    it('应该验证环境配置', async () => {
      const { createDeployerAgent } = require('../../src/agents/deployer.agent');
      const deployer = createDeployerAgent();

      const validation = await deployer.validateEnvironment('production');

      expect(validation).toBeDefined();
      expect(validation.valid).toBeDefined();
    });
  });

  describe('回滚操作', () => {
    it('应该回滚到指定版本', async () => {
      const { createDeployerAgent } = require('../../src/agents/deployer.agent');
      const deployer = createDeployerAgent();

      const result = await deployer.rollback({
        environment: 'production',
        version: '0.9.0',
      });

      expect(result.success).toBe(true);
      expect(result.version).toBe('0.9.0');
    });
  });

  describe('部署历史', () => {
    it('应该获取部署历史', async () => {
      const { createDeployerAgent } = require('../../src/agents/deployer.agent');
      const deployer = createDeployerAgent();

      // 先部署
      await deployer.deploy({ environment: 'staging', version: '1.0.0' });

      const history = await deployer.getHistory('staging');

      expect(history).toBeDefined();
      expect(history.length).toBeGreaterThan(0);
    });
  });

  describe('部署状态', () => {
    it('应该检查部署状态', async () => {
      const { createDeployerAgent } = require('../../src/agents/deployer.agent');
      const deployer = createDeployerAgent();

      const status = await deployer.getStatus('staging');

      expect(status).toBeDefined();
      expect(status.environment).toBe('staging');
    });
  });
});