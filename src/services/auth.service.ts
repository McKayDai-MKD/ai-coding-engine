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
}

/**
 * 创建 AuthService 实例
 */
export function createAuthService(): AuthService {
  return new AuthService();
}