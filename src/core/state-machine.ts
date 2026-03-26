/**
 * StateMachine - 状态机
 *
 * 管理系统和 Agent 状态转换
 */

/**
 * StateMachine 状态机
 */
class StateMachine {
  private currentState: string = 'idle';

  getCurrentState(): string {
    return this.currentState;
  }

  transition(newState: string): void {
    this.currentState = newState;
  }
}

/**
 * 创建 StateMachine 实例
 */
export function createStateMachine(): StateMachine {
  return new StateMachine();
}