/**
 * StreamService - 流式响应服务
 *
 * 提供流创建、数据推送、订阅、SSE 格式转换功能
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * 流数据
 */
interface StreamData {
  type: string;
  content: any;
  timestamp: Date;
}

/**
 * 流信息
 */
interface StreamInfo {
  id: string;
  sessionId: string;
  buffer: StreamData[];
  subscribers: Set<(data: StreamData) => void>;
  closeCallbacks: Set<() => void>;
  createdAt: Date;
}

/**
 * StreamService 流式服务
 */
class StreamService {
  private streams: Map<string, StreamInfo> = new Map();

  create(sessionId: string): string {
    const streamId = `stream-${uuidv4().substring(0, 8)}`;

    this.streams.set(streamId, {
      id: streamId,
      sessionId,
      buffer: [],
      subscribers: new Set(),
      closeCallbacks: new Set(),
      createdAt: new Date(),
    });

    return streamId;
  }

  exists(streamId: string): boolean {
    return this.streams.has(streamId);
  }

  push(streamId: string, data: { type: string; content: any }): void {
    const stream = this.streams.get(streamId);
    if (!stream) return;

    const streamData: StreamData = {
      ...data,
      timestamp: new Date(),
    };

    stream.buffer.push(streamData);

    // 通知所有订阅者
    stream.subscribers.forEach(callback => callback(streamData));
  }

  getBuffer(streamId: string): StreamData[] {
    const stream = this.streams.get(streamId);
    return stream?.buffer || [];
  }

  subscribe(
    streamId: string,
    onData: (data: StreamData) => void,
    onClose?: () => void
  ): () => void {
    const stream = this.streams.get(streamId);
    if (!stream) return () => {};

    stream.subscribers.add(onData);
    if (onClose) {
      stream.closeCallbacks.add(onClose);
    }

    // 返回取消订阅函数
    return () => {
      stream.subscribers.delete(onData);
      if (onClose) {
        stream.closeCallbacks.delete(onClose);
      }
    };
  }

  close(streamId: string): void {
    const stream = this.streams.get(streamId);
    if (!stream) return;

    // 通知所有关闭回调
    stream.closeCallbacks.forEach(callback => callback());

    // 删除流
    this.streams.delete(streamId);
  }

  toSSE(data: { type: string; content: any }): string {
    return `data: ${JSON.stringify(data)}\n\n`;
  }

  getSessionStreams(sessionId: string): string[] {
    const result: string[] = [];
    for (const [id, stream] of this.streams) {
      if (stream.sessionId === sessionId) {
        result.push(id);
      }
    }
    return result;
  }
}

/**
 * 创建 StreamService 实例
 */
export function createStreamService(): StreamService {
  return new StreamService();
}