/**
 * Rate Limiter 中间件
 *
 * 限制请求频率
 */

import { Request, Response, NextFunction } from 'express';

interface RateLimiterConfig {
  windowMs?: number;
  max?: number;
  skip?: (req: Request) => boolean;
}

interface RateLimitStore {
  count: number;
  resetTime: number;
}

/**
 * Rate Limiter 中间件
 */
export function rateLimiter(config: RateLimiterConfig = {}) {
  const windowMs = config.windowMs || 60000; // 默认 1 分钟
  const max = config.max || 100; // 默认每分钟 100 次
  const skip = config.skip;

  const store = new Map<string, RateLimitStore>();

  return (req: Request, res: Response, next: NextFunction) => {
    // 跳过检查
    if (skip && skip(req)) {
      return next();
    }

    const key = req.ip || 'unknown';
    const now = Date.now();

    let record = store.get(key);

    // 如果没有记录或窗口已过期，重置
    if (!record || now > record.resetTime) {
      record = {
        count: 0,
        resetTime: now + windowMs,
      };
      store.set(key, record);
    }

    // 增加计数
    record.count++;

    const remaining = Math.max(0, max - record.count);

    // 设置响应头
    res.setHeader('X-RateLimit-Limit', max.toString());
    res.setHeader('X-RateLimit-Remaining', remaining.toString());
    res.setHeader('X-RateLimit-Reset', record.resetTime.toString());

    // 检查是否超限
    if (record.count > max) {
      return res.status(429).json({
        error: 'Too many requests, please try again later.',
        retryAfter: Math.ceil((record.resetTime - now) / 1000),
      });
    }

    next();
  };
}