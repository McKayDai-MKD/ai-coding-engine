/**
 * AgentList 组件 - Agent 列表
 *
 * 显示 Agent 列表
 */

import { useApi } from '../hooks/useApi';

interface Agent {
  id: string;
  name: string;
  status: string;
  type: string;
}

interface AgentListData {
  agents: Agent[];
  total: number;
}

export function AgentList() {
  const { data, loading, error } = useApi<AgentListData>('/api/agents');

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error.message}</div>;
  }

  return (
    <div className="agent-list">
      <h2>Agents</h2>

      <div className="agent-count">Total: {data?.total}</div>

      <ul className="agents">
        {data?.agents.map((agent) => (
          <li key={agent.id} className="agent-item">
            <span className="agent-name">{agent.name}</span>
            <span className="agent-status">{agent.status}</span>
            <span className="agent-type">{agent.type}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}