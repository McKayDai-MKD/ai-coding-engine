/**
 * AlertService - 告警通知服务
 *
 * 提供告警创建、确认、解决、通知渠道管理功能
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * 告警信息
 */
interface Alert {
  id: string;
  type: string;
  title: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'acknowledged' | 'resolved';
  acknowledged: boolean;
  createdAt: Date;
  resolvedAt?: Date;
}

/**
 * 通知渠道
 */
type NotificationChannel = (alert: Alert) => void;

/**
 * AlertService 告警服务
 */
class AlertService {
  private alerts: Map<string, Alert> = new Map();
  private channels: Map<string, NotificationChannel> = new Map();

  create(options: {
    type: string;
    title: string;
    message: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }): string {
    const id = `alert-${uuidv4().substring(0, 8)}`;

    const alert: Alert = {
      id,
      type: options.type,
      title: options.title,
      message: options.message,
      severity: options.severity,
      status: 'active',
      acknowledged: false,
      createdAt: new Date(),
    };

    this.alerts.set(id, alert);

    // 触发通知
    this.channels.forEach(channel => channel(alert));

    return id;
  }

  get(id: string): Alert | undefined {
    return this.alerts.get(id);
  }

  getAll(): Alert[] {
    return Array.from(this.alerts.values());
  }

  getBySeverity(severity: string): Alert[] {
    return this.getAll().filter(a => a.severity === severity);
  }

  acknowledge(id: string): boolean {
    const alert = this.alerts.get(id);
    if (!alert) return false;

    alert.acknowledged = true;
    alert.status = 'acknowledged';
    return true;
  }

  resolve(id: string): boolean {
    const alert = this.alerts.get(id);
    if (!alert) return false;

    alert.status = 'resolved';
    alert.resolvedAt = new Date();
    return true;
  }

  registerChannel(name: string, channel: NotificationChannel): void {
    this.channels.set(name, channel);
  }

  removeChannel(name: string): boolean {
    return this.channels.delete(name);
  }

  getStats(): {
    total: number;
    active: number;
    acknowledged: number;
    resolved: number;
    bySeverity: Record<string, number>;
  } {
    const alerts = this.getAll();
    const bySeverity: Record<string, number> = {
      low: 0,
      medium: 0,
      high: 0,
      critical: 0,
    };

    let active = 0;
    let acknowledged = 0;
    let resolved = 0;

    for (const alert of alerts) {
      bySeverity[alert.severity] = (bySeverity[alert.severity] || 0) + 1;

      if (alert.status === 'active') active++;
      else if (alert.status === 'acknowledged') acknowledged++;
      else if (alert.status === 'resolved') resolved++;
    }

    return {
      total: alerts.length,
      active,
      acknowledged,
      resolved,
      bySeverity,
    };
  }

  clear(): void {
    this.alerts.clear();
  }
}

/**
 * 创建 AlertService 实例
 */
export function createAlertService(): AlertService {
  return new AlertService();
}