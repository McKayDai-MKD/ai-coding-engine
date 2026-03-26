/**
 * App 组件 - 主应用
 *
 * 提供路由和布局
 */

import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Dashboard } from './components/Dashboard';
import { NewRequest } from './components/NewRequest';
import { TaskList } from './components/TaskList';
import { TaskDetail } from './components/TaskDetail';
import { AgentList } from './components/AgentList';
import { HealthStatus } from './components/HealthStatus';
import { LogViewer } from './components/LogViewer';
import { Settings } from './components/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <div className="app">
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
            <Route path="/health" element={<HealthStatus />} />
            <Route path="/logs" element={<LogViewer />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}