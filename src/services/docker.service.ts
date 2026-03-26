/**
 * DockerService - Docker 容器服务
 *
 * 提供 Docker 镜像和容器管理功能
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * Docker 镜像
 */
interface DockerImage {
  id: string;
  name: string;
  tag: string;
  size: number;
  createdAt: Date;
}

/**
 * Docker 容器
 */
interface DockerContainer {
  id: string;
  name: string;
  image: string;
  status: 'created' | 'running' | 'stopped';
  createdAt: Date;
}

/**
 * DockerService Docker 服务
 */
class DockerService {
  private images: Map<string, DockerImage> = new Map();
  private containers: Map<string, DockerContainer> = new Map();

  async buildImage(options: {
    name: string;
    tag: string;
    dockerfile: string;
  }): Promise<{ success: boolean; imageId?: string }> {
    const imageId = `img-${uuidv4().substring(0, 8)}`;
    this.images.set(imageId, {
      id: imageId,
      name: options.name,
      tag: options.tag,
      size: 0,
      createdAt: new Date(),
    });

    return { success: true, imageId };
  }

  async listImages(): Promise<DockerImage[]> {
    return Array.from(this.images.values());
  }

  async createContainer(options: {
    image: string;
    name: string;
  }): Promise<{ success: boolean; containerId: string }> {
    const containerId = `cnt-${uuidv4().substring(0, 8)}`;
    this.containers.set(containerId, {
      id: containerId,
      name: options.name,
      image: options.image,
      status: 'created',
      createdAt: new Date(),
    });

    return { success: true, containerId };
  }

  async startContainer(containerId: string): Promise<{ success: boolean }> {
    const container = this.containers.get(containerId);
    if (container) {
      container.status = 'running';
    }
    return { success: !!container };
  }

  async stopContainer(containerId: string): Promise<{ success: boolean }> {
    const container = this.containers.get(containerId);
    if (container) {
      container.status = 'stopped';
    }
    return { success: !!container };
  }

  generateCompose(options: {
    services: Array<{ name: string; image: string; ports: string[] }>;
  }): string {
    const services = options.services.map(s => {
      const ports = s.ports.map(p => `      - "${p}"`).join('\n');
      return `    ${s.name}:
      image: ${s.image}
      ports:
${ports}`;
    }).join('\n');

    return `version: '3.8'
services:
${services}
`;
  }
}

/**
 * 创建 DockerService 实例
 */
export function createDockerService(): DockerService {
  return new DockerService();
}