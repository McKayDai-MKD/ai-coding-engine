/**
 * CI 配置验证测试
 *
 * 严格 TDD：一次一个测试
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';

describe('CI Configuration', () => {
  const ciPath = path.join(__dirname, '../../.github/workflows/ci.yml');
  let ciConfig: Record<string, unknown>;

  beforeAll(() => {
    const content = fs.readFileSync(ciPath, 'utf8');
    ciConfig = yaml.load(content) as Record<string, unknown>;
  });

  describe('配置文件', () => {
    it('应该存在 CI 配置文件', () => {
      expect(fs.existsSync(ciPath)).toBe(true);
    });

    it('应该是有效的 YAML', () => {
      expect(ciConfig).toBeDefined();
    });

    it('应该定义名称', () => {
      expect(ciConfig.name).toBe('CI');
    });

    it('应该定义触发条件', () => {
      expect(ciConfig.on).toBeDefined();
    });
  });

  describe('jobs', () => {
    it('应该定义 test job', () => {
      expect((ciConfig.jobs as Record<string, unknown>).test).toBeDefined();
    });

    it('应该定义 lint job', () => {
      expect((ciConfig.jobs as Record<string, unknown>).lint).toBeDefined();
    });

    it('应该定义 build job', () => {
      expect((ciConfig.jobs as Record<string, unknown>).build).toBeDefined();
    });

    it('build job 应该依赖 test 和 lint', () => {
      const buildJob = (ciConfig.jobs as Record<string, Record<string, unknown>>).build;
      expect(buildJob.needs).toContain('test');
      expect(buildJob.needs).toContain('lint');
    });
  });

  describe('test job', () => {
    it('应该在 Ubuntu 上运行', () => {
      const testJob = (ciConfig.jobs as Record<string, Record<string, unknown>>).test;
      expect(testJob['runs-on']).toBe('ubuntu-latest');
    });

    it('应该测试多个 Node.js 版本', () => {
      const testJob = (ciConfig.jobs as Record<string, Record<string, unknown>>).test;
      const matrix = testJob.strategy as Record<string, unknown>;
      const nodeVersions = (matrix as Record<string, Record<string, unknown[]>>).matrix['node-version'];
      expect(nodeVersions).toContain('18.x');
      expect(nodeVersions).toContain('20.x');
    });
  });
});