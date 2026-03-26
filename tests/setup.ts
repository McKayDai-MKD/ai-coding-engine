/**
 * Jest 测试设置
 */

// 增加测试超时时间
jest.setTimeout(30000);

// 测试前后的清理
beforeEach(() => {
  // 清除所有 mock
  jest.clearAllMocks();
});

afterEach(() => {
  // 清理资源
});

// 全局错误处理
process.on('unhandledRejection', (reason, promise) => {
  console.error('[UNHANDLED REJECTION]', reason);
});

// 导出以使文件成为模块
export {};