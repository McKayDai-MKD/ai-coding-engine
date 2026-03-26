/**
 * App 组件 - 主应用
 *
 * 提供路由和布局
 */

import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Dashboard } from './components/Dashboard';
import { TaskList } from './components/TaskList';
import { AgentList } from './components/AgentList';
import { HealthStatus } from './components/HealthStatus';
import { LogViewer } from './components/LogViewer';

export default function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <header className="app-header">
          <h1>AI Coding</h1>
          <nav className="app-nav">
            <NavLink to="/">Dashboard</NavLink>
            <NavLink to="/tasks">Tasks</NavLink>
            <NavLink to="/agents">Agents</NavLink>
            <NavLink to="/health">Health</NavLink>
            <NavLink to="/logs">Logs</NavLink>
          </nav>
        </header>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<TaskList />} />
            <Route path="/agents" element={<AgentList />} />
            <Route path="/health" element={<HealthStatus />} />
            <Route path="/logs" element={<LogViewer />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}