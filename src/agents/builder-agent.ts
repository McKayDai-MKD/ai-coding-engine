import { BaseAgent } from './base-agent';
import type {
  AgentContext,
  AgentResult,
  BuilderOutput,
  HumanActionNeeded,
} from '../types';

/**
 * Builder Agent - 构建者
 *
 * 职责：
 * - 将需求拆解为域
 * - 设计架构和组件
 * - 编写测试 (RED)
 * - 实现代码 (GREEN)
 * - 重构优化 (REFACTOR)
 * - 本地验证
 */
export class BuilderAgent extends BaseAgent {
  private retryCount: number = 0;

  constructor() {
    super('builder', {
      maxRetries: 5,
      timeout: 300000, // 5 minutes
    });
  }

  /**
   * 执行开发流程
   */
  async execute(context: AgentContext): Promise<AgentResult> {
    this.log('info', 'Starting builder development cycle');

    // 检查是否有当前任务
    if (!context.queue.currentTask) {
      return this.createFailureResult('PAUSE', 'No current task to work on');
    }

    const task = context.queue.currentTask;
    const domain = context.domains.find(d => d.taskId === task.id);

    this.log('info', 'Working on task', {
      taskId: task.id,
      taskName: task.name,
      domainId: domain?.id,
    });

    // Phase 1: 理解需求
    const requirementsResult = this.checkRequirements(task.requirements);
    if (!requirementsResult.clear) {
      return this.createHumanNeededResult('PAUSE', requirementsResult.humanAction!);
    }

    // Phase 2: 设计
    const design = await this.createDesign(context, task);

    // Phase 3: RED - 写测试
    const testResult = await this.writeTests(context, task, design);
    if (!testResult.success) {
      return this.createFailureResult('red', 'Failed to write tests', {
        error: testResult.error,
      });
    }

    // Phase 4: GREEN - 实现
    const implResult = await this.implementCode(context, task, design);
    if (!implResult.success) {
      if (implResult.needsHuman) {
        return this.createHumanNeededResult('PAUSE', implResult.humanAction!);
      }
      return this.createFailureResult('green', 'Failed to implement code', {
        error: implResult.error,
      });
    }

    // Phase 5: REFACTOR - 重构
    const refactorResult = await this.refactorCode(context, task);
    if (!refactorResult.success) {
      this.log('warn', 'Refactoring failed, continuing with original code', {
        error: refactorResult.error,
      });
    }

    // Phase 6: 本地验证
    const verifyResult = await this.localVerify(context, task);

    // 生成输出
    const output: BuilderOutput = {
      status: verifyResult.passed ? 'success' : 'blocked',
      domainId: domain?.id || task.id,
      filesCreated: implResult.filesCreated || [],
      filesModified: implResult.filesModified || [],
      coverage: verifyResult.coverage || 0,
      complexity: verifyResult.complexity || 0,
      retryCount: this.retryCount,
      next: verifyResult.passed ? 'Verifier' : 'PAUSE',
      message: this.formatOutputMessage(verifyResult),
    };

    return this.createSuccessResult(
      'Builder',
      output.message,
      {
        target: output.domainId,
        filesCreated: output.filesCreated,
        filesModified: output.filesModified,
        nextAgent: output.next === 'Verifier' ? 'verifier' : 'PAUSE',
        metrics: {
          coverage: output.coverage,
          complexity: output.complexity,
          retryCount: output.retryCount,
        },
        humanActionNeeded: output.status === 'blocked' ? this.createBlockedHumanAction(task, verifyResult) : undefined,
      }
    );
  }

  /**
   * 检查需求是否清晰
   */
  private checkRequirements(requirements?: string): {
    clear: boolean;
    humanAction?: HumanActionNeeded;
  } {
    if (!requirements) {
      return {
        clear: false,
        humanAction: {
          required: true,
          type: 'clarification',
          title: '需求不明确',
          description: '请提供更详细的需求描述',
          createdAt: new Date().toISOString(),
        },
      };
    }

    // 检查模糊词汇
    const ambiguousWords = ['可能', '或者', '待定', '也许', '不确定'];
    const hasAmbiguity = ambiguousWords.some(word => requirements.includes(word));

    if (hasAmbiguity) {
      return {
        clear: false,
        humanAction: {
          required: true,
          type: 'clarification',
          title: '需求包含模糊描述',
          description: `需求中包含以下模糊词汇，请澄清: ${ambiguousWords.filter(w => requirements.includes(w)).join(', ')}`,
          createdAt: new Date().toISOString(),
        },
      };
    }

    return { clear: true };
  }

  /**
   * 创建设计文档
   */
  private async createDesign(
    _context: AgentContext,
    task: { id: string; name: string; requirements?: string }
  ): Promise<DesignDocument> {
    this.log('info', 'Creating design document', { taskId: task.id });

    // TODO: 实际的设计逻辑，这里返回模拟数据
    const design: DesignDocument = {
      taskId: task.id,
      taskName: task.name,
      description: task.requirements || '',
      components: [],
      apis: [],
      dataStructures: [],
      dependencies: [],
      testStrategy: 'TDD with unit tests',
    };

    this.recordFileWritten(`docs/design/${task.id}.md`);

    return design;
  }

  /**
   * 编写测试
   */
  private async writeTests(
    _context: AgentContext,
    task: { id: string; name: string },
    _design: DesignDocument
  ): Promise<{ success: boolean; error?: string }> {
    this.log('info', 'Writing tests', { taskId: task.id });

    // TODO: 实际的测试编写逻辑
    // 1. 分析设计文档
    // 2. 创建测试文件
    // 3. 编写测试用例
    // 4. 运行测试确认失败 (TDD Red phase)

    const testFile = `tests/unit/${task.name.toLowerCase().replace(/\s+/g, '-')}.test.ts`;
    this.recordFileWritten(testFile);

    return { success: true };
  }

  /**
   * 实现代码
   */
  private async implementCode(
    _context: AgentContext,
    task: { id: string; name: string },
    _design: DesignDocument
  ): Promise<{
    success: boolean;
    needsHuman?: boolean;
    humanAction?: HumanActionNeeded;
    error?: string;
    filesCreated?: string[];
    filesModified?: string[];
  }> {
    this.log('info', 'Implementing code', { taskId: task.id });

    // TODO: 实际的实现逻辑
    // 1. 创建源文件
    // 2. 编写最小化实现
    // 3. 运行测试直到通过
    // 4. 如果重试次数过多，请求人类介入

    const sourceFile = `src/${task.name.toLowerCase().replace(/\s+/g, '-')}.ts`;
    this.recordFileWritten(sourceFile);

    return {
      success: true,
      filesCreated: [sourceFile],
      filesModified: [],
    };
  }

  /**
   * 重构代码
   */
  private async refactorCode(
    _context: AgentContext,
    task: { id: string; name: string }
  ): Promise<{ success: boolean; error?: string }> {
    this.log('info', 'Refactoring code', { taskId: task.id });

    // TODO: 实际的重构逻辑
    // 1. 检查代码复杂度
    // 2. 如果超过阈值，应用重构模式
    // 3. 运行测试确保不破坏功能

    return { success: true };
  }

  /**
   * 本地验证
   */
  private async localVerify(
    _context: AgentContext,
    task: { id: string; name: string }
  ): Promise<{
    passed: boolean;
    coverage?: number;
    complexity?: number;
    issues?: string[];
  }> {
    this.log('info', 'Running local verification', { taskId: task.id });

    // TODO: 实际的验证逻辑
    // 1. 运行测试
    // 2. 检查覆盖率
    // 3. 检查类型
    // 4. 检查 lint

    return {
      passed: true,
      coverage: 85,
      complexity: 10,
      issues: [],
    };
  }

  /**
   * 创建阻塞人类动作
   */
  private createBlockedHumanAction(
    task: { id: string; name: string },
    verifyResult: { issues?: string[] }
  ): HumanActionNeeded {
    return {
      required: true,
      type: 'fix_failed',
      title: `任务 ${task.name} 验证失败`,
      description: verifyResult.issues?.join('\n') || '本地验证未通过',
      createdAt: new Date().toISOString(),
      relatedDomain: task.id,
    };
  }

  /**
   * 格式化输出消息
   */
  private formatOutputMessage(verifyResult: {
    passed: boolean;
    coverage?: number;
    complexity?: number;
    issues?: string[];
  }): string {
    const lines = [
      `STATUS: ${verifyResult.passed ? 'success' : 'blocked'}`,
      `COVERAGE: ${verifyResult.coverage || 0}%`,
      `COMPLEXITY: ${verifyResult.complexity || 0}`,
      `RETRY_COUNT: ${this.retryCount}`,
    ];

    if (verifyResult.issues && verifyResult.issues.length > 0) {
      lines.push('ISSUES:');
      verifyResult.issues.forEach(issue => lines.push(`  - ${issue}`));
    }

    return lines.join('\n');
  }
}

/**
 * 设计文档
 */
interface DesignDocument {
  taskId: string;
  taskName: string;
  description: string;
  components: string[];
  apis: string[];
  dataStructures: string[];
  dependencies: string[];
  testStrategy: string;
}