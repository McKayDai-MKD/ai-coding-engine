# AI Coding Engine

![Architecture](assets/architecture.svg)

> A multi-agent system that does software development by TDD: an orchestrator dispatches work to
> builder / verifier / healer agents, scores every delivery on five dimensions, and escalates to a
> human only when it genuinely gets stuck.

一个基于多 Agent 协作的智能编码系统，通过 TDD (测试驱动开发) 方式自动完成软件开发任务。

## 界面

<img src="assets/screenshot-dashboard.png" width="880" alt="Dashboard">

系统概览：Agent 在跑几个、任务待处理/运行中/已完成的分布、内存占用。顶部黄条是需要人工介入的队列。

<table>
<tr>
<td width="50%"><img src="assets/screenshot-agents.png" alt="Agents"></td>
<td width="50%"><img src="assets/screenshot-tasks.png" alt="Tasks"></td>
</tr>
<tr>
<td>八个 Agent 的实时状态：Orchestrator 常驻调度，其余按需唤醒</td>
<td>任务列表：单号、状态、优先级、创建时间，可随时介入或删除</td>
</tr>
</table>

## 特性

- **多 Agent 协作**: Orchestrator、Builder、Verifier、Healer 等 Agent 协同工作
- **TDD 工作流**: 严格遵循 Red-Green-Refactor 循环
- **健康度评分**: 5 维度加权评估（测试、安全、代码质量、架构、性能）
- **知识库集成**: 自动学习和复用解决方案
- **人类介入机制**: 处理需求不明确、修复失败等场景
- **实时进度追踪**: WebSocket 实时推送任务状态

## 架构

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
│  Dashboard │ TaskList │ AgentList │ HumanAction Modal       │
└─────────────────────────────────────────────────────────────┘
                              │ WebSocket + REST API
┌─────────────────────────────────────────────────────────────┐
│                        Backend (Node.js)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │Orchestrator│  │ Builder  │  │ Verifier │  │  Healer  │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │Knowledge │  │E2E Queue │  │Git Workfl│                  │
│  └──────────┘  └──────────┘  └──────────┘                  │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                        Data Layer                            │
│  MySQL (持久化)  │  Redis (缓存)  │  文件系统 (代码)          │
└─────────────────────────────────────────────────────────────┘
```

> 完整部署、验证与排错见 **[docs/SELF-HOST.md](docs/SELF-HOST.md)**。

## 快速开始

### 环境要求

- Node.js 20+
- Docker & Docker Compose
- MySQL 8.0+ (或使用 Docker)
- Redis 7+ (或使用 Docker)

### 安装

1. 克隆仓库

```bash
git clone https://github.com/McKayDai-MKD/ai-coding-engine.git
cd ai-coding
```

2. 安装依赖并构建前端

```bash
npm install
cd frontend && npm install && npm run build && cd ..
```

> `frontend/dist` 是 nginx 容器挂载的目录，**必须先 build**。少了这一步容器照常启动，但 5173 是空白页。

3. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，填入必要的配置
```

4. 启动服务

```bash
# 使用 Docker Compose (推荐)
docker compose up -d

# 或手动启动
npm run dev
```

5. 访问应用

- 前端: http://localhost:5173
- 后端 API: http://localhost:4000
- API 文档: http://localhost:4000/api/health

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `DB_HOST` | MySQL 主机 | localhost |
| `DB_PORT` | MySQL 端口 | 3306 |
| `DB_NAME` | 数据库名 | ai_coding_engine |
| `DB_USER` | 数据库用户 | ai_coding |
| `DB_PASSWORD` | 数据库密码 | - |
| `REDIS_HOST` | Redis 主机 | localhost |
| `REDIS_PORT` | Redis 端口 | 6379 |
| `ANTHROPIC_API_KEY` | Claude API Key | - |
| `ANTHROPIC_BASE_URL` | API Base URL | https://api.anthropic.com |
| `ANTHROPIC_MODEL` | 模型名称 | claude-sonnet-4-6 |

## 开发

### 项目结构

```
ai-coding/
├── src/                    # 后端源码
│   ├── agents/            # Agent 实现
│   ├── api/               # API 路由和 WebSocket
│   ├── core/              # 核心逻辑 (状态机等)
│   ├── db/                # 数据库和 Repository
│   ├── services/          # 业务服务
│   └── types/             # TypeScript 类型定义
├── frontend/              # 前端源码
│   └── src/
│       ├── components/    # React 组件
│       └── hooks/         # React Hooks
├── tests/                 # 测试文件
│   ├── unit/              # 单元测试
│   ├── api/               # API 测试
│   └── integration/       # 集成测试
├── init-db/               # 数据库初始化脚本
├── design/                # 设计文档
└── docker-compose.yml     # Docker 编排
```

### 运行测试

```bash
# 运行所有测试
npm test

# 运行单元测试
npm test -- --testPathPatterns="tests/unit"

# 运行特定测试
npm test -- --testPathPatterns="orchestrator-decision"

# 查看覆盖率
npm run test:coverage
```

### 构建

```bash
# 构建后端
npm run build

# 构建前端
cd frontend && npm run build
```

## Agent 说明

### Orchestrator (编排器)
- 管理任务调度和 Agent 分配
- 实现优先级决策规则
- 监控系统健康状态

### Builder (构建器)
- 执行 TDD 工作流
- 7 阶段: 理解 → 设计 → RED → GREEN → REFACTOR → 验证 → 完成
- 生成代码和测试

### Verifier (验证器)
- 运行测试套件
- 检查代码覆盖率
- 验证功能正确性

### Healer (修复器)
- 分析失败原因
- 自动修复问题
- 贡献知识到知识库

## API 端点

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/health` | GET | 健康检查 |
| `/api/tasks` | GET/POST | 任务列表/创建 |
| `/api/tasks/:id` | GET | 任务详情 |
| `/api/agents` | GET | Agent 列表 |
| `/api/dashboard` | GET | 仪表盘数据 |
| `/api/human-actions` | GET/POST | 人类介入请求 |
| `/api/human-actions/:id/respond` | POST | 响应介入请求 |

## License

MIT — see [LICENSE](LICENSE).