/**
 * Agent 工作流编排服务
 *
 * 将 Orchestrator/Builder/Verifier/Healer 串联成自动化流程
 */

/**
 * 工作流步骤
 */
interface WorkflowStep {
  agent: string;
  action: string;
  success: boolean;
  duration: number;
}

/**
 * 工作流结果
 */
interface WorkflowResult {
  success: boolean;
  steps: WorkflowStep[];
}

/**
 * 工作流服务
 */
class WorkflowService {
  private agents: any;

  constructor(agents: any) {
    this.agents = agents;
  }

  async execute(options: { task: string }): Promise<WorkflowResult> {
    const steps: WorkflowStep[] = [];
    let overallSuccess = true;

    // 调用 orchestrator 进行决策
    let decision: any = { type: 'continue', agent: 'builder' };

    if (this.agents.orchestrator) {
      decision = await this.agents.orchestrator.makeDecision({
        task: { taskId: 'task-1', taskType: 'feature', description: options.task, priority: 1, complexity: 'medium', dependencies: [], requiredSkills: [] },
        agents: [],
        systemHealth: { overallScore: 1, activeAgents: 4, pendingTasks: 0, errorRate: 0 },
        history: [],
      });
    }

    // 根据决策调用对应 agent
    if (decision.agent === 'builder' && this.agents.builder) {
      const buildStart = Date.now();
      const buildResult = await this.agents.builder.build({
        taskId: 'task-1',
        requirement: options.task,
        language: 'typescript',
        context: {},
      });
      steps.push({
        agent: 'builder',
        action: 'build',
        success: buildResult.success,
        duration: Date.now() - buildStart,
      });

      // 构建后验证
      if (this.agents.verifier) {
        const verifyStart = Date.now();
        const verifyResult = await this.agents.verifier.verify({
          runTests: true,
          runLint: true,
        });
        steps.push({
          agent: 'verifier',
          action: 'verify',
          success: verifyResult.success,
          duration: Date.now() - verifyStart,
        });

        // 验证失败时调用 healer
        if (!verifyResult.success && this.agents.healer) {
          const healStart = Date.now();
          const healResult = await this.agents.healer.fix({
            issue: verifyResult.issues?.[0] || { type: 'unknown', message: 'Verification failed' },
            context: { code: '' },
          });
          steps.push({
            agent: 'healer',
            action: 'fix',
            success: healResult.success,
            duration: Date.now() - healStart,
          });
        }

        if (!verifyResult.success) {
          overallSuccess = false;
        }
      }
    }

    return { success: overallSuccess, steps };
  }

  async executeBuildVerify(options: {
    requirement: string;
    language: string;
  }): Promise<{ buildResult: any; verifyResult: any }> {
    const { createBuilderAgent } = require('../agents/builder.agent');
    const { createVerifierAgent } = require('../agents/verifier.agent');

    const builder = createBuilderAgent();
    const verifier = createVerifierAgent();

    const buildResult = await builder.build({
      taskId: 'integration-test',
      requirement: options.requirement,
      language: options.language,
      context: {},
    });

    const verifyResult = await verifier.verify({
      runTests: true,
      runLint: true,
    });

    return { buildResult, verifyResult };
  }
}

/**
 * 创建工作流服务实例
 */
export function createWorkflowService(agents: any = {}): WorkflowService {
  return new WorkflowService(agents);
}