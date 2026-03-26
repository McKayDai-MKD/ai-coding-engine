/**
 * Error Handler 中间件
 *
 * 统一错误处理
 */

import { Request, Response, NextFunction } from 'express';

/**
 * 应用错误类
 */
export class AppError extends Error {
  public statusCode: number;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * 错误响应接口
 */
interface ErrorResponse {
  error: string;
  statusCode?: number;
  stack?: string;
  timestamp: string;
}

/**
 * 错误处理中间件
 */
export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const isProduction = process.env.NODE_ENV === 'production';

  // 获取状态码
  const statusCode = err instanceof AppError ? err.statusCode : 500;

  // 构建错误响应
  const errorResponse: ErrorResponse = {
    error: isProduction && statusCode === 500 ? 'Internal Server Error' : err.message,
    statusCode,
    timestamp: new Date().toISOString(),
  };

  // 开发环境下添加堆栈信息
  if (!isProduction && err.stack) {
    errorResponse.stack = err.stack;
  }

  // 记录错误
  console.error(`[Error] ${err.message}`, {
    statusCode,
    stack: err.stack,
  });

  // 发送响应
  res.status(statusCode).json(errorResponse);
}