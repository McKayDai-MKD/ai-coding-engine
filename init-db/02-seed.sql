-- ============================================================
-- AI Coding Engine Seed Data
-- Version: 1.0.0
-- ============================================================

USE ai_coding_engine;

-- ============================================================
-- 示例知识库条目
-- ============================================================

-- 技术知识示例
INSERT INTO knowledge_entries (id, type, title, summary, content, tags, severity, problem, solution, code_example, lessons_learned, source_agent, trigger_reason, status)
VALUES (
    'TEC-001',
    'technical',
    'WebSocket Connection Stability',
    'WebSocket connections need heartbeat and exponential backoff reconnection',
    '# WebSocket 连接稳定性

## 问题
WebSocket 连接在空闲 30 秒后断开

## 原因
缺少心跳机制，服务器超时关闭连接

## 解决方案
1. 实现双向心跳 (ping/pong)
2. 指数退避重连
3. 连接状态管理

## 代码示例
```typescript
class WebSocketManager {
  private heartbeatInterval: number = 30000;
  private reconnectAttempts: number = 0;
  private maxReconnectDelay: number = 30000;

  private startHeartbeat() {
    setInterval(() => {
      this.ws?.send(JSON.stringify({ type: ''ping'' }));
    }, this.heartbeatInterval);
  }

  private scheduleReconnect() {
    const delay = Math.min(
      1000 * Math.pow(2, this.reconnectAttempts),
      this.maxReconnectDelay
    );
    setTimeout(() => this.connect(), delay);
    this.reconnectAttempts++;
  }
}
```

## 相关标签
#websocket #realtime #connection',
    '["websocket", "realtime", "connection", "heartbeat"]',
    'high',
    'WebSocket connections were dropping after 30 seconds of idle time',
    'Implement bidirectional heartbeat with exponential backoff reconnection',
    'class WebSocketManager { private heartbeatInterval = 30000; }',
    '["Always implement heartbeat for long-lived connections", "Server must respond to pings", "Use exponential backoff to prevent thundering herd"]',
    'builder',
    'retry_count >= 2',
    'active'
) ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- 架构决策记录示例
INSERT INTO knowledge_entries (id, type, title, summary, content, tags, severity, problem, solution, source_agent, trigger_reason, status)
VALUES (
    'ADR-001',
    'decision',
    'Database Selection: PostgreSQL vs MongoDB',
    'Chose PostgreSQL for transaction support and relational data model',
    '# 架构决策：数据库选型

## 背景
项目需要选择数据库，候选方案：PostgreSQL 和 MongoDB

## 决策
选择 PostgreSQL

## 理由
1. 需要事务支持（ACID）
2. 数据关系复杂，适合关系模型
3. 团队熟悉 SQL
4. 成熟的生态系统

## 替代方案
- MongoDB：适合文档型数据，但事务支持较弱

## 影响
- 需要设计 schema
- 需要处理数据迁移
- 查询性能可预测',
    '["database", "postgresql", "architecture", "decision"]',
    'high',
    'Need to choose between PostgreSQL and MongoDB',
    'PostgreSQL for transaction support and relational data',
    'orchestrator',
    'architecture_decision',
    'active'
) ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- 代码模式示例
INSERT INTO knowledge_entries (id, type, title, summary, content, tags, problem, solution, code_example, source_agent, trigger_reason, status)
VALUES (
    'PAT-001',
    'pattern',
    'Error Handling Pattern',
    'Consistent error handling with typed errors and logging',
    '# 错误处理模式

## 模式
统一的错误处理，包括类型化错误和日志记录

## 实现
```typescript
enum ErrorCode {
  VALIDATION_ERROR = ''VALIDATION_ERROR'',
  NOT_FOUND = ''NOT_FOUND'',
  INTERNAL_ERROR = ''INTERNAL_ERROR'',
}

class AppError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

function handleError(error: unknown): never {
  if (error instanceof AppError) {
    logger.error({ code: error.code, details: error.details }, error.message);
    throw error;
  }
  logger.error({ error }, ''Unexpected error'');
  throw new AppError(ErrorCode.INTERNAL_ERROR, ''An unexpected error occurred'');
}
```',
    '["error-handling", "pattern", "typescript"]',
    'How to handle errors consistently across the application',
    'Use typed errors with consistent logging and error codes',
    'enum ErrorCode { VALIDATION_ERROR = ''VALIDATION_ERROR'' }',
    'builder',
    'best_practice',
    'active'
) ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- ============================================================
-- 示例任务模板
-- ============================================================

-- 注意：不插入实际任务，由用户创建

-- ============================================================
-- 系统配置
-- ============================================================

-- 更新项目配置
UPDATE project_configs
SET
    language = 'typescript',
    framework = 'react',
    runtime = 'node',
    paths = '{"source": "src", "tests": {"unit": "tests/unit", "integration": "tests/integration", "e2e": "tests/e2e"}, "docs": "docs"}',
    tools = '{"packageManager": "npm", "testRunner": "vitest", "e2eRunner": "playwright", "linter": "eslint", "typeChecker": "tsc"}',
    gates = '{"coverage": 80, "complexity": 15, "typeErrors": 0, "lintErrors": 0}',
    commands = '{"install": "npm install", "build": "npm run build", "test": "vitest run", "testE2e": "playwright test", "lint": "eslint src/", "typecheck": "tsc --noEmit", "coverage": "vitest run --coverage"}',
    test_file_pattern = '{"suffix": ".test.ts", "pattern": "**/*.test.ts"}'
WHERE project_name = 'default-project';

-- 完成
SELECT 'Seed data inserted successfully!' AS message;