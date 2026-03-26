/**
 * OpenAPI 文档验证测试
 *
 * 严格 TDD：一次一个测试
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';

describe('OpenAPI Documentation', () => {
  const openapiPath = path.join(__dirname, '../../docs/openapi.yaml');
  let openapiDoc: Record<string, unknown>;

  describe('文档存在', () => {
    it('应该存在 OpenAPI 文档', () => {
      // 先创建目录
      const docsDir = path.join(__dirname, '../../docs');
      if (!fs.existsSync(docsDir)) {
        fs.mkdirSync(docsDir, { recursive: true });
      }

      expect(fs.existsSync(openapiPath)).toBe(true);
    });
  });

  describe('文档结构', () => {
    beforeAll(() => {
      if (fs.existsSync(openapiPath)) {
        const content = fs.readFileSync(openapiPath, 'utf8');
        openapiDoc = yaml.load(content) as Record<string, unknown>;
      }
    });

    it('应该定义 openapi 版本', () => {
      expect(openapiDoc.openapi).toBeDefined();
    });

    it('应该定义 info 信息', () => {
      expect(openapiDoc.info).toBeDefined();
    });

    it('应该定义 API 标题', () => {
      const info = openapiDoc.info as Record<string, unknown>;
      expect(info.title).toBeDefined();
    });

    it('应该定义 API 版本', () => {
      const info = openapiDoc.info as Record<string, unknown>;
      expect(info.version).toBeDefined();
    });

    it('应该定义 paths', () => {
      expect(openapiDoc.paths).toBeDefined();
    });
  });

  describe('API 端点', () => {
    it('应该定义 /api/health 端点', () => {
      const paths = openapiDoc.paths as Record<string, unknown>;
      expect(paths['/api/health']).toBeDefined();
    });

    it('应该定义 /api/tasks 端点', () => {
      const paths = openapiDoc.paths as Record<string, unknown>;
      expect(paths['/api/tasks']).toBeDefined();
    });

    it('应该定义 /api/agents 端点', () => {
      const paths = openapiDoc.paths as Record<string, unknown>;
      expect(paths['/api/agents']).toBeDefined();
    });

    it('应该定义 /api/dashboard 端点', () => {
      const paths = openapiDoc.paths as Record<string, unknown>;
      expect(paths['/api/dashboard']).toBeDefined();
    });
  });
});