/**
 * WebSocket E2E 测试
 *
 * 严格 TDD：一次一个测试
 */

import { createServer } from 'http';
import express from 'express';
import { WebSocket } from 'ws';
import { WebSocketService } from '../../src/api/websocket';

describe('WebSocket E2E', () => {
  let app: express.Application;
  let server: ReturnType<typeof createServer>;
  let wsService: WebSocketService;

  beforeEach((done) => {
    app = express();
    server = createServer(app);
    wsService = new WebSocketService(server);

    server.listen(0, () => {
      done();
    });
  });

  afterEach((done) => {
    wsService.close();
    server.close(() => {
      done();
    });
  });

  describe('连接', () => {
    it('应该接受 WebSocket 连接', (done) => {
      const address = server.address() as { port: number };
      const ws = new WebSocket(`ws://localhost:${address.port}`);

      ws.on('open', () => {
        expect(ws.readyState).toBe(WebSocket.OPEN);
        ws.close();
        done();
      });
    });

    it('应该发送连接确认', (done) => {
      const address = server.address() as { port: number };
      const ws = new WebSocket(`ws://localhost:${address.port}`);

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());
        expect(message.type).toBe('connected');
        expect(message.payload).toHaveProperty('clientId');
        ws.close();
        done();
      });
    });

    it('应该处理多个连接', (done) => {
      const address = server.address() as { port: number };
      const ws1 = new WebSocket(`ws://localhost:${address.port}`);
      const ws2 = new WebSocket(`ws://localhost:${address.port}`);

      let connected = 0;

      const onOpen = () => {
        connected++;
        if (connected === 2) {
          expect(wsService.getConnectedCount()).toBe(2);
          ws1.close();
          ws2.close();
          done();
        }
      };

      ws1.on('open', onOpen);
      ws2.on('open', onOpen);
    });
  });

  describe('消息', () => {
    it('应该处理 ping 消息', (done) => {
      const address = server.address() as { port: number };
      const ws = new WebSocket(`ws://localhost:${address.port}`);

      ws.on('open', () => {
        ws.send(JSON.stringify({ type: 'ping', payload: {} }));
      });

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());
        if (message.type === 'pong') {
          expect(message.type).toBe('pong');
          ws.close();
          done();
        }
      });
    });

    it('应该处理订阅消息', (done) => {
      const address = server.address() as { port: number };
      const ws = new WebSocket(`ws://localhost:${address.port}`);

      ws.on('open', () => {
        ws.send(JSON.stringify({ type: 'subscribe', payload: { channel: 'tasks' } }));
      });

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());
        if (message.type === 'subscribed') {
          expect(message.payload.channel).toBe('tasks');
          ws.close();
          done();
        }
      });
    });
  });
});