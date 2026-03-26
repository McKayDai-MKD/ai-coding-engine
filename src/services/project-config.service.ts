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

  async detect(projectPath: string): Promise<{ language: string; packageManager: string; testRunner: string; framework: string }> {
    // 检测包管理器
    let packageManager = 'npm';
    if (fs.existsSync(path.join(projectPath, 'yarn.lock'))) {
      packageManager = 'yarn';
    } else if (fs.existsSync(path.join(projectPath, 'pnpm-lock.yaml'))) {
      packageManager = 'pnpm';
    } else if (fs.existsSync(path.join(projectPath, 'package-lock.json'))) {
      packageManager = 'npm';
    }

    // 读取 package.json
    const packageJsonPath = path.join(projectPath, 'package.json');
    let deps: Record<string, string> = {};
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
      deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
    }

    // 检测测试运行器
    let testRunner = 'jest';
    if (deps.vitest) {
      testRunner = 'vitest';
    } else if (deps.mocha) {
      testRunner = 'mocha';
    } else if (deps.jest) {
      testRunner = 'jest';
    }

    // 检测框架
    let framework = 'none';
    if (deps.react || deps['react-dom']) {
      framework = 'react';
    } else if (deps.vue) {
      framework = 'vue';
    } else if (deps.express) {
      framework = 'express';
    } else if (deps.fastify) {
      framework = 'fastify';
    } else if (deps.next) {
      framework = 'next';
    }

    // 检测 TypeScript
    const tsconfigPath = path.join(projectPath, 'tsconfig.json');
    if (fs.existsSync(tsconfigPath)) {
      return { language: 'typescript', packageManager, testRunner, framework };
    }

    // 默认返回 javascript
    return { language: 'javascript', packageManager, testRunner, framework };
  }

  async getConfig(projectPath: string): Promise<{
    language: string;
    paths: { source: string; tests: { unit: string; integration: string; e2e: string } };
    commands: { test: string };
    tools: { linter: string; formatter: string };
    gates: { coverage: number };
  }> {
    const detected = await this.detect(projectPath);

    // 读取 package.json 检测工具
    const packageJsonPath = path.join(projectPath, 'package.json');
    let linter = 'eslint';
    let formatter = 'prettier';
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
      const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };

      if (deps.eslint) linter = 'eslint';
      if (deps.prettier) formatter = 'prettier';
    }

    return {
      language: detected.language,
      paths: {
        source: 'src',
        tests: {
          unit: 'tests/unit',
          integration: 'tests/integration',
          e2e: 'tests/e2e',
        },
      },
      commands: {
        test: 'npm test',
      },
      tools: {
        linter,
        formatter,
      },
      gates: {
        coverage: 80,
      },
    };
  }
}

/**
 * 创建项目配置服务实例
 */
export function createProjectConfigService(): ProjectConfigService {
  return new ProjectConfigService();
}