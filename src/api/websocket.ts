import { WebSocketServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'http';
import type { Server } from 'http';
import type { WebSocketMessage, WebSocketResponse } from '../types';

/**
 * WebSocket 客户端
 */
interface WebSocketClient {
  ws: WebSocket;
  id: string;
  subscriptions: Set<string>;
  connectedAt: Date;
}

/**
 * WebSocket 服务
 */
export class WebSocketService {
  private wss: WebSocketServer;
  private clients: Map<WebSocket, WebSocketClient> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;

  constructor(server?: Server) {
    this.wss = new WebSocketServer({ server });
    this.setupServer();
    this.startHeartbeat();
  }

  /**
   * 设置 WebSocket 服务器
   */
  private setupServer(): void {
    this.wss.on('connection', (ws: WebSocket, _request: IncomingMessage) => {
      const clientId = this.generateClientId();
      const client: WebSocketClient = {
        ws,
        id: clientId,
        subscriptions: new Set(),
        connectedAt: new Date(),
      };

      this.clients.set(ws, client);
      console.log(`[WS] Client connected: ${clientId}`);

      // 发送连接确认
      this.send(ws, {
        type: 'connected',
        payload: { clientId },
      });

      ws.on('message', (data: Buffer) => {
        try {
          const message = JSON.parse(data.toString()) as WebSocketMessage;
          this.handleMessage(ws, message);
        } catch (error: unknown) {
          console.error('[WS] Failed to parse message:', error);
          this.sendError(ws, 'Invalid message format');
        }
      });

      ws.on('close', () => {
        this.clients.delete(ws);
        console.log(`[WS] Client disconnected: ${clientId}`);
      });

      ws.on('error', (error: Error) => {
        console.error(`[WS] Client error ${clientId}:`, error);
        this.clients.delete(ws);
      });

      // 心跳检测
      ws.on('pong', () => {
        const client = this.clients.get(ws);
        if (client) {
          (ws as WebSocket & { isAlive: boolean }).isAlive = true;
        }
      });
    });
  }

  /**
   * 处理消息
   */
  private handleMessage(ws: WebSocket, message: WebSocketMessage): void {
    const client = this.clients.get(ws);
    if (!client) return;

    switch (message.type) {
      case 'subscribe':
        this.handleSubscribe(ws, message);
        break;

      case 'unsubscribe':
        this.handleUnsubscribe(ws, message);
        break;

      case 'ping':
        this.send(ws, { type: 'pong', payload: {} });
        break;

      default:
        this.sendError(ws, `Unknown message type: ${(message as { type: string }).type}`);
    }
  }

  /**
   * 处理订阅
   */
  private handleSubscribe(ws: WebSocket, message: WebSocketMessage): void {
    const client = this.clients.get(ws);
    if (!client) return;

    const { channel } = message.payload as { channel: string };
    client.subscriptions.add(channel);

    this.send(ws, {
      type: 'subscribed',
      payload: { channel },
    });
  }

  /**
   * 处理取消订阅
   */
  private handleUnsubscribe(ws: WebSocket, message: WebSocketMessage): void {
    const client = this.clients.get(ws);
    if (!client) return;

    const { channel } = message.payload as { channel: string };
    client.subscriptions.delete(channel);

    this.send(ws, {
      type: 'unsubscribed',
      payload: { channel },
    });
  }

  /**
   * 发送消息
   */
  private send(ws: WebSocket, message: WebSocketResponse): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  /**
   * 发送错误消息
   */
  private sendError(ws: WebSocket, error: string): void {
    this.send(ws, {
      type: 'error',
      payload: { message: error },
    });
  }

  /**
   * 广播到频道
   */
  broadcast(channel: string, type: string, payload: unknown): void {
    const message: WebSocketResponse = { type: type as WebSocketResponse['type'], payload: payload as Record<string, unknown> };

    for (const [ws, client] of this.clients) {
      if (client.subscriptions.has(channel)) {
        this.send(ws, message);
      }
    }
  }

  /**
   * 广播到所有客户端
   */
  broadcastAll(type: string, payload: unknown): void {
    const message: WebSocketResponse = { type: type as WebSocketResponse['type'], payload: payload as Record<string, unknown> };

    for (const [ws] of this.clients) {
      this.send(ws, message);
    }
  }

  /**
   * 推送任务更新
   */
  pushTaskUpdate(task: unknown): void {
    this.broadcast('tasks', 'taskUpdated', task);
  }

  /**
   * 推送域更新
   */
  pushDomainUpdate(domain: unknown): void {
    this.broadcast('domains', 'domainUpdated', domain);
  }

  /**
   * 推送健康报告更新
   */
  pushHealthUpdate(report: unknown): void {
    this.broadcast('health', 'healthUpdated', report);
  }

  /**
   * 推送 Agent 会话更新
   */
  pushSessionUpdate(session: unknown): void {
    this.broadcast('sessions', 'sessionUpdated', session);
  }

  /**
   * 推送系统通知
   */
  pushNotification(notification: {
    level: 'info' | 'warning' | 'error';
    title: string;
    message: string;
  }): void {
    this.broadcastAll('notification', notification);
  }

  /**
   * 启动心跳检测
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      for (const [ws, client] of this.clients) {
        if ((ws as WebSocket & { isAlive?: boolean }).isAlive === false) {
          ws.terminate();
          this.clients.delete(ws);
          continue;
        }

        (ws as WebSocket & { isAlive?: boolean }).isAlive = false;
        ws.ping();
      }
    }, 30000); // 30秒心跳
  }

  /**
   * 生成客户端 ID
   */
  private generateClientId(): string {
    return `CLIENT-${Date.now().toString(36).toUpperCase()}`;
  }

  /**
   * 获取连接数
   */
  getConnectedCount(): number {
    return this.clients.size;
  }

  /**
   * 关闭服务
   */
  close(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    for (const [ws] of this.clients) {
      ws.close();
    }

    this.wss.close();
  }
}