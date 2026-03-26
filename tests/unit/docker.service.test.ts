/**
 * DockerService 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('DockerService', () => {
  describe('实例创建', () => {
    it('应该创建 DockerService 实例', () => {
      const { createDockerService } = require('../../src/services/docker.service');
      const docker = createDockerService();

      expect(docker).toBeDefined();
    });
  });

  describe('镜像管理', () => {
    it('应该构建 Docker 镜像', async () => {
      const { createDockerService } = require('../../src/services/docker.service');
      const docker = createDockerService();

      const result = await docker.buildImage({
        name: 'test-app',
        tag: 'latest',
        dockerfile: 'FROM node:18',
      });

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
    });

    it('应该列出镜像', async () => {
      const { createDockerService } = require('../../src/services/docker.service');
      const docker = createDockerService();

      const images = await docker.listImages();

      expect(images).toBeDefined();
      expect(Array.isArray(images)).toBe(true);
    });
  });

  describe('容器管理', () => {
    it('应该创建容器', async () => {
      const { createDockerService } = require('../../src/services/docker.service');
      const docker = createDockerService();

      const result = await docker.createContainer({
        image: 'node:18',
        name: 'test-container',
      });

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
      expect(result.containerId).toBeDefined();
    });

    it('应该启动容器', async () => {
      const { createDockerService } = require('../../src/services/docker.service');
      const docker = createDockerService();

      const created = await docker.createContainer({
        image: 'node:18',
        name: 'test-container',
      });

      const result = await docker.startContainer(created.containerId);

      expect(result.success).toBe(true);
    });

    it('应该停止容器', async () => {
      const { createDockerService } = require('../../src/services/docker.service');
      const docker = createDockerService();

      const created = await docker.createContainer({
        image: 'node:18',
        name: 'test-container',
      });

      const result = await docker.stopContainer(created.containerId);

      expect(result.success).toBe(true);
    });
  });

  describe('Compose 支持', () => {
    it('应该生成 docker-compose 配置', () => {
      const { createDockerService } = require('../../src/services/docker.service');
      const docker = createDockerService();

      const compose = docker.generateCompose({
        services: [
          { name: 'web', image: 'node:18', ports: ['3000:3000'] },
          { name: 'db', image: 'postgres:15', ports: ['5432:5432'] },
        ],
      });

      expect(compose).toBeDefined();
      expect(compose).toContain('version:');
      expect(compose).toContain('web:');
      expect(compose).toContain('db:');
    });
  });
});