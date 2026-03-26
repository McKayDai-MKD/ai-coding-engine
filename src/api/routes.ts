import express, { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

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
 * 内存任务存储（开发阶段）
 */
const taskStore: Map<string, Task> = new Map();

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
  router.get('/dashboard', (_req: Request, res: Response) => {
    const agents = Array.from(agentStore.values());
    const tasks = Array.from(taskStore.values());

    const memoryUsage = process.memoryUsage();

    const dashboardData = {
      status: 'healthy',
      agents: {
        active: agents.filter(a => a.status === 'running').length,
        total: agents.length,
      },
      tasks: {
        pending: tasks.filter(t => t.status === 'pending').length,
        running: tasks.filter(t => t.status === 'running').length,
        completed: tasks.filter(t => t.status === 'completed').length,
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

      const allTasks = Array.from(taskStore.values());
      const tasks = allTasks.slice(Number(offset), Number(offset) + Number(limit));

      res.json({
        success: true,
        data: {
          tasks,
          total: allTasks.length,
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
      const { name, description, priority = 'medium', requirements } = req.body;

      if (!name) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Task name is required',
          },
        });
      }

      const task: Task = {
        id: `TASK-${uuidv4().substring(0, 8).toUpperCase()}`,
        name,
        description: description || '',
        status: 'pending',
        priority,
        requirements,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      taskStore.set(task.id, task);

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

      const task = taskStore.get(id);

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

  // 更新任务
  router.patch('/tasks/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const task = taskStore.get(id);
      if (!task) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Task not found',
          },
        });
      }

      const updatedTask = {
        ...task,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      taskStore.set(id, updatedTask);

      res.json({
        success: true,
        data: updatedTask,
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

      const task = taskStore.get(id);
      if (!task) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Task not found',
          },
        });
      }

      const updatedTask = {
        ...task,
        status,
        updatedAt: new Date().toISOString(),
      };

      taskStore.set(id, updatedTask);

      res.json({
        success: true,
        data: updatedTask,
      });
    } catch (error) {
      next(error);
    }
  });

  // 删除任务
  router.delete('/tasks/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const deleted = taskStore.delete(id);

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
      const domains: unknown[] = [];

      res.json({
        success: true,
        data: domains,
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

  return router;
}