/**
 * AlertService 测试
 *
 * 严格 TDD：一次一个测试
 */

describe('AlertService', () => {
  describe('实例创建', () => {
    it('应该创建 AlertService 实例', () => {
      const { createAlertService } = require('../../src/services/alert.service');
      const alert = createAlertService();

      expect(alert).toBeDefined();
    });
  });

  describe('告警创建', () => {
    it('应该创建告警', () => {
      const { createAlertService } = require('../../src/services/alert.service');
      const alert = createAlertService();

      const alertId = alert.create({
        type: 'error',
        title: '系统错误',
        message: '数据库连接失败',
        severity: 'high',
      });

      expect(alertId).toBeDefined();
      expect(typeof alertId).toBe('string');
    });

    it('应该创建不同级别的告警', () => {
      const { createAlertService } = require('../../src/services/alert.service');
      const alert = createAlertService();

      alert.create({ type: 'info', title: '信息', message: '系统启动', severity: 'low' });
      alert.create({ type: 'warning', title: '警告', message: '内存不足', severity: 'medium' });
      alert.create({ type: 'error', title: '错误', message: '服务崩溃', severity: 'critical' });

      const alerts = alert.getAll();
      expect(alerts.length).toBe(3);
    });
  });

  describe('告警获取', () => {
    it('应该获取单个告警', () => {
      const { createAlertService } = require('../../src/services/alert.service');
      const alert = createAlertService();

      const alertId = alert.create({
        type: 'error',
        title: '测试告警',
        message: '测试消息',
        severity: 'high',
      });

      const result = alert.get(alertId);

      expect(result).toBeDefined();
      expect(result.title).toBe('测试告警');
    });

    it('应该按严重级别过滤告警', () => {
      const { createAlertService } = require('../../src/services/alert.service');
      const alert = createAlertService();

      alert.create({ type: 'info', title: '低', message: 'm1', severity: 'low' });
      alert.create({ type: 'error', title: '高', message: 'm2', severity: 'high' });
      alert.create({ type: 'error', title: '严重', message: 'm3', severity: 'critical' });

      const highAlerts = alert.getBySeverity('high');
      expect(highAlerts.length).toBe(1);

      const criticalAlerts = alert.getBySeverity('critical');
      expect(criticalAlerts.length).toBe(1);
    });
  });

  describe('告警确认', () => {
    it('应该确认告警', () => {
      const { createAlertService } = require('../../src/services/alert.service');
      const alert = createAlertService();

      const alertId = alert.create({
        type: 'error',
        title: '测试',
        message: '消息',
        severity: 'high',
      });

      alert.acknowledge(alertId);

      const result = alert.get(alertId);
      expect(result.acknowledged).toBe(true);
    });

    it('应该解决告警', () => {
      const { createAlertService } = require('../../src/services/alert.service');
      const alert = createAlertService();

      const alertId = alert.create({
        type: 'error',
        title: '测试',
        message: '消息',
        severity: 'high',
      });

      alert.resolve(alertId);

      const result = alert.get(alertId);
      expect(result.status).toBe('resolved');
    });
  });

  describe('告警通知', () => {
    it('应该注册通知渠道', () => {
      const { createAlertService } = require('../../src/services/alert.service');
      const alert = createAlertService();

      let notified = false;
      alert.registerChannel('test', (a) => {
        notified = true;
      });

      alert.create({
        type: 'error',
        title: '测试',
        message: '消息',
        severity: 'critical',
      });

      expect(notified).toBe(true);
    });

    it('应该移除通知渠道', () => {
      const { createAlertService } = require('../../src/services/alert.service');
      const alert = createAlertService();

      let callCount = 0;
      alert.registerChannel('test', (a) => {
        callCount++;
      });

      alert.create({ type: 'error', title: '1', message: 'm', severity: 'high' });
      alert.removeChannel('test');
      alert.create({ type: 'error', title: '2', message: 'm', severity: 'high' });

      expect(callCount).toBe(1);
    });
  });

  describe('告警统计', () => {
    it('应该获取告警统计', () => {
      const { createAlertService } = require('../../src/services/alert.service');
      const alert = createAlertService();

      alert.create({ type: 'info', title: '1', message: 'm', severity: 'low' });
      alert.create({ type: 'warning', title: '2', message: 'm', severity: 'medium' });
      alert.create({ type: 'error', title: '3', message: 'm', severity: 'high' });

      const stats = alert.getStats();

      expect(stats.total).toBe(3);
      expect(stats.bySeverity.low).toBe(1);
      expect(stats.bySeverity.medium).toBe(1);
      expect(stats.bySeverity.high).toBe(1);
    });
  });
});