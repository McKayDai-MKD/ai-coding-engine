/**
 * WebSocket 集成测试
 *
 * 测试 WebSocket 连接和消息
 */

import { createServer } from 'http';
import express from 'express';
import { Server as SocketServer } from 'socket.io';
import { io as ioClient, Socket as ClientSocket } from 'socket.io-client';

describe('WebSocket Integration', () => {
  let httpServer: ReturnType<typeof createServer>;
  let ioServer: SocketServer;
  let clientSocket: ClientSocket;
  let serverPort: number;

  beforeAll((done) => {
    const app = express();
    httpServer = createServer(app);
    ioServer = new SocketServer(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
    });

    // 设置事件处理
    ioServer.on('connection', (socket) => {
      socket.on('message', (data) => {
        socket.emit('message', { echo: data });
      });

      socket.on('subscribe', (channel) => {
        socket.join(channel);
        socket.emit('subscribed', { channel });
      });

      socket.on('unsubscribe', (channel) => {
        socket.leave(channel);
        socket.emit('unsubscribed', { channel });
      });
    });

    httpServer.listen(() => {
      const address = httpServer.address();
      if (typeof address === 'object' && address !== null) {
        serverPort = address.port;
        done();
      }
    });
  });

  afterAll(() => {
    ioServer.close();
    httpServer.close();
  });

  beforeEach((done) => {
    clientSocket = ioClient(`http://localhost:${serverPort}`, {
      transports: ['websocket'],
      forceNew: true,
    });
    clientSocket.on('connect', done);
  });

  afterEach(() => {
    clientSocket.disconnect();
  });

  describe('Connection', () => {
    it('应该成功连接', (done) => {
      expect(clientSocket.connected).toBe(true);
      done();
    });
  });

  describe('Message', () => {
    it('应该发送和接收消息', (done) => {
      clientSocket.emit('message', 'hello');
      clientSocket.on('message', (data) => {
        expect(data.echo).toBe('hello');
        done();
      });
    });
  });

  describe('Subscribe', () => {
    it('应该订阅频道', (done) => {
      clientSocket.emit('subscribe', 'updates');
      clientSocket.on('subscribed', (data) => {
        expect(data.channel).toBe('updates');
        done();
      });
    });
  });

  describe('Unsubscribe', () => {
    it('应该取消订阅频道', (done) => {
      clientSocket.emit('subscribe', 'updates');
      clientSocket.on('subscribed', () => {
        clientSocket.emit('unsubscribe', 'updates');
        clientSocket.on('unsubscribed', (data) => {
          expect(data.channel).toBe('updates');
          done();
        });
      });
    });
  });
});