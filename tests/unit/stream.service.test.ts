/**
 * StreamService 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('StreamService', () => {
  describe('实例创建', () => {
    it('应该创建 StreamService 实例', () => {
      const { createStreamService } = require('../../src/services/stream.service');
      const stream = createStreamService();

      expect(stream).toBeDefined();
    });
  });

  describe('流创建', () => {
    it('应该创建流', () => {
      const { createStreamService } = require('../../src/services/stream.service');
      const stream = createStreamService();

      const streamId = stream.create('session-1');

      expect(streamId).toBeDefined();
      expect(typeof streamId).toBe('string');
    });

    it('应该检查流是否存在', () => {
      const { createStreamService } = require('../../src/services/stream.service');
      const stream = createStreamService();

      const streamId = stream.create('session-1');

      expect(stream.exists(streamId)).toBe(true);
      expect(stream.exists('nonexistent')).toBe(false);
    });
  });

  describe('数据推送', () => {
    it('应该推送数据到流', () => {
      const { createStreamService } = require('../../src/services/stream.service');
      const stream = createStreamService();

      const streamId = stream.create('session-1');
      stream.push(streamId, { type: 'text', content: 'Hello' });

      const data = stream.getBuffer(streamId);
      expect(data.length).toBe(1);
      expect(data[0].content).toBe('Hello');
    });

    it('应该推送多条数据', () => {
      const { createStreamService } = require('../../src/services/stream.service');
      const stream = createStreamService();

      const streamId = stream.create('session-1');
      stream.push(streamId, { type: 'text', content: 'Line 1' });
      stream.push(streamId, { type: 'text', content: 'Line 2' });
      stream.push(streamId, { type: 'text', content: 'Line 3' });

      const data = stream.getBuffer(streamId);
      expect(data.length).toBe(3);
    });
  });

  describe('订阅机制', () => {
    it('应该订阅流', () => {
      const { createStreamService } = require('../../src/services/stream.service');
      const stream = createStreamService();

      const streamId = stream.create('session-1');

      const received: any[] = [];
      stream.subscribe(streamId, (data) => {
        received.push(data);
      });

      stream.push(streamId, { type: 'text', content: 'Test' });

      expect(received.length).toBe(1);
      expect(received[0].content).toBe('Test');
    });

    it('应该取消订阅', () => {
      const { createStreamService } = require('../../src/services/stream.service');
      const stream = createStreamService();

      const streamId = stream.create('session-1');

      const received: any[] = [];
      const unsubscribe = stream.subscribe(streamId, (data) => {
        received.push(data);
      });

      stream.push(streamId, { type: 'text', content: 'Before' });
      unsubscribe();
      stream.push(streamId, { type: 'text', content: 'After' });

      expect(received.length).toBe(1);
      expect(received[0].content).toBe('Before');
    });
  });

  describe('流关闭', () => {
    it('应该关闭流', () => {
      const { createStreamService } = require('../../src/services/stream.service');
      const stream = createStreamService();

      const streamId = stream.create('session-1');
      stream.close(streamId);

      expect(stream.exists(streamId)).toBe(false);
    });

    it('关闭流应该通知订阅者', () => {
      const { createStreamService } = require('../../src/services/stream.service');
      const stream = createStreamService();

      const streamId = stream.create('session-1');

      let closed = false;
      stream.subscribe(streamId, () => {}, () => {
        closed = true;
      });

      stream.close(streamId);

      expect(closed).toBe(true);
    });
  });

  describe('SSE 格式', () => {
    it('应该生成 SSE 格式数据', () => {
      const { createStreamService } = require('../../src/services/stream.service');
      const stream = createStreamService();

      const sse = stream.toSSE({ type: 'text', content: 'Hello' });

      expect(sse).toContain('data:');
      expect(sse).toContain('Hello');
    });
  });
});