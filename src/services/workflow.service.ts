/**
 * Agent 工作流编排服务
 *
 * 将 Orchestrator/Builder/Verifier/Healer 串联成自动化流程
 */

/**
 * 工作流服务
 */
class WorkflowService {
  private agents: any;

  constructor(agents: any) {
    this.agents = agents;
  }

  async execute(options: { task: string }): Promise<{ success: boolean }> {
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
      await this.agents.builder.build({
        taskId: 'task-1',
        requirement: options.task,
        language: 'typescript',
        context: {},
      });

      // 构建后验证
      if (this.agents.verifier) {
        const verifyResult = await this.agents.verifier.verify({
          runTests: true,
          runLint: true,
        });

        // 验证失败时调用 healer
        if (!verifyResult.success && this.agents.healer) {
          await this.agents.healer.fix({
            issue: verifyResult.issues?.[0] || { type: 'unknown', message: 'Verification failed' },
            context: { code: '' },
          });
        }
      }
    }

    return { success: true };
  }
}

/**
 * 创建工作流服务实例
 */
export function createWorkflowService(agents: any = {}): WorkflowService {
  return new WorkflowService(agents);
}