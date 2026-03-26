/**
 * Docker 配置验证测试
 *
 * 严格 TDD：一次一个测试
 */

import * as fs from 'fs';
import * as path from 'path';

describe('Docker Configuration', () => {
  const dockerfilePath = path.join(__dirname, '../../Dockerfile');
  const dockerComposePath = path.join(__dirname, '../../docker-compose.yml');
  const dockerignorePath = path.join(__dirname, '../../.dockerignore');

  describe('Dockerfile', () => {
    let dockerfileContent: string;

    beforeAll(() => {
      dockerfileContent = fs.readFileSync(dockerfilePath, 'utf8');
    });

    it('应该存在 Dockerfile', () => {
      expect(fs.existsSync(dockerfilePath)).toBe(true);
    });

    it('应该使用 Node.js 20', () => {
      expect(dockerfileContent).toContain('node:20');
    });

    it('应该使用多阶段构建', () => {
      expect(dockerfileContent).toContain('AS builder');
      expect(dockerfileContent).toContain('AS production');
    });

    it('应该暴露端口 4000', () => {
      expect(dockerfileContent).toContain('EXPOSE 4000');
    });

    it('应该定义健康检查', () => {
      expect(dockerfileContent).toContain('HEALTHCHECK');
    });

    it('应该使用非 root 用户', () => {
      expect(dockerfileContent).toContain('USER nodejs');
    });
  });

  describe('docker-compose.yml', () => {
    let composeContent: string;

    beforeAll(() => {
      composeContent = fs.readFileSync(dockerComposePath, 'utf8');
    });

    it('应该存在 docker-compose.yml', () => {
      expect(fs.existsSync(dockerComposePath)).toBe(true);
    });

    it('应该定义服务', () => {
      expect(composeContent).toContain('services:');
    });

    it('应该定义端口映射', () => {
      expect(composeContent).toContain('ports:');
    });
  });

  describe('.dockerignore', () => {
    it('应该存在 .dockerignore', () => {
      expect(fs.existsSync(dockerignorePath)).toBe(true);
    });

    it('应该忽略 node_modules', () => {
      const content = fs.readFileSync(dockerignorePath, 'utf8');
      expect(content).toContain('node_modules');
    });

    it('应该忽略 git 目录', () => {
      const content = fs.readFileSync(dockerignorePath, 'utf8');
      expect(content).toContain('.git');
    });
  });
});