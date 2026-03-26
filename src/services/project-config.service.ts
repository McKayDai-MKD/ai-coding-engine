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

  async detect(projectPath: string): Promise<{ language: string }> {
    // 检测 TypeScript
    const tsconfigPath = path.join(projectPath, 'tsconfig.json');
    if (fs.existsSync(tsconfigPath)) {
      return { language: 'typescript' };
    }

    // 默认返回 javascript
    return { language: 'javascript' };
  }
}

/**
 * 创建项目配置服务实例
 */
export function createProjectConfigService(): ProjectConfigService {
  return new ProjectConfigService();
}