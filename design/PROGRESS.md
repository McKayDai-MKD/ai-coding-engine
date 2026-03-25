# 项目进度 (Project Progress)

> 最后更新: 2026-03-25

---

## 实现状态总览

| 模块 | 状态 | 说明 |
|------|------|------|
| 类型定义 | ✅ 完成 | src/types/*.ts |
| 数据库层 | ✅ 完成 | MySQL + Repository 模式 |
| Agent 系统 | ✅ 完成 | 4个 Agent 实现 |
| API 层 | ✅ 完成 | REST + WebSocket |
| Docker 部署 | ✅ 完成 | docker-compose.yml |
| Web Dashboard | ⏳ 待开发 | 前端 UI |

---

## 已完成模块

### 1. 类型系统 (Types)

**位置**: `src/types/`

```
src/types/
├── common.ts      # 基础类型、枚举
├── queue.ts       # 任务队列类型
├── domain.ts      # 域类型
├── health.ts      # 健康度类型
├── agent.ts       # Agent 类型
├── knowledge.ts   # 知识库类型
├── api.ts         # API 类型
└── index.ts       # 统一导出
```

**关键类型**:
- `Task` - 任务定义
- `Domain` - 域定义（核心数据结构）
- `AgentResult` - Agent 执行结果
- `HealthReport` - 健康度报告

---

### 2. 数据库层 (Database)

**位置**: `src/db/`

```
src/db/
├── database.ts              # 连接管理、基础操作
├── base-repository.ts       # Repository 基类
└── repositories/
    ├── task.repository.ts   # 任务仓库
    └── domain.repository.ts # 域仓库
```

**特性**:
- 连接池管理
- 事务支持
- 软删除
- 分页查询
- Repository 模式

**数据库表** (见 `init-db/01-schema.sql`):
- `task_queue` - 任务队列
- `domains` - 域
- `sessions` - Agent 会话
- `fix_history` - 修复历史
- `knowledge_base` - 知识库
- `project_config` - 项目配置
- `issues` - 问题追踪
- `health_reports` - 健康报告
- `e2e_test_runs` - E2E 测试记录
- `human_actions` - 人类交互记录
- `notification_queue` - 通知队列

---

### 3. Agent 系统

**位置**: `src/agents/`

```
src/agents/
├── base-agent.ts         # Agent 基类
├── orchestrator-agent.ts # 调度者
├── builder-agent.ts      # 构建者 (TDD)
├── verifier-agent.ts     # 验证者 (E2E + 健康扫描)
├── healer-agent.ts       # 修复者
└── index.ts              # 工厂方法
```

**Agent 职责**:

| Agent | 职责 |
|-------|------|
| Orchestrator | 决策调度、选择下一个 Agent |
| Builder | TDD 开发 (RED → GREEN → REFACTOR) |
| Verifier | E2E 测试、健康度扫描 |
| Healer | 自动修复、问题解决 |

**工作流**:
```
Orchestrator → Builder → Verifier → Healer → Orchestrator
                  ↑__________|__________↓
```

---

### 4. API 层

**位置**: `src/api/`

```
src/api/
├── routes.ts     # REST API 路由
├── websocket.ts  # WebSocket 服务
└── index.ts      # 导出
```

**REST Endpoints**:

| 端点 | 说明 |
|------|------|
| `GET /api/health` | 健康检查 |
| `GET /api/project/status` | 项目状态 |
| `GET /api/tasks` | 任务列表 |
| `POST /api/tasks` | 创建任务 |
| `GET /api/tasks/:id` | 任务详情 |
| `PATCH /api/tasks/:id` | 更新任务 |
| `DELETE /api/tasks/:id` | 删除任务 |
| `GET /api/domains` | 域列表 |
| `GET /api/health/report` | 健康报告 |
| `GET /api/sessions` | Agent 会话列表 |
| `POST /api/human-action/:actionId` | 处理人类介入 |
| `POST /api/system/control` | 系统控制 |

**WebSocket**:
- 实时任务更新
- 域状态推送
- 健康报告更新
- Agent 会话推送
- 系统通知

---

### 5. Docker 部署

**文件**:
- `Dockerfile` - 多阶段构建
- `docker-compose.yml` - 服务编排

**服务**:

| 服务 | 端口 | 说明 |
|------|------|------|
| MySQL | 3309 | 数据库 |
| Redis | 6381 | 缓存 |
| App | 3003 | 应用服务 |

**启动命令**:
```bash
docker compose up -d
```

---

## 待开发模块

### 1. Web Dashboard

**计划功能**:
- 任务队列可视化
- 域开发进度追踪
- 健康度仪表盘
- Agent 会话历史
- WebSocket 实时更新
- 人类介入处理界面

**技术选型**:
- React / Vue
- Tailwind CSS
- WebSocket 客户端

---

### 2. 核心服务层

**待实现**:
- `src/services/queue.service.ts` - 队列管理
- `src/services/domain.service.ts` - 域管理
- `src/services/health.service.ts` - 健康度扫描
- `src/services/knowledge.service.ts` - 知识库管理
- `src/services/git.service.ts` - Git 操作

---

### 3. Agent 执行引擎

**待实现**:
- Agent 会话生命周期管理
- LLM 调用封装 (Claude API)
- 工具调用机制
- 文件操作封装
- 命令执行封装

---

### 4. E2E 测试执行器

**待实现**:
- Playwright/Cypress 集成
- 远程测试 Runner
- 异步测试队列
- 结果收集与分析

---

## 项目结构

```
ai-coding/
├── src/
│   ├── agents/           # Agent 系统 ✅
│   ├── api/              # REST + WebSocket ✅
│   ├── db/               # 数据库层 ✅
│   ├── types/            # 类型定义 ✅
│   ├── services/         # 服务层 ⏳
│   ├── core/             # 核心引擎 ⏳
│   └── index.ts          # 入口 ✅
│
├── design/               # 设计文档
├── init-db/              # 数据库初始化 ✅
├── dist/                 # 编译输出
│
├── Dockerfile            # Docker 构建 ✅
├── docker-compose.yml    # 服务编排 ✅
├── package.json          # 依赖配置 ✅
└── tsconfig.json         # TS 配置 ✅
```

---

## 使用方式

### 本地开发

```bash
# 安装依赖
npm install

# 编译
npm run build

# 启动
npm start
```

### Docker 部署

```bash
# 启动所有服务
docker compose up -d

# 查看日志
docker logs -f ai-coding-app

# 停止服务
docker compose down
```

### API 测试

```bash
# 健康检查
curl http://localhost:3003/api/health

# 项目状态
curl http://localhost:3003/api/project/status

# 创建任务
curl -X POST http://localhost:3003/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"name":"实现用户登录功能","description":"JWT认证登录"}'
```

---

## 下一步计划

1. **Web Dashboard** - 前端可视化界面
2. **服务层实现** - 核心业务逻辑
3. **Agent 执行引擎** - LLM 集成
4. **E2E 测试器** - 自动化测试
5. **知识库系统** - 自学习机制

---

## 版本历史

| 版本 | 日期 | 说明 |
|------|------|------|
| v0.1.0 | 2026-03-25 | 初始实现：类型、数据库、Agent、API、Docker |