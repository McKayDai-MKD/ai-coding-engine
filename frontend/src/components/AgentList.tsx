/**
 * AgentList 组件 - Agent 卡片网格
 *
 * 显示所有 Agent 的实时状态
 */

import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { StatusBadge, StatusType } from './StatusBadge';
import './AgentList.css';

interface Agent {
  type: string;
  status: string;
  lastActivity: string;
  logs: string[];
}

interface AgentListData {
  agents: Agent[];
  total: number;
}

const AGENT_NAMES: Record<string, string> = {
  orchestrator: 'Orchestrator',
  builder: 'Builder',
  verifier: 'Verifier',
  healer: 'Healer',
  planner: 'Planner',
  reviewer: 'Reviewer',
  deployer: 'Deployer',
  reporter: 'Reporter',
};

const AGENT_DESCRIPTIONS: Record<string, string> = {
  orchestrator: '决策调度，协调各 Agent 工作',
  builder: '实现代码功能，创建文件和测试',
  verifier: '验证代码质量，生成健康报告',
  healer: '修复问题，处理验证失败',
  planner: '规划任务，分解复杂需求',
  reviewer: '代码审查，检测潜在问题',
  deployer: '部署管理，执行发布操作',
  reporter: '报告生成，统计项目数据',
};

const AGENT_ICONS: Record<string, string> = {
  orchestrator: '🎯',
  builder: '🔧',
  verifier: '✅',
  healer: '🏥',
  planner: '📋',
  reviewer: '🔍',
  deployer: '🚀',
  reporter: '📊',
};

function mapStatus(status: string): StatusType {
  const statusMap: Record<string, StatusType> = {
    running: 'running',
    idle: 'idle',
    error: 'error',
    busy: 'running',
    paused: 'paused',
    completed: 'completed',
  };
  return statusMap[status] || 'idle';
}

export function AgentList() {
  const { data, loading, error } = useApi<AgentListData>('/api/agents');

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  if (error) {
    return <div className="error">错误: {error.message}</div>;
  }

  const activeCount = data?.agents.filter(a => a.status === 'running').length || 0;

  return (
    <div className="agent-list">
      <div className="agent-list__header">
        <h2>Agents 状态</h2>
        <div className="agent-list__stats">
          <span className="stat">
            <span className="stat-dot stat-dot--active"></span>
            {activeCount} 个运行中
          </span>
          <span className="stat">
            <span className="stat-dot stat-dot--idle"></span>
            {(data?.total || 0) - activeCount} 个空闲
          </span>
        </div>
      </div>

      <div className="agent-cards">
        {data?.agents.map((agent) => (
          <div key={agent.type} className="agent-card">
            <div className="agent-card__header">
              <span className="agent-card__icon">{AGENT_ICONS[agent.type] || '🤖'}</span>
              <h3 className="agent-card__name">{AGENT_NAMES[agent.type] || agent.type}</h3>
            </div>

            <div className="agent-card__status">
              <StatusBadge status={mapStatus(agent.status)} size="small" />
            </div>

            <p className="agent-card__description">
              {AGENT_DESCRIPTIONS[agent.type] || 'Agent 服务'}
            </p>

            <div className="agent-card__actions">
              <Link to={`/agents/${agent.type}`} className="btn btn--small btn--primary">
                详情
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}