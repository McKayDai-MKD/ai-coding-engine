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

  async detect(projectPath: string): Promise<{ language: string; packageManager: string; testRunner: string }> {
    // 检测包管理器
    let packageManager = 'npm';
    if (fs.existsSync(path.join(projectPath, 'yarn.lock'))) {
      packageManager = 'yarn';
    } else if (fs.existsSync(path.join(projectPath, 'pnpm-lock.yaml'))) {
      packageManager = 'pnpm';
    } else if (fs.existsSync(path.join(projectPath, 'package-lock.json'))) {
      packageManager = 'npm';
    }

    // 检测测试运行器
    let testRunner = 'jest';
    const packageJsonPath = path.join(projectPath, 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
      const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };

      if (deps.vitest) {
        testRunner = 'vitest';
      } else if (deps.mocha) {
        testRunner = 'mocha';
      } else if (deps.jest) {
        testRunner = 'jest';
      }
    }

    // 检测 TypeScript
    const tsconfigPath = path.join(projectPath, 'tsconfig.json');
    if (fs.existsSync(tsconfigPath)) {
      return { language: 'typescript', packageManager, testRunner };
    }

    // 默认返回 javascript
    return { language: 'javascript', packageManager, testRunner };
  }
}

/**
 * 创建项目配置服务实例
 */
export function createProjectConfigService(): ProjectConfigService {
  return new ProjectConfigService();
}