export { BaseAgent } from './base-agent';
export { OrchestratorAgent } from './orchestrator-agent';
export { BuilderAgent } from './builder-agent';
export { VerifierAgent } from './verifier-agent';
export { HealerAgent } from './healer-agent';

import { OrchestratorAgent } from './orchestrator-agent';
import { BuilderAgent } from './builder-agent';
import { VerifierAgent } from './verifier-agent';
import { HealerAgent } from './healer-agent';
import type { AgentType } from '../types';

/**
 * Agent 工厂映射
 */
const agentFactories = {
  orchestrator: () => new OrchestratorAgent(),
  builder: () => new BuilderAgent(),
  verifier: () => new VerifierAgent(),
  healer: () => new HealerAgent(),
};

/**
 * 创建 Agent 实例
 */
export function createAgent(type: AgentType) {
  const factory = agentFactories[type];
  if (!factory) {
    throw new Error(`Unknown agent type: ${type}`);
  }
  return factory();
}

/**
 * 获取所有支持的 Agent 类型
 */
export function getSupportedAgentTypes(): AgentType[] {
  return Object.keys(agentFactories) as AgentType[];
}