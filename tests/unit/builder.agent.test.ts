/**
 * Builder Agent 单元测试
 *
 * TDD: 先定义测试，再实现功能
 */

describe('BuilderAgent', () => {
  let builder: any;
  let mockLlmService: any;
  let mockFileService: any;

  beforeEach(() => {
    jest.resetModules();

    // 创建 mock 服务
    mockLlmService = {
      complete: jest.fn().mockResolvedValue({
        success: true,
        data: {
          content: JSON.stringify({
            files: [
              { path: '/src/login.ts', content: 'export function login() {}' },
            ],
            explanation: 'Created login function',
          }),
        },
      }),
      completeStream: jest.fn(),
    };

    mockFileService = {
      readFile: jest.fn().mockResolvedValue({ success: true, data: 'existing code' }),
      writeFile: jest.fn().mockResolvedValue({ success: true }),
      getFileInfo: jest.fn().mockResolvedValue({ success: true, data: { exists: false } }),
      search: jest.fn().mockResolvedValue({ success: true, data: [] }),
    };

    // 创建 Builder 实例
    const { createBuilderAgent } = require('../../src/agents/builder.agent');
    builder = createBuilderAgent({
      llmService: mockLlmService,
      fileService: mockFileService,
      enableLogging: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('代码生成', () => {
    it('应该根据需求生成代码', async () => {
      const result = await builder.build({
        taskId: 'task-1',
        requirement: 'Create a login function',
        language: 'typescript',
        context: {},
      });

      expect(result.success).toBe(true);
      expect(result.files).toBeDefined();
      expect(result.files.length).toBeGreaterThan(0);
    });

    it('应该正确处理生成失败', async () => {
      mockLlmService.complete.mockResolvedValueOnce({
        success: false,
        error: 'API error',
      });

      const result = await builder.build({
        taskId: 'task-2',
        requirement: 'Create feature',
        language: 'typescript',
        context: {},
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('文件操作', () => {
    it('应该创建新文件', async () => {
      const result = await builder.createFile({
        path: '/src/new-feature.ts',
        content: 'export const feature = true;',
        description: 'New feature file',
      });

      expect(result.success).toBe(true);
      expect(mockFileService.writeFile).toHaveBeenCalled();
    });

    it('应该修改现有文件', async () => {
      mockFileService.readFile.mockResolvedValueOnce({
        success: true,
        data: 'export const existing = 1;',
      });

      const result = await builder.modifyFile({
        path: '/src/existing.ts',
        modifications: [
          { type: 'append', content: '\nexport const added = 2;' },
        ],
      });

      expect(result.success).toBe(true);
    });

    it('应该支持批量文件操作', async () => {
      const result = await builder.createFiles([
        { path: '/src/a.ts', content: 'export const a = 1;' },
        { path: '/src/b.ts', content: 'export const b = 2;' },
      ]);

      expect(result.success).toBe(true);
      expect(result.created).toBe(2);
    });
  });

  describe('代码分析', () => {
    it('应该分析现有代码结构', async () => {
      mockFileService.readFile.mockResolvedValueOnce({
        success: true,
        data: `
          export class UserService {
            async login(email: string, password: string) {}
          }
        `,
      });

      const analysis = await builder.analyzeCode('/src/user.ts');

      expect(analysis.success).toBe(true);
      expect(analysis.structure).toBeDefined();
    });

    it('应该识别代码模式', async () => {
      const result = await builder.identifyPatterns(['export', 'class', 'function']);

      expect(result.patterns).toBeDefined();
    });
  });

  describe('模板系统', () => {
    it('应该使用模板生成代码', async () => {
      const result = await builder.fromTemplate('react-component', {
        componentName: 'LoginButton',
        props: ['onClick', 'disabled'],
      });

      expect(result.success).toBe(true);
      expect(result.code).toContain('LoginButton');
    });

    it('应该列出可用模板', () => {
      const templates = builder.getAvailableTemplates();

      expect(templates.length).toBeGreaterThan(0);
    });
  });

  describe('执行历史', () => {
    it('应该记录构建历史', async () => {
      await builder.build({
        taskId: 'task-1',
        requirement: 'Test',
        language: 'typescript',
        context: {},
      });

      const history = builder.getHistory();
      expect(history.length).toBe(1);
    });

    it('应该返回构建统计', async () => {
      await builder.build({
        taskId: 'task-1',
        requirement: 'Test 1',
        language: 'typescript',
        context: {},
      });

      await builder.build({
        taskId: 'task-2',
        requirement: 'Test 2',
        language: 'typescript',
        context: {},
      });

      const stats = builder.getStats();
      expect(stats.totalBuilds).toBe(2);
    });
  });
});