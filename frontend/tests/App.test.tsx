/**
 * App 组件测试
 *
 * 严格 TDD：一次一个测试
 */

import { render, screen } from '@testing-library/react';
import App from '../src/App';

// Mock react-router-dom
jest.mock('react-router-dom', () => ({
  BrowserRouter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Routes: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Route: ({ element }: { element: React.ReactNode }) => element,
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
  NavLink: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
  useParams: () => ({ id: 'test-id' }),
  useSearchParams: () => [new URLSearchParams(), jest.fn()],
}));

// Mock components
jest.mock('../src/components/Dashboard', () => ({
  Dashboard: () => <div>Dashboard</div>,
}));

jest.mock('../src/components/NewRequest', () => ({
  NewRequest: () => <div>NewRequest</div>,
}));

jest.mock('../src/components/TaskList', () => ({
  TaskList: () => <div>TaskList</div>,
}));

jest.mock('../src/components/TaskDetail', () => ({
  TaskDetail: () => <div>TaskDetail</div>,
}));

jest.mock('../src/components/AgentList', () => ({
  AgentList: () => <div>AgentList</div>,
}));

jest.mock('../src/components/AgentDetail', () => ({
  AgentDetail: () => <div>AgentDetail</div>,
}));

jest.mock('../src/components/HealthStatus', () => ({
  HealthStatus: () => <div>HealthStatus</div>,
}));

jest.mock('../src/components/LogViewer', () => ({
  LogViewer: () => <div>LogViewer</div>,
}));

jest.mock('../src/components/Settings', () => ({
  Settings: () => <div>Settings</div>,
}));

describe('App', () => {
  describe('渲染', () => {
    it('应该渲染应用', () => {
      render(<App />);

      expect(screen.getByText('AI Coding')).toBeInTheDocument();
    });

    it('应该渲染导航', () => {
      render(<App />);

      expect(screen.getByText('仪表盘')).toBeInTheDocument();
      expect(screen.getByText('新需求')).toBeInTheDocument();
      expect(screen.getByText('任务')).toBeInTheDocument();
      expect(screen.getByText('Agents')).toBeInTheDocument();
      expect(screen.getByText('日志')).toBeInTheDocument();
      expect(screen.getByText('设置')).toBeInTheDocument();
    });
  });
});