/**
 * AuthService - 认证服务
 *
 * 提供 JWT 和 API Key 认证
 */

import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';

/**
 * 用户信息
 */
interface User {
  id: string;
  username: string;
  role: string;
}

/**
 * API Key 信息
 */
interface ApiKey {
  key: string;
  userId: string;
  permissions: string[];
  createdAt: Date;
}

/**
 * AuthService 认证服务
 */
class AuthService {
  private apiKeys: Map<string, ApiKey> = new Map();
  private users: Map<string, User> = new Map();
  private secret: string;

  constructor() {
    this.secret = process.env.JWT_SECRET || 'default-secret-change-in-production';
  }

  generateApiKey(userId: string, permissions: string[] = []): string {
    const key = `sk-${uuidv4().replace(/-/g, '')}`;
    this.apiKeys.set(key, {
      key,
      userId,
      permissions,
      createdAt: new Date(),
    });
    return key;
  }

  validateApiKey(key: string): { valid: boolean; userId?: string; permissions?: string[] } {
    const apiKey = this.apiKeys.get(key);
    if (!apiKey) {
      return { valid: false };
    }
    return {
      valid: true,
      userId: apiKey.userId,
      permissions: apiKey.permissions,
    };
  }

  revokeApiKey(key: string): boolean {
    return this.apiKeys.delete(key);
  }

  hasPermission(key: string, permission: string): boolean {
    const apiKey = this.apiKeys.get(key);
    if (!apiKey) {
      return false;
    }
    return apiKey.permissions.includes(permission);
  }

  generateToken(payload: { userId: string; role: string }): string {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url');
    const signature = crypto
      .createHmac('sha256', this.secret)
      .update(`${header}.${body}`)
      .digest('base64url');
    return `${header}.${body}.${signature}`;
  }

  verifyToken(token: string): { valid: boolean; userId?: string; role?: string } {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return { valid: false };
      }

      const [header, body, signature] = parts;
      const expectedSignature = crypto
        .createHmac('sha256', this.secret)
        .update(`${header}.${body}`)
        .digest('base64url');

      if (signature !== expectedSignature) {
        return { valid: false };
      }

      const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
      return {
        valid: true,
        userId: payload.userId,
        role: payload.role,
      };
    } catch {
      return { valid: false };
    }
  }
}

/**
 * 创建 AuthService 实例
 */
export function createAuthService(): AuthService {
  return new AuthService();
}