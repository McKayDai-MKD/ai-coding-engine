# Architecture Update: Database Storage

> 将状态存储从 JSON 文件迁移到 MySQL 的设计变更说明

---

## 一、变更概述

| 项目 | 原设计 | 新设计 |
|------|--------|--------|
| 状态存储 | JSON 文件 | MySQL 数据库 |
| 部署方式 | 本地运行 | Docker Compose |
| 配置管理 | JSON 文件 | 数据库 + YAML 配置 |
| 日志存储 | JSON 文件 | 数据库 + 文件日志 |

---

## 二、架构对比

### 2.1 原架构

```
┌─────────────────────────────────────────────────────────────────┐
│                    Original Architecture                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐                                                │
│  │   Agents    │                                                │
│  └──────┬──────┘                                                │
│         │                                                        │
│         ▼                                                        │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    File System                           │   │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐   │   │
│  │  │queue.json│ │domains.json│ │health.json│ │sessions/│   │   │
│  │  └─────────┘  └─────────┘  └─────────┘  └─────────┘   │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 新架构

```
┌─────────────────────────────────────────────────────────────────┐
│                    New Architecture                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Docker Compose Environment                  │   │
│  │                                                          │   │
│  │  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐ │   │
│  │  │  ai-engine  │───▶│    MySQL    │    │    Redis    │ │   │
│  │  │  (Agents)   │    │  (状态存储)  │    │   (缓存)    │ │   │
│  │  └─────────────┘    └─────────────┘    └─────────────┘ │   │
│  │         │                                              │   │
│  │         ▼                                              │   │
│  │  ┌─────────────────────────────────────────────────┐   │   │
│  │  │              Volume Mounts                       │   │   │
│  │  │  projects/  │  logs/  │  config/                 │   │   │
│  │  └─────────────────────────────────────────────────┘   │   │
│  │                                                          │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 三、数据映射

### 3.1 文件到表的映射

| 原文件 | 新表 | 说明 |
|--------|------|------|
| `queue.json` | `task_queue` | 任务队列 |
| `domains.json` | `domains` | 域状态 |
| `health.json` | `health_records` | 健康度记录 |
| `sessions/*.json` | `sessions` | 会话日志 |
| `knowledge/index.json` | `knowledge_entries` | 知识库索引 |
| `knowledge/*.md` | `knowledge_entries.content` | 知识内容存入数据库 |
| `rollback-record.json` | `fix_history` | 回滚记录合并到修复历史 |

### 3.2 字段映射示例

**queue.json → task_queue 表**

```json
// 原 queue.json
{
  "currentTask": {
    "id": "TASK-001",
    "type": "domain",
    "name": "用户认证域",
    "status": "in_progress",
    "priority": 1
  },
  "pendingTasks": [...],
  "humanActionNeeded": null
}
```

```sql
-- 新 task_queue 表
SELECT * FROM task_queue WHERE id = 'TASK-001';
-- 结果包含所有字段，status 直接映射
```

**domains.json → domains 表**

```json
// 原 domains.json
{
  "domains": [{
    "id": "DOMAIN-001",
    "name": "用户认证域",
    "status": "dev_complete",
    "passes": false,
    "health": { "score": 75, "coverage": 82 }
  }]
}
```

```sql
-- 新 domains 表 + health_records 表
SELECT d.*, hr.overall_score, hr.coverage
FROM domains d
LEFT JOIN health_records hr ON d.id = hr.domain_id;
```

---

## 四、Agent 适配变更

### 4.1 状态管理器接口

```typescript
// 原接口 (文件系统)
interface StateManager {
    readQueue(): Promise<Queue>;
    writeQueue(queue: Queue): Promise<void>;
    readDomains(): Promise<Domains>;
    writeDomains(domains: Domains): Promise<void>;
    readHealth(): Promise<Health>;
    writeHealth(health: Health): Promise<void>;
}

// 新接口 (数据库)
interface StateManager {
    // 任务队列
    getCurrentTask(): Promise<Task | null>;
    updateTaskStatus(taskId: string, status: TaskStatus): Promise<void>;
    getNextPendingTask(): Promise<Task | null>;

    // 域管理
    getDomain(domainId: string): Promise<Domain | null>;
    updateDomainStatus(domainId: string, status: DomainStatus): Promise<void>;
    updateDomainHealth(domainId: string, health: HealthSnapshot): Promise<void>;

    // 健康度
    recordHealth(domainId: string | null, health: HealthRecord): Promise<void>;
    getLatestHealth(domainId?: string): Promise<HealthRecord | null>;

    // 会话
    createSession(session: Session): Promise<void>;
    updateSession(sessionId: string, updates: Partial<Session>): Promise<void>;

    // 问题管理
    createIssue(issue: Issue): Promise<void>;
    resolveIssue(issueId: string): Promise<void>;
    getOpenIssues(domainId?: string): Promise<Issue[]>;
}
```

### 4.2 数据库访问层

```typescript
// src/core/database.ts
import { Pool } from 'mysql2/promise';

export class Database {
    private pool: Pool;

    constructor(config: DatabaseConfig) {
        this.pool = createPool({
            host: config.host,
            port: config.port,
            database: config.name,
            user: config.user,
            password: config.password,
            waitForConnections: true,
            connectionLimit: 10,
        });
    }

    async query<T>(sql: string, params?: any[]): Promise<T[]> {
        const [rows] = await this.pool.execute(sql, params);
        return rows as T[];
    }

    async execute(sql: string, params?: any[]): Promise<void> {
        await this.pool.execute(sql, params);
    }

    async transaction<T>(fn: (conn: Connection) => Promise<T>): Promise<T> {
        const conn = await this.pool.getConnection();
        await conn.beginTransaction();
        try {
            const result = await fn(conn);
            await conn.commit();
            return result;
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    }
}
```

### 4.3 Agent Prompt 调整

```
原 Prompt 示例:
─────────────
Step 1.1: 读取任务队列
  文件: .agent/queue.json
  获取: currentTask, pendingTasks, humanActionNeeded

新 Prompt 示例:
─────────────
Step 1.1: 获取当前任务
  函数: getCurrentTask()
  返回: Task 对象或 null
  说明: 从数据库 task_queue 表获取 status='in_progress' 的任务

Step 1.2: 获取下一个待处理任务
  函数: getNextPendingTask()
  返回: Task 对象或 null
  说明: 从 task_queue 获取 status='pending' 的最高优先级任务
```

---

## 五、配置管理变更

### 5.1 项目配置

```
原设计:
────────
文件: project.config.json
位置: 项目根目录

新设计:
────────
表: project_configs
存储: 数据库

同时保留 YAML 文件用于:
- 数据库连接配置
- LLM API 配置
- 系统级配置
```

### 5.2 知识库存储

```
原设计:
────────
文件:
  .agent/knowledge/index.json  (索引)
  .agent/knowledge/technical/*.md  (内容)

新设计:
────────
表: knowledge_entries
  - 所有元数据存入字段
  - Markdown 内容存入 content 字段 (LONGTEXT)
  - 支持全文索引搜索

优势:
  - 统一管理
  - 支持事务
  - 高效查询
  - 统计分析方便
```

---

## 六、迁移策略

### 6.1 迁移步骤

```
Phase 1: 准备
├── 创建数据库和表结构
├── 部署 Docker 环境
└── 更新 Agent 代码

Phase 2: 数据迁移
├── 编写迁移脚本
├── 将现有 JSON 文件数据导入数据库
└── 验证数据完整性

Phase 3: 切换
├── 更新配置指向新数据库
├── 运行测试验证
└── 观察运行状态

Phase 4: 清理
├── 备份旧 JSON 文件
├── 更新文档
└── 移除文件存储代码
```

### 6.2 迁移脚本示例

```typescript
// scripts/migrate-to-db.ts

async function migrateQueueFile() {
    const queueData = JSON.parse(fs.readFileSync('.agent/queue.json', 'utf-8'));

    // 迁移当前任务
    if (queueData.currentTask) {
        await db.execute(`
            INSERT INTO task_queue (id, type, name, description, priority, status)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            queueData.currentTask.id,
            queueData.currentTask.type,
            queueData.currentTask.name,
            queueData.currentTask.description,
            queueData.currentTask.priority,
            queueData.currentTask.status
        ]);
    }

    // 迁移待处理任务
    for (const task of queueData.pendingTasks || []) {
        await db.execute(`
            INSERT INTO task_queue (id, type, name, priority, status)
            VALUES (?, ?, ?, ?, 'pending')
        `, [task.id, task.type, task.name, task.priority]);
    }
}

async function migrateDomainsFile() {
    const domainsData = JSON.parse(fs.readFileSync('.agent/domains.json', 'utf-8'));

    for (const domain of domainsData.domains || []) {
        // 插入域记录
        await db.execute(`
            INSERT INTO domains (id, task_id, name, status, passes, health_score, coverage)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            domain.id,
            domain.taskId,
            domain.name,
            domain.status,
            domain.passes,
            domain.health?.score || 0,
            domain.health?.coverage || 0
        ]);

        // 插入健康度记录
        if (domain.health) {
            await db.execute(`
                INSERT INTO health_records (domain_id, overall_score, coverage)
                VALUES (?, ?, ?)
            `, [domain.id, domain.health.score, domain.health.coverage]);
        }
    }
}
```

---

## 七、优势与权衡

### 7.1 数据库方案优势

| 方面 | 优势 |
|------|------|
| **并发控制** | 数据库事务保证一致性，无并发冲突 |
| **查询效率** | 支持 SQL 查询、索引、聚合统计 |
| **数据关系** | 外键约束保证引用完整性 |
| **历史追踪** | 保留完整历史记录，支持趋势分析 |
| **可扩展性** | 支持分布式部署、读写分离 |
| **备份恢复** | 成熟的数据库备份方案 |

### 7.2 需要注意的方面

| 方面 | 注意点 |
|------|--------|
| **部署复杂度** | 需要部署数据库服务 |
| **资源消耗** | 数据库需要额外内存和存储 |
| **调试难度** | 查看数据需要数据库客户端 |
| **依赖管理** | 需要 ORM 或数据库驱动 |

### 7.3 文件存储仍然保留

```
以下内容继续使用文件存储:

1. 目标项目源代码
   - 路径: ./projects/
   - 原因: 需要直接操作项目文件

2. 日志文件
   - 路径: ./logs/
   - 原因: 便于查看和轮转

3. 配置文件
   - 路径: ./config/
   - 原因: 启动时需要读取，不依赖数据库

4. 设计文档
   - 路径: ./docs/
   - 原因: 纯文本，适合 Git 版本管理
```

---

## 八、API 接口变更

### 8.1 新增 REST API

```yaml
# API 端点设计

# 任务管理
GET    /api/tasks                 # 获取任务列表
GET    /api/tasks/:id             # 获取任务详情
POST   /api/tasks                 # 创建新任务
PATCH  /api/tasks/:id/status      # 更新任务状态

# 域管理
GET    /api/domains               # 获取域列表
GET    /api/domains/:id           # 获取域详情
PATCH  /api/domains/:id/status    # 更新域状态

# 健康度
GET    /api/health                # 获取项目健康度
GET    /api/health/history        # 获取健康度历史

# 知识库
GET    /api/knowledge             # 搜索知识
POST   /api/knowledge             # 创建知识条目
GET    /api/knowledge/:id         # 获取知识详情

# 会话
GET    /api/sessions              # 获取会话列表
GET    /api/sessions/:id          # 获取会话详情

# 人类介入
GET    /api/human-actions         # 获取待处理的人类请求
POST   /api/human-actions/:id/respond  # 响应人类请求
```

### 8.2 CLI 命令

```bash
# 任务管理
ai-engine task list                    # 列出任务
ai-engine task create --name "xxx"     # 创建任务
ai-engine task status TASK-001         # 查看状态

# 域管理
ai-engine domain list                  # 列出域
ai-engine domain status DOMAIN-001     # 查看状态

# 系统管理
ai-engine health                       # 查看健康度
ai-engine stats                        # 统计信息
ai-engine logs -f                      # 查看日志

# 知识库
ai-engine knowledge search "websocket" # 搜索知识
ai-engine knowledge add                # 添加知识

# 启动/停止
ai-engine start                        # 启动服务
ai-engine stop                         # 停止服务
ai-engine status                       # 查看状态
```

---

## 九、更新后的完整文件结构

```
ai-coding-engine/
├── docker-compose.yml           # Docker 部署配置
├── docker-compose.dev.yml       # 开发环境配置
├── Dockerfile                   # 容器镜像构建
├── .env.example                 # 环境变量模板
│
├── src/
│   ├── agents/
│   │   ├── orchestrator.ts
│   │   ├── builder.ts
│   │   ├── verifier.ts
│   │   └── healer.ts
│   │
│   ├── core/
│   │   ├── database.ts          # 数据库连接
│   │   ├── state-manager.ts     # 状态管理 (数据库版)
│   │   └── workflow-engine.ts
│   │
│   ├── api/                     # REST API (新增)
│   │   ├── routes/
│   │   └── server.ts
│   │
│   ├── cli/                     # CLI 工具 (新增)
│   │   └── index.ts
│   │
│   └── tools/
│       ├── file-tools.ts
│       ├── git-tools.ts
│       └── test-tools.ts
│
├── init-db/                     # 数据库初始化 (新增)
│   ├── 01-schema.sql
│   └── 02-seed.sql
│
├── config/                      # 系统配置
│   ├── default.yml
│   └── prompts/
│
├── projects/                    # 目标项目 (挂载)
│
├── logs/                        # 日志输出
│
└── scripts/
    ├── start.sh
    ├── stop.sh
    └── migrate-to-db.ts
```

---

## 十、总结

### 核心变更

1. **状态存储**: JSON 文件 → MySQL 数据库
2. **部署方式**: 本地运行 → Docker Compose
3. **新增组件**: REST API、CLI 工具
4. **数据管理**: 数据库事务、索引、查询优化

### 保持不变

1. **Agent 设计**: 3 个 Agent 的职责和工作流不变
2. **工具调用**: 对项目文件的操作方式不变
3. **配置文件**: YAML 格式的系统配置保留
4. **目标项目**: 源代码仍以文件形式管理

### 后续工作

1. 实现数据库访问层
2. 更新 Agent 代码
3. 实现 REST API
4. 实现 CLI 工具
5. 编写迁移脚本
6. 完善测试覆盖