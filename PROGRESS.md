# AI Coding Engineering System - 开发进度

## 项目概述

一个完整的 AI 编码工程系统，用于自动化软件开发流程。

## 构建状态

✅ **TypeScript 编译成功** - 所有类型错误已修复
✅ **服务器运行正常** - 可在端口 4000 启动并响应 API 请求
✅ **API 测试通过** - 所有 REST API 端点正常工作

## 测试统计

### 后端
- **总测试数**: 802
- **通过**: 798
- **跳过**: 4
- **测试套件**: 82

### 前端
- **总测试数**: 163
- **通过**: 163
- **测试套件**: 23

### 总计
- **总测试数**: 965
- **测试套件**: 105

## 最近修复 (2026-03-26)

### 新增功能
- ✅ 新增 `/api/domains` API 端点，返回 Domain 视图数据
- ✅ 新增 `/api/knowledge` API 端点，返回知识库数据
- ✅ 新增前端组件：`HealthReport`, `DomainList`, `KnowledgeList`
- ✅ HumanActionModal 支持显示选项的优缺点 (pros/cons)
- ✅ DomainList 和 KnowledgeList 使用中文标签显示

### 部署优化
- ✅ 改用 volume 挂载方式部署，避免全量镜像打包
- ✅ Backend: 使用 `node:20-alpine` + 代码挂载
- ✅ Frontend: 使用 `nginx:alpine` + dist 目录挂载
- ✅ 添加阿里云镜像源加速 Docker 构建

### TypeScript 编译错误修复
- ✅ 为 `PlannerAgent`, `DeployerAgent`, `ReporterAgent`, `ReviewerAgent` 添加 `execute` 方法
- ✅ 修复 `AgentContext` 类型，添加 `input` 可选属性
- ✅ 修复 `healer.agent.ts` 中 LLM 服务返回类型检查
- ✅ 修复 `request-logger.ts` 使用 `res.on('finish')` 替代重写 `res.end`
- ✅ 修复 `domain.service.ts` 数组类型推断问题
- ✅ 修复 `git.service.ts` 中 `status.current` 可能为 null 的问题
- ✅ 添加 `ID` 类型导入到 `agent-runtime.service.ts`
- ✅ 使数据库连接在开发环境中变为可选

## 已完成模块

### 核心模块 (Core)
| 模块 | 文件 | 状态 |
|------|------|------|
| Orchestrator | `src/core/orchestrator.ts` | ✅ |
| SessionManager | `src/core/session-manager.ts` | ✅ |
| StateMachine | `src/core/state-machine.ts` | ✅ |
| ContextManager | `src/core/context-manager.ts` | ✅ |

### 服务模块 (Services) - 28 个服务
| 服务 | 文件 | 状态 |
|------|------|------|
| LLM Service | `src/services/llm.service.ts` | ✅ |
| File Service | `src/services/file.service.ts` | ✅ |
| Command Service | `src/services/command.service.ts` | ✅ |
| Agent Runtime | `src/services/agent-runtime.service.ts` | ✅ |
| CLI Service | `src/services/cli.service.ts` | ✅ |
| Workflow Service | `src/services/workflow.service.ts` | ✅ |
| Knowledge Service | `src/services/knowledge.service.ts` | ✅ |
| Git Service | `src/services/git.service.ts` | ✅ |
| Project Config | `src/services/project-config.service.ts` | ✅ |
| Queue Service | `src/services/queue.service.ts` | ✅ |
| Domain Service | `src/services/domain.service.ts` | ✅ |
| Health Service | `src/services/health.service.ts` | ✅ |
| E2E Runner | `src/services/e2e-runner.service.ts` | ✅ |
| Test Generator | `src/services/test-generator.service.ts` | ✅ |
| Auth Service | `src/services/auth.service.ts` | ✅ |
| Metrics Service | `src/services/metrics.service.ts` | ✅ |
| Config Service | `src/services/config.service.ts` | ✅ |
| CICD Service | `src/services/cicd.service.ts` | ✅ |
| Token Service | `src/services/token.service.ts` | ✅ |
| Stream Service | `src/services/stream.service.ts` | ✅ |
| Ollama Service | `src/services/ollama.service.ts` | ✅ |
| Cache Service | `src/services/cache.service.ts` | ✅ |
| Alert Service | `src/services/alert.service.ts` | ✅ |
| Notification Service | `src/services/notification.service.ts` | ✅ |
| Audit Log Service | `src/services/audit-log.service.ts` | ✅ |
| Feature Flag Service | `src/services/feature-flag.service.ts` | ✅ |
| Schedule Service | `src/services/schedule.service.ts` | ✅ |
| Docker Service | `src/services/docker.service.ts` | ✅ |

### Agent 模块
| 模块 | 文件 | 状态 |
|------|------|------|
| Base Agent | `src/agents/base-agent.ts` | ✅ |
| Orchestrator Agent | `src/agents/orchestrator.agent.ts` | ✅ |
| Builder Agent | `src/agents/builder.agent.ts` | ✅ |
| Verifier Agent | `src/agents/verifier.agent.ts` | ✅ |
| Healer Agent | `src/agents/healer.agent.ts` | ✅ |
| Planner Agent | `src/agents/planner.agent.ts` | ✅ |
| Reviewer Agent | `src/agents/reviewer.agent.ts` | ✅ |
| Deployer Agent | `src/agents/deployer.agent.ts` | ✅ |
| Reporter Agent | `src/agents/reporter.agent.ts` | ✅ |

### 数据库模块
| 模块 | 文件 | 状态 |
|------|------|------|
| Database | `src/db/database.ts` | ✅ |
| TaskRepository | `src/db/repositories/task.repository.ts` | ✅ |
| DomainRepository | `src/db/repositories/domain.repository.ts` | ✅ |

### API 路由
| API | 端点 | 状态 |
|-----|------|------|
| Tasks API | CRUD 操作 | ✅ |
| Agents API | 状态管理 | ✅ |
| Dashboard API | 数据聚合 | ✅ |
| Sessions API | 会话管理 | ✅ |
| Metrics API | Prometheus 格式 | ✅ |
| Human Actions API | 人类介入管理 | ✅ |
| Domains API | Domain 视图 | ✅ |
| Knowledge API | 知识库 | ✅ |
| Health Report API | 健康报告 | ✅ |

### 前端模块
| 组件 | 文件 | 状态 |
|------|------|------|
| Dashboard | `frontend/src/components/Dashboard.tsx` | ✅ |
| TaskList | `frontend/src/components/TaskList.tsx` | ✅ |
| TaskDetail | `frontend/src/components/TaskDetail.tsx` | ✅ |
| AgentList | `frontend/src/components/AgentList.tsx` | ✅ |
| AgentDetail | `frontend/src/components/AgentDetail.tsx` | ✅ |
| HealthStatus | `frontend/src/components/HealthStatus.tsx` | ✅ |
| HealthReport | `frontend/src/components/HealthReport.tsx` | ✅ |
| DomainList | `frontend/src/components/DomainList.tsx` | ✅ |
| KnowledgeList | `frontend/src/components/KnowledgeList.tsx` | ✅ |
| LogViewer | `frontend/src/components/LogViewer.tsx` | ✅ |
| HumanActionBanner | `frontend/src/components/HumanActionBanner.tsx` | ✅ |
| HumanActionModal | `frontend/src/components/HumanActionModal.tsx` | ✅ |
| Loading | `frontend/src/components/Loading.tsx` | ✅ |
| Error | `frontend/src/components/Error.tsx` | ✅ |
| Settings | `frontend/src/components/Settings.tsx` | ✅ |
| App | `frontend/src/App.tsx` | ✅ |

### 前端 Hooks
| Hook | 文件 | 状态 |
|------|------|------|
| useApi | `frontend/src/hooks/useApi.ts` | ✅ |
| useWebSocket | `frontend/src/hooks/useWebSocket.ts` | ✅ |
| useLocalStorage | `frontend/src/hooks/useLocalStorage.ts` | ✅ |
| useDebounce | `frontend/src/hooks/useDebounce.ts` | ✅ |
| useHumanAction | `frontend/src/hooks/useHumanAction.ts` | ✅ |

### 中间件模块
| 中间件 | 文件 | 状态 |
|------|------|------|
| Rate Limiter | `src/middleware/rate-limiter.ts` | ✅ |
| Validator | `src/middleware/validator.ts` | ✅ |
| Error Handler | `src/middleware/error-handler.ts` | ✅ |
| Request Logger | `src/middleware/request-logger.ts` | ✅ |

### DevOps
| 功能 | 文件 | 状态 |
|------|------|------|
| GitHub Actions CI/CD | `.github/workflows/ci.yml` | ✅ |
| Docker | `Dockerfile` | ✅ |
| Docker Compose | `docker-compose.yml` | ✅ |
| .dockerignore | `.dockerignore` | ✅ |

### 文档
| 文档 | 文件 | 状态 |
|------|------|------|
| OpenAPI 规范 | `docs/openapi.yaml` | ✅ |
| 项目进度 | `PROGRESS.md` | ✅ |

## 技术栈

### 后端
- Node.js 18/20 + TypeScript
- Express.js (API 服务器)
- MySQL (数据库)
- WebSocket (实时通信)
- Jest (测试框架)

### 前端
- React 18 + TypeScript
- Vite (构建工具)
- React Router (路由)
- Jest + React Testing Library (测试)

### DevOps
- Docker (容器化)
- GitHub Actions (CI/CD)
- Prometheus (监控)

## 开发方法论

本项目采用严格的 TDD (Test-Driven Development) 方法：
1. **Red**: 编写一个失败的测试
2. **Green**: 编写最小代码使测试通过
3. **Commit**: 提交代码
4. **Repeat**: 重复以上步骤

## 最近提交

```
4924394 fix: Use 127.0.0.1 for health check to avoid IPv6 resolution
6096f3d chore: Use volume mount for faster deployment
6d7450c chore: Use China mirrors for Docker builds
211f3f5 feat(ui): Add pros/cons display for HumanActionModal and use Chinese labels
```

## 项目状态

✅ **生产可用** - 项目已具备完整的功能覆盖，可用于生产环境部署。

---

## 人类介入功能 (Human Intervention)

### 功能概述

当系统检测到以下情况时，会触发人类介入请求：
- 需求描述包含模糊词汇（"可能"、"大概"、"或者"等）
- 需求描述过短（少于10字符）
- 需求描述为空
- 修复多次失败
- 需要资源（API Key等）
- 需要技术方案选择

### 完整流程

```
┌─────────────────────────────────────────────────────────────────┐
│                        任务生命周期                              │
├─────────────────────────────────────────────────────────────────┤
│  [创建任务] → status: pending                                    │
│       ↓                                                         │
│  [Orchestrator 检测问题] → 创建 HumanAction (type: clarification)│
│       ↓                                                         │
│  [任务状态变更] → status: blocked                                │
│       ↓                                                         │
│  [首页横幅显示] "有 N 个任务需要您的介入" [查看详情]              │
│       ↓                                                         │
│  [用户点击横幅] → 弹出澄清弹窗                                   │
│       ├── 提交澄清 → 描述替换为澄清内容，status → pending        │
│       ├── 废弃任务 → status → cancelled                         │
│       └── 延后处理 → 状态保持 blocked，弹窗关闭                  │
│       ↓                                                         │
│  [系统继续处理] → 任务执行                                       │
└─────────────────────────────────────────────────────────────────┘
```

### 状态变化表

| 状态 | 说明 | 可转换到 |
|------|------|---------|
| pending | 待处理 | blocked, in_progress |
| blocked | 已阻塞（等待人类介入） | pending, cancelled |
| in_progress | 执行中 | done, failed, blocked |
| done | 已完成 | - |
| failed | 失败 | pending, blocked |
| cancelled | 已废弃 | - |

### API 端点

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/human-actions` | GET | 获取所有待处理的介入请求 |
| `/api/human-actions/:id` | GET | 获取单个介入请求详情 |
| `/api/human-actions/:id/respond` | POST | 响应介入请求 |
| `/api/human-actions/:id/discard` | POST | 废弃任务 |
| `/api/human-actions/:id/defer` | POST | 延后处理 |

---

## 前端 UI 布局

### 整体布局

```
┌──────────────────────────────────────────────────────────────────┐
│ [⚠️ 有 N 个任务需要您的介入] [查看详情]  ← HumanActionBanner      │
├────────────────┬─────────────────────────────────────────────────┤
│                │                                                 │
│   侧边栏        │              主内容区                           │
│   (240px)       │                                                 │
│                │   ┌─────────────────────────────────────────┐  │
│ 📊 仪表盘       │   │  任务列表 / 任务详情 / Agent列表 等      │  │
│ ✨ 新需求       │   │                                         │  │
│ 📋 任务        │   │                                         │  │
│ 🤖 Agents      │   │                                         │  │
│ 📝 日志        │   │                                         │  │
│ ⚙️ 设置        │   └─────────────────────────────────────────┘  │
│                │                                                 │
└────────────────┴─────────────────────────────────────────────────┘
```

### 任务列表布局

```
┌──────────────────────────────────────────────────────────────────────┐
│ 任务列表                                              [搜索] [筛选▼] │
│ 共 10 个任务                                                          │
├──────────┬─────────────────────┬──────────┬──────┬─────────────┬─────┤
│ 任务单号  │ 任务名称             │ 状态      │ 优先级│ 创建时间     │ 操作 │
├──────────┼─────────────────────┼──────────┼──────┼─────────────┼─────┤
│ #3E356F  │ 用户登录功能         │ 🔴已阻塞  │ P2   │ 2026-03-26  │ 删除 │
│ #7173FD  │ 完整流程测试         │ 🟢待处理  │ P2   │ 2026-03-26  │ 删除 │
│ #234661  │ 测试任务状态更新     │ 🔴已阻塞  │ P2   │ 2026-03-26  │ 删除 │
└──────────┴─────────────────────┴──────────┴──────┴─────────────┴─────┘
```

### 澄清弹窗布局

```
┌─────────────────────────────────────────────┐
│ 需求需要澄清                                 │
├─────────────────────────────────────────────┤
│ 关联任务：用户登录功能                       │
│ 原始需求：可能需要实现一个登录功能            │
│                                             │
│ 需求包含模糊词汇: 可能，请澄清               │
│                                             │
│ ┌─────────────────────────────────────────┐ │
│ │ 请输入澄清内容...                        │ │
│ │                                         │ │
│ └─────────────────────────────────────────┘ │
│                                             │
│ [废弃任务] [延后处理] [取消] [提交]          │
└─────────────────────────────────────────────┘
```

### 状态标签颜色

| 状态 | 颜色 | 背景色 |
|------|------|--------|
| 待处理 | #92400e | #fef3c7 (黄) |
| 执行中 | #1e40af | #dbeafe (蓝) |
| 已完成 | #065f46 | #d1fae5 (绿) |
| 失败 | #991b1b | #fee2e2 (红) |
| 已阻塞 | #9a3412 | #ffedd5 (橙) |
| 已废弃 | #6b7280 | #f3f4f6 (灰) |

### 优先级颜色

| 优先级 | 颜色 |
|--------|------|
| P1 (高) | #dc2626 (红) |
| P2 (中) | 默认 |
| P3 (低) | #9ca3af (灰) |

---

## 默认排序规则

任务列表默认按以下顺序排序：

1. **主排序**: 状态权重
   - blocked (1) - 阻塞任务优先显示
   - pending (2)
   - in_progress (3)
   - failed (4)
   - done (5)
   - cancelled (6)

2. **次排序**: 创建时间（新到旧）

---

## 一对一约束

**业务规则**: 一个任务在同一时间只能有一个 `pending` 状态的 HumanAction

**实现逻辑**:
- 创建 HumanAction 时，检查是否已存在该任务的 pending action
- 如果存在，直接返回已存在的 action，不创建新的
- 这样确保 blocked 任务数 = pending HumanAction 数

**测试用例**: `tests/unit/human-action-one-to-one.test.ts`