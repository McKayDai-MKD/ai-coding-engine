import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { createServer } from 'http';
import { config } from 'dotenv';

import { createApiRouter } from './api/routes';
import { WebSocketService } from './api/websocket';
import { Database } from './db/database';
import { createTaskExecutor } from './services/task-executor.service';

// 加载环境变量
config();

/**
 * 应用配置
 */
interface AppConfig {
  port: number;
  host: string;
  env: 'development' | 'production' | 'test';
}

/**
 * 应用类
 */
class Application {
  private app: express.Application;
  private server: ReturnType<typeof createServer>;
  private wsService: WebSocketService | null = null;
  private config: AppConfig;
  private taskExecutor = createTaskExecutor();

  constructor() {
    this.config = {
      port: parseInt(process.env.PORT || '3000', 10),
      host: process.env.HOST || '0.0.0.0',
      env: (process.env.NODE_ENV as AppConfig['env']) || 'development',
    };

    this.app = express();
    this.server = createServer(this.app);
  }

  /**
   * 初始化中间件
   */
  private setupMiddlewares(): void {
    // 安全中间件
    this.app.use(helmet({
      contentSecurityPolicy: this.config.env === 'production',
    }));

    // CORS
    this.app.use(cors({
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }));

    // 压缩
    this.app.use(compression());

    // 请求体解析
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // 日志
    if (this.config.env !== 'test') {
      this.app.use(morgan('combined'));
    }
  }

  /**
   * 设置路由
   */
  private setupRoutes(): void {
    // API 路由
    this.app.use('/api', createApiRouter());

    // 根路由
    this.app.get('/', (req, res) => {
      res.json({
        name: 'AI Coding Engineering System',
        version: process.env.npm_package_version || '1.0.0',
        status: 'running',
        timestamp: new Date().toISOString(),
      });
    });

    // 404 处理
    this.app.use((req, res) => {
      res.status(404).json({
        success: false,
        error: 'Not Found',
      });
    });

    // 错误处理
    this.app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.error('[Error]', err);

      res.status(500).json({
        success: false,
        error: this.config.env === 'production' ? 'Internal Server Error' : err.message,
      });
    });
  }

  /**
   * 初始化数据库
   */
  private async setupDatabase(): Promise<void> {
    const db = Database.getInstance();

    try {
      await db.ping();
      console.log('[DB] Database connected');
    } catch (error) {
      console.error('[DB] Failed to connect to database:', error);
      // 在开发环境中，数据库连接失败不阻止服务器启动
      if (this.config.env === 'production') {
        throw error;
      }
      console.log('[DB] Continuing without database in development mode');
    }
  }

  /**
   * 初始化 WebSocket
   */
  private setupWebSocket(): void {
    this.wsService = new WebSocketService(this.server);
    console.log('[WS] WebSocket server initialized');
  }

  /**
   * 启动应用
   */
  async start(): Promise<void> {
    try {
      // 初始化数据库
      await this.setupDatabase();

      // 设置中间件
      this.setupMiddlewares();

      // 设置路由
      this.setupRoutes();

      // 初始化 WebSocket
      this.setupWebSocket();

      // 启动任务执行器
      this.taskExecutor.start(5000);
      console.log('[TaskExecutor] Started with 5s interval');

      // 启动服务器
      this.server.listen(this.config.port, this.config.host, () => {
        console.log(`[Server] Running on http://${this.config.host}:${this.config.port}`);
        console.log(`[Server] Environment: ${this.config.env}`);
        console.log(`[Server] API: http://${this.config.host}:${this.config.port}/api`);
      });

      // 优雅关闭
      this.setupGracefulShutdown();

    } catch (error) {
      console.error('[Server] Failed to start:', error);
      process.exit(1);
    }
  }

  /**
   * 优雅关闭
   */
  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string) => {
      console.log(`[Server] ${signal} received, shutting down gracefully...`);

      // 停止任务执行器
      this.taskExecutor.stop();

      // 关闭 WebSocket
      if (this.wsService) {
        this.wsService.close();
      }

      // 关闭服务器
      this.server.close(() => {
        console.log('[Server] HTTP server closed');
      });

      // 关闭数据库连接
      const db = Database.getInstance();
      await db.close();

      console.log('[Server] Shutdown complete');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }
}

// 启动应用
const app = new Application();
app.start();

export { Application };