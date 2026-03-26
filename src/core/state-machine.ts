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
  private transitions: Map<string, string[]> = new Map();
  private history: string[] = ['idle'];

  getCurrentState(): string {
    return this.currentState;
  }

  transition(newState: string): void {
    if (!this.canTransition(newState)) {
      throw new Error(`非法状态转换: ${this.currentState} -> ${newState}`);
    }
    this.currentState = newState;
    this.history.push(newState);
  }

  defineTransitions(transitions: Record<string, string[]>): void {
    for (const [from, toStates] of Object.entries(transitions)) {
      this.transitions.set(from, toStates);
    }
  }

  canTransition(toState: string): boolean {
    const allowedTransitions = this.transitions.get(this.currentState);
    if (!allowedTransitions) {
      return true; // 没有定义转换规则时，允许任意转换
    }
    return allowedTransitions.includes(toState);
  }

  getHistory(): string[] {
    return [...this.history];
  }

  reset(): void {
    this.currentState = 'idle';
    this.history = ['idle'];
  }
}

/**
 * 创建 StateMachine 实例
 */
export function createStateMachine(): StateMachine {
  return new StateMachine();
}