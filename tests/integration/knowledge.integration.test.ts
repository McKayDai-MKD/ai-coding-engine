/**
 * Knowledge Service 集成测试
 *
 * 测试知识库服务与其他服务的协作
 */

describe('Knowledge Service Integration', () => {
  describe('知识库与 Git 服务协作', () => {
    it('应该从代码库提取并存储知识', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const { createGitService } = require('../../src/services/git.service');

      const knowledge = createKnowledgeService();
      const git = createGitService();

      // 存储知识
      const storeResult = await knowledge.store({
        title: 'Auth Pattern',
        type: 'pattern',
        content: 'OAuth2 with Google provider',
        tags: ['auth', 'security'],
      });

      expect(storeResult.success).toBe(true);

      // 检索知识
      const result = await knowledge.get(storeResult.id);
      expect(result.success).toBe(true);

      // 获取 Git 状态
      const status = await git.status();
      expect(status).toBeDefined();
    });
  });

  describe('知识库与项目配置协作', () => {
    it('应该根据项目配置管理知识库', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const { createProjectConfigService } = require('../../src/services/project-config.service');

      const knowledge = createKnowledgeService();
      const config = createProjectConfigService();

      // 检测项目配置
      const projectConfig = await config.detect('.');
      expect(projectConfig).toBeDefined();

      // 存储项目相关知识
      const storeResult = await knowledge.store({
        title: 'Project Info',
        type: 'config',
        content: JSON.stringify(projectConfig),
        tags: ['project', 'config'],
      });

      expect(storeResult.success).toBe(true);
    });
  });

  describe('知识库搜索', () => {
    it('应该按标签搜索知识', async () => {
      const { createKnowledgeService } = require('../../src/services/knowledge.service');
      const knowledge = createKnowledgeService();

      // 存储多条知识
      await knowledge.store({
        title: 'Factory Pattern',
        type: 'pattern',
        content: 'Creational design pattern',
        tags: ['pattern', 'creational'],
      });

      await knowledge.store({
        title: 'Singleton Pattern',
        type: 'pattern',
        content: 'Creational design pattern',
        tags: ['pattern', 'creational'],
      });

      // 按标签搜索
      const results = await knowledge.search({ tags: ['pattern'] });
      expect(results.success).toBe(true);
      expect(results.entries.length).toBeGreaterThanOrEqual(2);
    });
  });
});