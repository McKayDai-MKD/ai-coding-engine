# 从零恢复运行环境

这台机器关掉之后，照这份文档可以在任何一台装好 Docker 的 Linux 上重建。命令按顺序执行，
顺序错了会出现「容器起来了但页面空白」这类问题。

## 前置

- Docker 20+ 与 Docker Compose v2（`docker compose version` 有输出）
- Node.js 20+（**只在构建前端时需要**，运行期全在容器里）
- 约 3 GB 磁盘（镜像 ~1.5 G + 前端构建产物 ~0.3 G + 数据库卷）

## 五步启动

### 1. 拉代码

```bash
git clone https://github.com/McKayDai-MKD/ai-coding-engine.git
cd ai-coding-engine
```

### 2. 装后端依赖

```bash
npm install
```

### 3. 构建前端（**不能跳过**）

```bash
cd frontend && npm install && npm run build && cd ..
```

这一步产出 `frontend/dist/`。`docker-compose.yml` 里的 `frontend` 是 nginx 容器，
挂载的是 `./frontend/dist`。**如果没 build 就直接 `docker compose up`，容器会正常启动，
但访问 5173 是空白页** —— 挂了一个空目录进去。这是最容易踩的坑。

### 4. 配置环境变量

```bash
cp .env.example .env
```

至少改这几项：

| 变量 | 说明 |
|---|---|
| `DB_PASSWORD` | MySQL 业务库密码，自己定 |
| `DB_ROOT_PASSWORD` | MySQL root 密码，自己定 |
| `ANTHROPIC_API_KEY` | **必填**，任何 Anthropic 兼容端点 |
| `ANTHROPIC_BASE_URL` | 用官方就留默认；用中转才改 |

数据库名、用户名、端口在 `.env.example` 里都有默认值，不动也可以用。

### 5. 起服务

```bash
docker compose up -d
```

首次启动 MySQL 会自动执行 `init-db/01-schema.sql`（建表）和 `init-db/02-seed.sql`（种子数据），
所以起来之后界面里是有示例任务的，不是空壳。

## 验证

```bash
curl -s localhost:4000/api/health       # 期望 {"success":true,"data":{"status":"healthy"}}
curl -sI localhost:5173 | head -1       # 期望 HTTP/1.1 200 OK
curl -s localhost:4000/api/dashboard    # 期望有 agents / tasks 计数
```

浏览器打开 `http://<host>:5173`，应该看到「系统概览 + 3 个需要介入的任务」。

## 必须自备、仓库里没有的东西

| 东西 | 为什么不在仓库里 |
|---|---|
| `ANTHROPIC_API_KEY`（或兼容端点的 key） | 密钥，任何情况下都不该入库 |
| MySQL 密码 | 同上，`.env.example` 里只有占位值 |
| 真实任务数据 | `init-db/02-seed.sql` 只有演示数据 |

## 常见失败

**页面 200 但全白**
`frontend/dist` 不存在或为空 → 回到第 3 步。判断方法：`ls frontend/dist` 应该看到 `index.html` 和 `assets/`。

**`/api/health` 返回 502 / 连不上**
后端没起来或 MySQL 没就绪。`docker compose ps` 看 `ai-coding-mysql` 是否 healthy，
`docker compose logs backend --tail 50` 看报错。MySQL 首次初始化要 20–30 秒。

**WebSocket 连不上（日志页不刷新）**
前端走同源 `/ws`，由 nginx 反代到 backend。如果自己套了 CDN 或反向代理，
要确保 `/ws` 也带 `Upgrade` / `Connection: upgrade` 头透传。

**端口冲突**
4000（后端）/ 5173（前端）/ 3309（MySQL）/ 6381（Redis）任一被占，
改 `docker-compose.yml` 的 ports 映射即可，`.env` 里的 `FRONTEND_PORT` 可覆盖前端端口。

**改了代码不生效**
前端是静态产物，改完要重新 `npm run build` 再 `docker compose restart frontend`。

## 目录里哪些东西是运行时产生的（不用备份）

- `frontend/dist/`、`dist/`、`coverage/`、`logs/` —— 构建或运行产物
- `node_modules/` —— 依赖
- `.env` —— 本地配置

要保留的只有数据库卷：`docker compose down` 不会删卷，`down -v` 才会。
