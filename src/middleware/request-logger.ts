/**
 * Request Logger 中间件
 *
 * 记录 HTTP 请求日志
 */

import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

/**
 * 请求日志中间件
 */
export function requestLogger() {
  return (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    // 生成或使用现有请求 ID
    const requestId = (req.headers['x-request-id'] as string) || uuidv4();
    res.setHeader('X-Request-ID', requestId);

    // 原始 end 方法
    const originalEnd = res.end;

    // 重写 end 方法以记录响应
    res.end = function (this: Response, ...args: Parameters<typeof res.end>) {
      const responseTime = Date.now() - startTime;
      const { method, originalUrl } = req;
      const { statusCode } = res;

      // 记录请求日志
      console.log(
        `[${new Date().toISOString()}] ${method} ${originalUrl} ${statusCode} ${responseTime}ms`
      );

      return originalEnd.apply(this, args);
    };

    next();
  };
}