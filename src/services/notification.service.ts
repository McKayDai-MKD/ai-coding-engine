/**
 * Notification Service - 通知服务
 *
 * 支持多通道通知发送
 */

/**
 * 通知结构
 */
export interface Notification {
  to: string;
  subject: string;
  message: string;
  data?: Record<string, unknown>;
}

/**
 * 发送结果
 */
export interface SendResult {
  success: boolean;
  error?: string;
  timestamp?: string;
}

/**
 * 通知通道
 */
export interface NotificationChannel {
  type: string;
  config: Record<string, unknown>;
  send: (notification: Notification) => Promise<SendResult>;
}

/**
 * 历史记录项
 */
interface HistoryItem {
  channel: string;
  notification: Notification;
  result: SendResult;
  timestamp: string;
}

/**
 * Notification Service
 */
export class NotificationService {
  private channels: Map<string, NotificationChannel> = new Map();
  private history: HistoryItem[] = [];
  private maxHistorySize = 100;

  /**
   * 注册通道
   */
  registerChannel(channel: NotificationChannel): void {
    this.channels.set(channel.type, channel);
  }

  /**
   * 移除通道
   */
  removeChannel(type: string): void {
    this.channels.delete(type);
  }

  /**
   * 检查通道是否存在
   */
  hasChannel(type: string): boolean {
    return this.channels.has(type);
  }

  /**
   * 获取所有通道类型
   */
  getChannels(): string[] {
    return Array.from(this.channels.keys());
  }

  /**
   * 发送通知
   */
  async send(channelType: string, notification: Notification): Promise<SendResult> {
    const channel = this.channels.get(channelType);

    if (!channel) {
      throw new Error('Channel not found');
    }

    const result = await channel.send(notification);

    // 记录历史
    this.addToHistory({
      channel: channelType,
      notification,
      result,
      timestamp: new Date().toISOString(),
    });

    return result;
  }

  /**
   * 广播到所有通道
   */
  async broadcast(notification: Notification): Promise<SendResult[]> {
    const results: SendResult[] = [];

    for (const [type, channel] of this.channels) {
      try {
        const result = await channel.send(notification);
        results.push(result);

        this.addToHistory({
          channel: type,
          notification,
          result,
          timestamp: new Date().toISOString(),
        });
      } catch (error) {
        const errorResult: SendResult = {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
        results.push(errorResult);

        this.addToHistory({
          channel: type,
          notification,
          result: errorResult,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return results;
  }

  /**
   * 获取历史记录
   */
  getHistory(): HistoryItem[] {
    return [...this.history];
  }

  /**
   * 添加到历史记录
   */
  private addToHistory(item: HistoryItem): void {
    this.history.push(item);

    // 限制历史记录大小
    if (this.history.length > this.maxHistorySize) {
      this.history = this.history.slice(-this.maxHistorySize);
    }
  }
}

/**
 * 工厂函数
 */
export function createNotificationService(): NotificationService {
  return new NotificationService();
}