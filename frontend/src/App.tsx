/**
 * App 组件 - 主应用
 *
 * 提供路由和布局
 */

import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useSearchParams } from 'react-router-dom';
import { Dashboard } from './components/Dashboard';
import { NewRequest } from './components/NewRequest';
import { TaskList } from './components/TaskList';
import { TaskDetail } from './components/TaskDetail';
import { AgentList } from './components/AgentList';
import { AgentDetail } from './components/AgentDetail';
import { HealthStatus } from './components/HealthStatus';
import { HealthReport } from './components/HealthReport';
import { DomainList } from './components/DomainList';
import { KnowledgeList } from './components/KnowledgeList';
import { LogViewer } from './components/LogViewer';
import { Settings } from './components/Settings';
import { HumanActionBanner } from './components/HumanActionBanner';
import { HumanActionModal } from './components/HumanActionModal';
import { useHumanAction } from './hooks/useHumanAction';

function AppContent() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    pendingCount,
    showBanner,
    showModal,
    currentAction,
    openModal,
    openModalById,
    closeModal,
    respond,
    discard,
    defer,
    loading,
  } = useHumanAction();

  // 处理 URL 中的 action 参数（从任务列表点击"解除阻塞"跳转）
  useEffect(() => {
    const actionId = searchParams.get('action');
    if (actionId && !loading) {
      // 清除 URL 参数
      setSearchParams({});
      // 打开对应的弹窗
      openModalById(actionId);
    }
  }, [searchParams, loading, openModalById, setSearchParams]);

  return (
    <div className="app">
      {/* 人类介入提示横幅 */}
      {showBanner && (
        <HumanActionBanner count={pendingCount} onClick={() => openModal()} />
      )}

      <aside className="app-sidebar">
        <div className="app-logo">
          <h1>AI Coding</h1>
        </div>
        <nav className="app-nav">
          <NavLink to="/" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">📊</span>
            <span className="nav-text">仪表盘</span>
          </NavLink>
          <NavLink to="/new" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">✨</span>
            <span className="nav-text">新需求</span>
          </NavLink>
          <NavLink to="/tasks" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">📋</span>
            <span className="nav-text">任务</span>
          </NavLink>
          <NavLink to="/agents" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">🤖</span>
            <span className="nav-text">Agents</span>
          </NavLink>
          <NavLink to="/health" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">💚</span>
            <span className="nav-text">健康度</span>
          </NavLink>
          <NavLink to="/domains" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">📦</span>
            <span className="nav-text">Domains</span>
          </NavLink>
          <NavLink to="/knowledge" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">📚</span>
            <span className="nav-text">知识库</span>
          </NavLink>
          <NavLink to="/logs" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">📝</span>
            <span className="nav-text">日志</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span className="nav-icon">⚙️</span>
            <span className="nav-text">设置</span>
          </NavLink>
        </nav>
      </aside>

      <main className="app-main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/new" element={<NewRequest />} />
          <Route path="/tasks" element={<TaskList />} />
          <Route path="/tasks/:id" element={<TaskDetail />} />
          <Route path="/agents" element={<AgentList />} />
          <Route path="/agents/:type" element={<AgentDetail />} />
          <Route path="/health" element={<HealthStatus />} />
          <Route path="/health/report" element={<HealthReport />} />
          <Route path="/domains" element={<DomainList />} />
          <Route path="/knowledge" element={<KnowledgeList />} />
          <Route path="/logs" element={<LogViewer />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>

      {/* 人类介入响应弹窗 */}
      {showModal && currentAction && (
        <HumanActionModal
          action={currentAction}
          onSubmit={(response) => respond(currentAction.id, response)}
          onCancel={closeModal}
          onDiscard={discard}
          onDefer={defer}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}