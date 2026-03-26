import express, { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Database } from '../db/database';
import { TaskRepository } from '../db/repositories/task.repository';
import { SessionRepository } from '../db/repositories/session.repository';
import { HumanActionRepository } from '../db/repositories/human-action.repository';
import { HumanActionService } from '../services/human-action.service';
import { LLMService } from '../services/llm.service';
import { Status } from '../types';

/**
 * 任务类型
 */
interface Task {
  id: string;
  name: string;
  description: string;
  status: string;
  priority: string;
  requirements?: unknown;
  createdAt: string;
  updatedAt: string;
}

/**
 * Agent 类型
 */
interface Agent {
  type: string;
  status: string;
  lastActivity: string;
  logs: string[];
}

/**
 * Session 类型
 */
interface Session {
  id: string;
  task: string;
  agentType: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * 内存 Agent 存储（开发阶段）
 */
const agentStore: Map<string, Agent> = new Map([
  ['orchestrator', { type: 'orchestrator', status: 'running', lastActivity: new Date().toISOString(), logs: [] }],
  ['builder', { type: 'builder', status: 'idle', lastActivity: new Date().toISOString(), logs: [] }],
  ['verifier', { type: 'verifier', status: 'idle', lastActivity: new Date().toISOString(), logs: [] }],
  ['healer', { type: 'healer', status: 'idle', lastActivity: new Date().toISOString(), logs: [] }],
  ['planner', { type: 'planner', status: 'idle', lastActivity: new Date().toISOString(), logs: [] }],
  ['reviewer', { type: 'reviewer', status: 'idle', lastActivity: new Date().toISOString(), logs: [] }],
  ['deployer', { type: 'deployer', status: 'idle', lastActivity: new Date().toISOString(), logs: [] }],
  ['reporter', { type: 'reporter', status: 'idle', lastActivity: new Date().toISOString(), logs: [] }],
]);

/**
 * 内存 Session 存储（开发阶段）
 */
const sessionStore: Map<string, Session> = new Map();

/**
 * 创建路由器
 */
export function createApiRouter(): express.Router {
  const router = express.Router();

  // 健康检查
  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: process.env['npm_package_version'] || '1.0.0',
      },
    });
  });

  // Dashboard 数据
  router.get('/dashboard', async (_req: Request, res: Response) => {
    try {
      const db = Database.getInstance();
      const taskRepo = new TaskRepository(db);

      const agents = Array.from(agentStore.values());
      const stats = await taskRepo.getStatistics();

      const memoryUsage = process.memoryUsage();

      const dashboardData = {
        status: 'healthy',
        agents: {
          active: agents.filter(a => a.status === 'running').length,
          total: agents.length,
        },
        tasks: {
          pending: stats.pending,
          running: stats.inProgress,
          completed: stats.completed,
        },
        memory: {
          used: Math.round(memoryUsage.heapUsed / 1024 / 1024) + 'MB',
          total: Math.round(memoryUsage.heapTotal / 1024 / 1024) + 'MB',
        },
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      };

    res.json({
        success: true,
        data: dashboardData,
      });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to get dashboard data' });
    }
  });

  // 项目状态
  router.get('/project/status', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      // TODO: 从数据库获取项目状态
      const status = {
        healthScore: 85,
        pendingTasks: 3,
        currentTask: null,
        domains: [],
        lastUpdated: new Date().toISOString(),
      };

      res.json({
        success: true,
        data: status,
      });
    } catch (error) {
      next(error);
    }
  });

  // 任务队列
  router.get('/tasks', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { limit = 20, offset = 0 } = req.query;

      const db = Database.getInstance();
      const taskRepo = new TaskRepository(db);
      const tasks = await taskRepo.findByFilter({});

      res.json({
        success: true,
        data: {
          tasks: tasks.slice(Number(offset), Number(offset) + Number(limit)),
          total: tasks.length,
          limit: Number(limit),
          offset: Number(offset),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 创建任务
  router.post('/tasks', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, description, priority = 2, type = 'domain' } = req.body;

      if (!name) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Task name is required',
          },
        });
      }

      const db = Database.getInstance();
      const taskRepo = new TaskRepository(db);

      const task = await taskRepo.create({
        name,
        description: description || '',
        priority: typeof priority === 'number' ? priority : (priority === 'high' ? 1 : priority === 'low' ? 3 : 2),
        type,
      });

      res.status(201).json({
        success: true,
        data: task,
      });
    } catch (error) {
      next(error);
    }
  });

  // 获取任务详情
  router.get('/tasks/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const db = Database.getInstance();
      const taskRepo = new TaskRepository(db);
      const sessionRepo = new SessionRepository(db);

      const task = await taskRepo.findById(id);

      if (!task) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Task not found',
          },
        });
      }

      // 获取任务的执行会话
      const sessions = await sessionRepo.getSessionsByTaskId(id);

      // 转换为前端需要的格式
      const agents = sessions.map(session => ({
        type: session.agentType,
        status: session.outcome === 'success' ? 'completed' :
                session.outcome === 'failure' ? 'error' :
                session.outcome === 'partial' ? 'running' : 'pending',
        message: session.message,
        timestamp: session.endedAt || session.startedAt,
      }));

      // 转换为日志格式
      const logs = sessions.map(session => ({
        time: new Date(session.startedAt).toLocaleTimeString('zh-CN'),
        agent: session.agentType,
        message: session.message,
      }));

      res.json({
        success: true,
        data: {
          ...task,
          agents,
          logs,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 更新任务
  router.patch('/tasks/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const db = Database.getInstance();
      const taskRepo = new TaskRepository(db);

      const task = await taskRepo.update(id, updates);
      if (!task) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Task not found',
          },
        });
      }

      res.json({
        success: true,
        data: task,
      });
    } catch (error) {
      next(error);
    }
  });

  // 更新任务状态
  router.patch('/tasks/:id/status', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const db = Database.getInstance();
      const taskRepo = new TaskRepository(db);

      const task = await taskRepo.update(id, { status });
      if (!task) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Task not found',
          },
        });
      }

      res.json({
        success: true,
        data: task,
      });
    } catch (error) {
      next(error);
    }
  });

  // 删除任务
  router.delete('/tasks/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const db = Database.getInstance();
      const taskRepo = new TaskRepository(db);

      const deleted = await taskRepo.deleteById(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Task not found',
          },
        });
      }

      res.json({
        success: true,
        data: { id },
      });
    } catch (error) {
      next(error);
    }
  });

  // Agent 列表
  router.get('/agents', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const agents = Array.from(agentStore.values());

      res.json({
        success: true,
        data: {
          agents,
          total: agents.length,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 获取 Agent 详情
  router.get('/agents/:type', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { type } = req.params;

      const agent = agentStore.get(type);

      if (!agent) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Agent not found',
          },
        });
      }

      res.json({
        success: true,
        data: agent,
      });
    } catch (error) {
      next(error);
    }
  });

  // 启动 Agent
  router.post('/agents/:type/start', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { type } = req.params;

      const agent = agentStore.get(type);

      if (!agent) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Agent not found',
          },
        });
      }

      agent.status = 'running';
      agent.lastActivity = new Date().toISOString();
      agentStore.set(type, agent);

      res.json({
        success: true,
        data: agent,
      });
    } catch (error) {
      next(error);
    }
  });

  // 停止 Agent
  router.post('/agents/:type/stop', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { type } = req.params;

      const agent = agentStore.get(type);

      if (!agent) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Agent not found',
          },
        });
      }

      agent.status = 'stopped';
      agent.lastActivity = new Date().toISOString();
      agentStore.set(type, agent);

      res.json({
        success: true,
        data: agent,
      });
    } catch (error) {
      next(error);
    }
  });

  // Agent 日志
  router.get('/agents/:type/logs', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { type } = req.params;

      const agent = agentStore.get(type);

      if (!agent) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Agent not found',
          },
        });
      }

      res.json({
        success: true,
        data: {
          logs: agent.logs,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 域列表
  router.get('/domains', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      // TODO: 从数据库获取域列表
      const domains = [
        {
          id: 'DOMAIN-001',
          name: '用户认证模块',
          description: '用户登录、注册、权限管理',
          status: 'done',
          progress: 100,
          dependencies: [] as string[],
          passes: true,
          healthScore: 95,
          createdAt: '2024-01-10T10:00:00Z',
          updatedAt: '2024-01-15T10:00:00Z',
        },
        {
          id: 'DOMAIN-002',
          name: '实时通信模块',
          description: 'WebSocket 连接管理和消息推送',
          status: 'in_progress',
          progress: 65,
          dependencies: ['DOMAIN-001'],
          passes: true,
          healthScore: 78,
          createdAt: '2024-01-12T10:00:00Z',
          updatedAt: '2024-01-17T10:00:00Z',
        },
        {
          id: 'DOMAIN-003',
          name: '任务调度系统',
          description: '任务队列、Agent 执行和状态管理',
          status: 'blocked',
          progress: 30,
          dependencies: ['DOMAIN-002'],
          passes: false,
          healthScore: 45,
          blockedReason: '等待 API Key 提供',
          createdAt: '2024-01-14T10:00:00Z',
          updatedAt: '2024-01-17T10:00:00Z',
        },
        {
          id: 'DOMAIN-004',
          name: '数据分析模块',
          description: '数据可视化和报表生成',
          status: 'pending',
          progress: 0,
          dependencies: ['DOMAIN-001'],
          passes: true,
          healthScore: 0,
          createdAt: '2024-01-16T10:00:00Z',
          updatedAt: '2024-01-16T10:00:00Z',
        },
        {
          id: 'DOMAIN-005',
          name: 'API 网关',
          description: 'API 路由和认证中间件',
          status: 'dev_complete',
          progress: 90,
          dependencies: [] as string[],
          passes: true,
          healthScore: 85,
          createdAt: '2024-01-11T10:00:00Z',
          updatedAt: '2024-01-16T10:00:00Z',
        },
      ];

      const statistics = {
        total: domains.length,
        pending: domains.filter(d => d.status === 'pending').length,
        in_progress: domains.filter(d => d.status === 'in_progress').length,
        dev_complete: domains.filter(d => d.status === 'dev_complete').length,
        verifying: domains.filter(d => d.status === 'verifying').length,
        healing: domains.filter(d => d.status === 'healing').length,
        done: domains.filter(d => d.status === 'done').length,
        blocked: domains.filter(d => d.status === 'blocked').length,
      };

      res.json({
        success: true,
        data: { domains, statistics },
      });
    } catch (error) {
      next(error);
    }
  });

  // 知识库列表
  router.get('/knowledge', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      // TODO: 从数据库获取知识库数据
      const knowledgeData = {
        entries: [
          {
            id: 'TEC-001',
            title: 'WebSocket 连接稳定性',
            summary: '使用心跳机制和指数退避保持连接稳定',
            content: '# WebSocket 连接稳定性\n\n## 问题\n连接断开后无法自动重连\n\n## 解决方案\n添加心跳机制...',
            tags: ['websocket', 'realtime', 'connection'],
            type: 'technical',
            relatedDomains: ['DOMAIN-002'],
            usageCount: 15,
            helpfulnessScore: 12,
            createdAt: '2024-01-15T10:00:00Z',
            updatedAt: '2024-01-17T10:00:00Z',
          },
          {
            id: 'TEC-002',
            title: 'JWT Token 管理',
            summary: '安全地存储和刷新 JWT Token',
            content: '# JWT Token 管理\n\n## 最佳实践\n...',
            tags: ['auth', 'jwt', 'security'],
            type: 'technical',
            relatedDomains: ['DOMAIN-001'],
            usageCount: 23,
            helpfulnessScore: 18,
            createdAt: '2024-01-14T10:00:00Z',
            updatedAt: '2024-01-16T10:00:00Z',
          },
          {
            id: 'PAT-001',
            title: 'React 状态管理模式',
            summary: '使用 Context + useReducer 进行状态管理',
            content: '# React 状态管理模式\n\n...',
            tags: ['react', 'state', 'pattern'],
            type: 'pattern',
            relatedDomains: ['DOMAIN-003'],
            usageCount: 8,
            helpfulnessScore: 6,
            createdAt: '2024-01-16T10:00:00Z',
            updatedAt: '2024-01-17T10:00:00Z',
          },
        ],
        statistics: {
          totalEntries: 3,
          byType: {
            technical: 2,
            pattern: 1,
            best_practice: 0,
          },
          totalUsage: 46,
          avgHelpfulness: 12,
        },
        tags: ['websocket', 'realtime', 'connection', 'auth', 'jwt', 'security', 'react', 'state', 'pattern'],
      };

      res.json({
        success: true,
        data: knowledgeData,
      });
    } catch (error) {
      next(error);
    }
  });

  // 健康报告
  router.get('/health/report', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      // TODO: 从数据库获取健康报告
      const report = {
        overallScore: 85,
        dimensions: {
          testHealth: { score: 90, status: 'pass' },
          security: { score: 85, status: 'pass' },
          codeQuality: { score: 80, status: 'pass' },
          architecture: { score: 85, status: 'pass' },
          performance: { score: 85, status: 'pass' },
        },
        issues: [],
        lastUpdated: new Date().toISOString(),
      };

      res.json({
        success: true,
        data: report,
      });
    } catch (error) {
      next(error);
    }
  });

  // Agent 会话列表
  router.get('/sessions', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { limit = 50, offset = 0 } = req.query;

      const allSessions = Array.from(sessionStore.values());
      const sessions = allSessions.slice(Number(offset), Number(offset) + Number(limit));

      res.json({
        success: true,
        data: {
          sessions,
          total: allSessions.length,
          limit: Number(limit),
          offset: Number(offset),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 创建会话
  router.post('/sessions', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { task, agentType } = req.body;

      const session: Session = {
        id: `SESSION-${uuidv4().substring(0, 8).toUpperCase()}`,
        task,
        agentType,
        status: 'created',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      sessionStore.set(session.id, session);

      res.status(201).json({
        success: true,
        data: session,
      });
    } catch (error) {
      next(error);
    }
  });

  // 获取会话详情
  router.get('/sessions/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const session = sessionStore.get(id);

      if (!session) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Session not found',
          },
        });
      }

      res.json({
        success: true,
        data: session,
      });
    } catch (error) {
      next(error);
    }
  });

  // 删除会话
  router.delete('/sessions/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const deleted = sessionStore.delete(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Session not found',
          },
        });
      }

      res.json({
        success: true,
        data: { id },
      });
    } catch (error) {
      next(error);
    }
  });

  // 处理人类介入
  router.post('/human-action/:actionId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { actionId } = req.params;
      const { action } = req.body;

      // TODO: 处理人类介入响应
      // action: 'approve' | 'reject' | 'clarify'

      res.json({
        success: true,
        data: {
          actionId,
          action,
          processedAt: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 启动/停止系统
  router.post('/system/control', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { action } = req.body;

      if (!['start', 'pause', 'resume', 'stop'].includes(action)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid action. Must be start, pause, resume, or stop',
          },
        });
      }

      // TODO: 执行系统控制

      res.json({
        success: true,
        data: {
          action,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 系统指标
  router.get('/metrics', (_req: Request, res: Response) => {
    const memoryUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();

    const metricsData = {
      requests: {
        total: 0,
        successful: 0,
        failed: 0,
      },
      responseTime: {
        avg: 0,
        min: 0,
        max: 0,
        p95: 0,
      },
      errorRate: 0,
      system: {
        memory: {
          heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
          heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
          rss: Math.round(memoryUsage.rss / 1024 / 1024),
        },
        cpu: {
          user: cpuUsage.user,
          system: cpuUsage.system,
        },
        uptime: process.uptime(),
      },
      timestamp: new Date().toISOString(),
    };

    res.json({
      success: true,
      data: metricsData,
    });
  });

  // Prometheus 格式指标
  router.get('/metrics/prometheus', (_req: Request, res: Response) => {
    const memoryUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();

    const prometheusMetrics = `# HELP ai_coding_requests_total Total number of requests
# TYPE ai_coding_requests_total counter
ai_coding_requests_total 0

# HELP ai_coding_memory_heap_used_bytes Heap memory used in bytes
# TYPE ai_coding_memory_heap_used_bytes gauge
ai_coding_memory_heap_used_bytes ${memoryUsage.heapUsed}

# HELP ai_coding_memory_heap_total_bytes Total heap memory in bytes
# TYPE ai_coding_memory_heap_total_bytes gauge
ai_coding_memory_heap_total_bytes ${memoryUsage.heapTotal}

# HELP ai_coding_memory_rss_bytes Resident set size in bytes
# TYPE ai_coding_memory_rss_bytes gauge
ai_coding_memory_rss_bytes ${memoryUsage.rss}

# HELP ai_coding_cpu_user_seconds_total Total user CPU time
# TYPE ai_coding_cpu_user_seconds_total counter
ai_coding_cpu_user_seconds_total ${cpuUsage.user / 1000000}

# HELP ai_coding_cpu_system_seconds_total Total system CPU time
# TYPE ai_coding_cpu_system_seconds_total counter
ai_coding_cpu_system_seconds_total ${cpuUsage.system / 1000000}

# HELP ai_coding_uptime_seconds Service uptime in seconds
# TYPE ai_coding_uptime_seconds gauge
ai_coding_uptime_seconds ${Math.floor(process.uptime())}
`;

    res.set('Content-Type', 'text/plain');
    res.send(prometheusMetrics);
  });

  // 系统日志列表
  router.get('/logs', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { limit = 100 } = req.query;

      const db = Database.getInstance();
      const sessionRepo = new SessionRepository(db);

      const sessions = await sessionRepo.getRecentSessions(Number(limit));

      // 转换为日志格式
      const logs = sessions.map(session => ({
        id: session.id,
        level: session.outcome === 'success' ? 'info' :
               session.outcome === 'failure' ? 'error' : 'warn',
        message: `[${session.agentType}] ${session.message}`,
        timestamp: session.startedAt,
        taskId: session.taskId,
        agentType: session.agentType,
      }));

      res.json({
        success: true,
        data: {
          logs,
          total: logs.length,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // LLM 测试接口
  router.post('/llm/test', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { message = '你好，请简单介绍一下你自己' } = req.body;

      const llmService = new LLMService();

      const result = await llmService.complete([
        { role: 'user', content: message }
      ]);

      if (result.success) {
        res.json({
          success: true,
          data: {
            content: result.data.content,
            model: result.data.model,
            usage: result.data.usage,
          },
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.error,
        });
      }
    } catch (error) {
      next(error);
    }
  });

  // LLM 配置状态
  router.get('/llm/config', (_req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        provider: 'anthropic',
        model: process.env['ANTHROPIC_MODEL'] || 'glm-5',
        baseUrl: process.env['ANTHROPIC_BASE_URL'] ? '(configured)' : '(default)',
        apiKey: process.env['ANTHROPIC_API_KEY'] ? '(configured)' : '(not set)',
      },
    });
  });

  // ============================================================
  // Human Action API - 人类介入接口
  // ============================================================

  // 获取所有待处理的人类介入请求
  router.get('/human-actions', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { limit = 50, offset = 0 } = req.query;

      const db = Database.getInstance();
      const actionRepo = new HumanActionRepository(db);
      const taskRepo = new TaskRepository(db);
      const sessionRepo = new SessionRepository(db);
      const service = new HumanActionService(actionRepo, taskRepo, sessionRepo);

      const actions = await service.getPendingActions();

      // 获取每个 action 关联的任务信息
      const actionsWithTask = await Promise.all(
        actions.map(async (action) => {
          if (action.taskId) {
            const task = await taskRepo.findById(action.taskId);
            return {
              ...action,
              taskName: task?.name || null,
              taskDescription: task?.description || null,
            };
          }
          return { ...action, taskName: null, taskDescription: null };
        })
      );

      res.json({
        success: true,
        data: {
          actions: actionsWithTask.slice(Number(offset), Number(offset) + Number(limit)),
          total: actions.length,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 获取单个介入请求详情
  router.get('/human-actions/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const db = Database.getInstance();
      const actionRepo = new HumanActionRepository(db);
      const taskRepo = new TaskRepository(db);
      const sessionRepo = new SessionRepository(db);
      const service = new HumanActionService(actionRepo, taskRepo, sessionRepo);

      const action = await service.getActionById(id);

      if (!action) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Human action not found',
          },
        });
      }

      // 获取关联的任务信息
      let taskInfo: { name: string; description: string } | null = null;
      if (action.taskId) {
        const task = await taskRepo.findById(action.taskId);
        if (task) {
          taskInfo = {
            name: task.name,
            description: task.description,
          };
        }
      }

      res.json({
        success: true,
        data: {
          ...action,
          taskName: taskInfo ? taskInfo.name : null,
          taskDescription: taskInfo ? taskInfo.description : null,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 创建新的人类介入请求
  router.post('/human-actions', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { taskId, type, title, description, options, defaultOption } = req.body;

      // 验证必填字段
      if (!type || !title) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'type and title are required',
          },
        });
      }

      // 验证类型
      const validTypes = ['choice', 'input', 'resource', 'decision', 'clarification', 'fix_failed'];
      if (!validTypes.includes(type)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: `Invalid type. Must be one of: ${validTypes.join(', ')}`,
          },
        });
      }

      const db = Database.getInstance();
      const actionRepo = new HumanActionRepository(db);
      const taskRepo = new TaskRepository(db);
      const sessionRepo = new SessionRepository(db);
      const service = new HumanActionService(actionRepo, taskRepo, sessionRepo);

      const action = await service.createAction({
        taskId,
        type,
        title,
        description,
        options,
        defaultOption,
      });

      res.status(201).json({
        success: true,
        data: action,
      });
    } catch (error) {
      next(error);
    }
  });

  // 响应介入请求
  router.post('/human-actions/:id/respond', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { responseType, selectedOption, inputValue, resourceValue, notes } = req.body;

      // 验证必填字段
      if (!responseType) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'responseType is required',
          },
        });
      }

      const db = Database.getInstance();
      const actionRepo = new HumanActionRepository(db);
      const taskRepo = new TaskRepository(db);
      const sessionRepo = new SessionRepository(db);
      const service = new HumanActionService(actionRepo, taskRepo, sessionRepo);

      try {
        const result = await service.respond(id, {
          responseType,
          selectedOption,
          inputValue,
          resourceValue,
          notes,
        });

        res.json({
          success: true,
          data: result,
        });
      } catch (err) {
        if (err instanceof Error && err.message.includes('已经被响应')) {
          return res.status(409).json({
            success: false,
            error: {
              code: 'CONFLICT',
              message: err.message,
            },
          });
        }
        if (err instanceof Error && err.message.includes('不存在')) {
          return res.status(404).json({
            success: false,
            error: {
              code: 'NOT_FOUND',
              message: err.message,
            },
          });
        }
        throw err;
      }
    } catch (error) {
      next(error);
    }
  });

  // 获取任务相关的介入请求
  router.get('/human-actions/task/:taskId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { taskId } = req.params;

      const db = Database.getInstance();
      const actionRepo = new HumanActionRepository(db);
      const taskRepo = new TaskRepository(db);
      const sessionRepo = new SessionRepository(db);
      const service = new HumanActionService(actionRepo, taskRepo, sessionRepo);

      const actions = await service.getActionsByTaskId(taskId);

      res.json({
        success: true,
        data: {
          actions,
          total: actions.length,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 废弃任务（标记任务为 cancelled 并关闭介入请求）
  router.post('/human-actions/:id/discard', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const db = Database.getInstance();
      const actionRepo = new HumanActionRepository(db);
      const taskRepo = new TaskRepository(db);
      const sessionRepo = new SessionRepository(db);
      const service = new HumanActionService(actionRepo, taskRepo, sessionRepo);

      const action = await actionRepo.findById(id);
      if (!action) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Human action not found',
          },
        });
      }

      // 标记介入请求为已响应
      await actionRepo.respond(id, {
        responseType: 'system',
        responseValue: 'discarded',
      });

      // 如果有关联任务，将其标记为 cancelled
      if (action.taskId) {
        await taskRepo.update(action.taskId, { status: Status.CANCELLED });
      }

      res.json({
        success: true,
        data: {
          message: '任务已废弃',
          actionId: id,
          taskId: action.taskId,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 延后处理（保持请求状态但关闭弹窗）
  router.post('/human-actions/:id/defer', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const db = Database.getInstance();
      const actionRepo = new HumanActionRepository(db);

      const action = await actionRepo.findById(id);
      if (!action) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Human action not found',
          },
        });
      }

      res.json({
        success: true,
        data: {
          message: '已延后处理',
          actionId: id,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}