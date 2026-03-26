/**
 * SessionManager - Agent 会话管理器
 *
 * 管理会话生命周期、状态持久化
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * 会话
 */
interface Session {
  id: string;
  agentType: string;
  taskId: string;
  status: string;
  createdAt: Date;
}

/**
 * SessionManager 会话管理器
 */
class SessionManager {
  private sessions: Map<string, Session> = new Map();

  async createSession(options: {
    agentType: string;
    taskId: string;
  }): Promise<Session> {
    const session: Session = {
      id: `session-${uuidv4().substring(0, 8)}`,
      agentType: options.agentType,
      taskId: options.taskId,
      status: 'created',
      createdAt: new Date(),
    };

    this.sessions.set(session.id, session);

    return session;
  }

  async getSession(id: string): Promise<Session | null> {
    return this.sessions.get(id) || null;
  }

  async updateStatus(id: string, status: string): Promise<void> {
    const session = this.sessions.get(id);
    if (session) {
      session.status = status;
    }
  }

  async listSessions(): Promise<Session[]> {
    return Array.from(this.sessions.values());
  }

  async deleteSession(id: string): Promise<void> {
    this.sessions.delete(id);
  }

  async getSessionsByTask(taskId: string): Promise<Session[]> {
    return Array.from(this.sessions.values()).filter(
      session => session.taskId === taskId
    );
  }

  async getStats(): Promise<{ total: number; byStatus: Record<string, number> }> {
    const sessions = Array.from(this.sessions.values());
    const byStatus: Record<string, number> = {};

    for (const session of sessions) {
      byStatus[session.status] = (byStatus[session.status] || 0) + 1;
    }

    return {
      total: sessions.length,
      byStatus,
    };
  }
}

/**
 * 创建 SessionManager 实例
 */
export function createSessionManager(): SessionManager {
  return new SessionManager();
}