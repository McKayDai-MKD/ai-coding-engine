/**
 * Notification Service 测试
 *
 * 严格 TDD：一次一个测试
 */

import { NotificationService, NotificationChannel, Notification } from '../../src/services/notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    service = new NotificationService();
  });

  describe('实例创建', () => {
    it('应该创建 NotificationService 实例', () => {
      expect(service).toBeDefined();
    });
  });

  describe('通道管理', () => {
    it('应该注册通知通道', () => {
      const channel: NotificationChannel = {
        type: 'email',
        config: { host: 'smtp.example.com', port: 587 },
        send: jest.fn(),
      };

      service.registerChannel(channel);

      expect(service.hasChannel('email')).toBe(true);
    });

    it('应该移除通知通道', () => {
      const channel: NotificationChannel = {
        type: 'email',
        config: {},
        send: jest.fn(),
      };

      service.registerChannel(channel);
      service.removeChannel('email');

      expect(service.hasChannel('email')).toBe(false);
    });

    it('应该列出所有通道', () => {
      service.registerChannel({ type: 'email', config: {}, send: jest.fn() });
      service.registerChannel({ type: 'slack', config: {}, send: jest.fn() });

      const channels = service.getChannels();

      expect(channels).toHaveLength(2);
      expect(channels).toContain('email');
      expect(channels).toContain('slack');
    });
  });

  describe('发送通知', () => {
    it('应该发送通知到指定通道', async () => {
      const mockSend = jest.fn().mockResolvedValue({ success: true });
      service.registerChannel({
        type: 'email',
        config: {},
        send: mockSend,
      });

      const notification: Notification = {
        to: 'user@example.com',
        subject: 'Test',
        message: 'Hello World',
      };

      const result = await service.send('email', notification);

      expect(mockSend).toHaveBeenCalledWith(notification);
      expect(result.success).toBe(true);
    });

    it('应该处理发送失败', async () => {
      const mockSend = jest.fn().mockRejectedValue(new Error('Send failed'));
      service.registerChannel({
        type: 'email',
        config: {},
        send: mockSend,
      });

      const notification: Notification = {
        to: 'user@example.com',
        subject: 'Test',
        message: 'Hello',
      };

      await expect(service.send('email', notification)).rejects.toThrow('Send failed');
    });

    it('应该抛出错误当通道不存在', async () => {
      const notification: Notification = {
        to: 'user@example.com',
        subject: 'Test',
        message: 'Hello',
      };

      await expect(service.send('nonexistent', notification)).rejects.toThrow('Channel not found');
    });
  });

  describe('广播通知', () => {
    it('应该发送通知到所有通道', async () => {
      const mockEmailSend = jest.fn().mockResolvedValue({ success: true });
      const mockSlackSend = jest.fn().mockResolvedValue({ success: true });

      service.registerChannel({ type: 'email', config: {}, send: mockEmailSend });
      service.registerChannel({ type: 'slack', config: {}, send: mockSlackSend });

      const notification: Notification = {
        to: 'all',
        subject: 'Broadcast',
        message: 'To everyone',
      };

      const results = await service.broadcast(notification);

      expect(results).toHaveLength(2);
      expect(mockEmailSend).toHaveBeenCalled();
      expect(mockSlackSend).toHaveBeenCalled();
    });
  });

  describe('通知历史', () => {
    it('应该记录通知历史', async () => {
      const mockSend = jest.fn().mockResolvedValue({ success: true });
      service.registerChannel({ type: 'email', config: {}, send: mockSend });

      await service.send('email', {
        to: 'user@example.com',
        subject: 'Test',
        message: 'Hello',
      });

      const history = service.getHistory();

      expect(history).toHaveLength(1);
      expect(history[0].channel).toBe('email');
    });

    it('应该限制历史记录数量', async () => {
      const mockSend = jest.fn().mockResolvedValue({ success: true });
      service.registerChannel({ type: 'email', config: {}, send: mockSend });

      // 发送 150 条通知
      for (let i = 0; i < 150; i++) {
        await service.send('email', {
          to: `user${i}@example.com`,
          subject: `Test ${i}`,
          message: 'Hello',
        });
      }

      const history = service.getHistory();

      // 默认限制 100 条
      expect(history.length).toBeLessThanOrEqual(100);
    });
  });
});