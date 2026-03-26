/**
 * 项目配置服务
 *
 * 支持项目配置检测、验证和默认值合并
 */

import fs from 'fs';
import path from 'path';

/**
 * 项目配置服务
 */
class ProjectConfigService {
  constructor() {}

  async detect(projectPath: string): Promise<{ language: string; packageManager: string }> {
    // 检测包管理器
    let packageManager = 'npm';
    if (fs.existsSync(path.join(projectPath, 'yarn.lock'))) {
      packageManager = 'yarn';
    } else if (fs.existsSync(path.join(projectPath, 'pnpm-lock.yaml'))) {
      packageManager = 'pnpm';
    } else if (fs.existsSync(path.join(projectPath, 'package-lock.json'))) {
      packageManager = 'npm';
    }

    // 检测 TypeScript
    const tsconfigPath = path.join(projectPath, 'tsconfig.json');
    if (fs.existsSync(tsconfigPath)) {
      return { language: 'typescript', packageManager };
    }

    // 默认返回 javascript
    return { language: 'javascript', packageManager };
  }
}

/**
 * 创建项目配置服务实例
 */
export function createProjectConfigService(): ProjectConfigService {
  return new ProjectConfigService();
}