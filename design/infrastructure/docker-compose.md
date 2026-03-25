# Docker Compose Deployment

> AI Coding Engineering System 容器化部署方案

---

## 一、系统架构

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Docker Compose Architecture                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                         Docker Network                               │   │
│  │                        ai-coding-network                            │   │
│  │  ┌───────────────────────────────────────────────────────────────┐  │   │
│  │  │                                                               │  │   │
│  │  │  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐       │  │   │
│  │  │  │  ai-engine  │    │    mysql    │    │    redis    │       │  │   │
│  │  │  │   :3000     │───▶│    :3306    │    │    :6379    │       │  │   │
│  │  │  │             │    │             │    │   (可选)    │       │  │   │
│  │  │  └─────────────┘    └─────────────┘    └─────────────┘       │  │   │
│  │  │         │                                                       │  │   │
│  │  │         │                                                       │  │   │
│  │  │         ▼                                                       │  │   │
│  │  │  ┌─────────────┐    ┌─────────────┐                           │  │   │
│  │  │  │  e2e-runner │    │   adminer   │                           │  │   │
│  │  │  │   (可选)    │    │   :8080     │                           │  │   │
│  │  │  └─────────────┘    │  (管理界面) │                           │  │   │
│  │  │                     └─────────────┘                           │  │   │
│  │  │                                                               │  │   │
│  │  └───────────────────────────────────────────────────────────────┘  │   │
│  │                                                                     │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                        Volume Mounts                                 │   │
│  │  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐          │   │
│  │  │ mysql_data    │  │ project_files │  │    logs       │          │   │
│  │  │ (持久化数据)  │  │  (目标项目)   │  │   (日志)      │          │   │
│  │  └───────────────┘  └───────────────┘  └───────────────┘          │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 二、服务定义

### 2.1 服务列表

| 服务名 | 镜像 | 端口 | 说明 |
|--------|------|------|------|
| ai-engine | 自定义构建 | 3000 | 核心引擎服务 |
| mysql | mysql:8.0 | 3306 | 数据库 |
| redis | redis:7-alpine | 6379 | 缓存/队列 (可选) |
| adminer | adminer:latest | 8080 | 数据库管理界面 |
| e2e-runner | 自定义构建 | - | E2E 测试执行器 (可选) |

---

## 三、Docker Compose 配置

### 3.1 完整配置文件

```yaml
# docker-compose.yml
version: '3.8'

services:
  # ─────────────────────────────────────────────────────────────
  # 核心引擎服务
  # ─────────────────────────────────────────────────────────────
  ai-engine:
    build:
      context: .
      dockerfile: Dockerfile
      args:
        - NODE_VERSION=20
    container_name: ai-coding-engine
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DB_HOST=mysql
      - DB_PORT=3306
      - DB_NAME=ai_coding_engine
      - DB_USER=ai_coding
      - DB_PASSWORD=${DB_PASSWORD:-ai_coding_password}
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - LOG_LEVEL=${LOG_LEVEL:-info}
    volumes:
      - ./projects:/app/projects           # 目标项目目录
      - ./logs:/app/logs                   # 日志目录
      - ./config:/app/config:ro            # 配置文件 (只读)
    depends_on:
      mysql:
        condition: service_healthy
      redis:
        condition: service_started
    networks:
      - ai-coding-network
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  # ─────────────────────────────────────────────────────────────
  # MySQL 数据库
  # ─────────────────────────────────────────────────────────────
  mysql:
    image: mysql:8.0
    container_name: ai-coding-mysql
    restart: unless-stopped
    ports:
      - "3306:3306"
    environment:
      - MYSQL_ROOT_PASSWORD=${MYSQL_ROOT_PASSWORD:-root_password}
      - MYSQL_DATABASE=ai_coding_engine
      - MYSQL_USER=ai_coding
      - MYSQL_PASSWORD=${DB_PASSWORD:-ai_coding_password}
      - MYSQL_CHARSET=utf8mb4
      - MYSQL_COLLATION=utf8mb4_unicode_ci
    volumes:
      - mysql_data:/var/lib/mysql
      - ./init-db:/docker-entrypoint-initdb.d:ro  # 初始化脚本
    command:
      - --character-set-server=utf8mb4
      - --collation-server=utf8mb4_unicode_ci
      - --default-authentication-plugin=mysql_native_password
    networks:
      - ai-coding-network
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-u", "root", "-p${MYSQL_ROOT_PASSWORD:-root_password}"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 30s

  # ─────────────────────────────────────────────────────────────
  # Redis 缓存 (可选)
  # ─────────────────────────────────────────────────────────────
  redis:
    image: redis:7-alpine
    container_name: ai-coding-redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes
    networks:
      - ai-coding-network
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 3

  # ─────────────────────────────────────────────────────────────
  # 数据库管理界面 (可选，生产环境建议移除)
  # ─────────────────────────────────────────────────────────────
  adminer:
    image: adminer:latest
    container_name: ai-coding-adminer
    restart: unless-stopped
    ports:
      - "8080:8080"
    environment:
      - ADMINER_DEFAULT_SERVER=mysql
      - ADMINER_DESIGN=pepa-linha-dark
    depends_on:
      - mysql
    networks:
      - ai-coding-network
    profiles:
      - admin  # 使用 profile 控制是否启动

  # ─────────────────────────────────────────────────────────────
  # E2E 测试执行器 (可选)
  # ─────────────────────────────────────────────────────────────
  e2e-runner:
    build:
      context: ./e2e-runner
      dockerfile: Dockerfile
    container_name: ai-coding-e2e-runner
    restart: unless-stopped
    environment:
      - ENGINE_HOST=ai-engine
      - ENGINE_PORT=3000
      - MAX_CONCURRENT_TESTS=3
    volumes:
      - ./projects:/app/projects:ro        # 只读访问项目
      - ./e2e-results:/app/results         # 测试结果输出
    depends_on:
      - ai-engine
    networks:
      - ai-coding-network
    profiles:
      - e2e  # 使用 profile 控制是否启动

# ─────────────────────────────────────────────────────────────
# 网络配置
# ─────────────────────────────────────────────────────────────
networks:
  ai-coding-network:
    driver: bridge
    ipam:
      driver: default
      config:
        - subnet: 172.28.0.0/16

# ─────────────────────────────────────────────────────────────
# 数据卷
# ─────────────────────────────────────────────────────────────
volumes:
  mysql_data:
    driver: local
  redis_data:
    driver: local
```

### 3.2 开发环境配置

```yaml
# docker-compose.dev.yml
# 开发环境覆盖配置

version: '3.8'

services:
  ai-engine:
    build:
      context: .
      dockerfile: Dockerfile.dev
    environment:
      - NODE_ENV=development
      - LOG_LEVEL=debug
    volumes:
      - ./src:/app/src                  # 源代码热重载
      - ./package.json:/app/package.json
      - ./tsconfig.json:/app/tsconfig.json
    command: npm run dev

  mysql:
    ports:
      - "3306:3306"                     # 开发环境暴露端口

  adminer:
    profiles: []                        # 开发环境默认启动
```

### 3.3 生产环境配置

```yaml
# docker-compose.prod.yml
# 生产环境覆盖配置

version: '3.8'

services:
  ai-engine:
    build:
      context: .
      dockerfile: Dockerfile
      args:
        - NODE_ENV=production
    environment:
      - NODE_ENV=production
      - LOG_LEVEL=warn
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
        reservations:
          cpus: '1'
          memory: 1G
      restart_policy:
        condition: on-failure
        delay: 5s
        max_attempts: 3
        window: 120s

  mysql:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 4G
        reservations:
          cpus: '1'
          memory: 2G
```

---

## 四、Dockerfile

### 4.1 主服务 Dockerfile

```dockerfile
# Dockerfile
# AI Coding Engine 主服务

# ─────────────────────────────────────────────────────────────
# 构建阶段
# ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# 安装依赖
COPY package*.json ./
RUN npm ci --only=production

# 复制源代码
COPY . .

# 构建 (如果是 TypeScript)
RUN npm run build

# ─────────────────────────────────────────────────────────────
# 运行阶段
# ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

# 创建非 root 用户
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 aiengine

# 复制构建产物
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# 复制配置文件
COPY --chown=aiengine:nodejs ./config ./config

# 创建必要目录
RUN mkdir -p /app/logs /app/projects \
    && chown -R aiengine:nodejs /app/logs /app/projects

USER aiengine

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

CMD ["node", "dist/index.js"]
```

### 4.2 开发环境 Dockerfile

```dockerfile
# Dockerfile.dev
# 开发环境配置

FROM node:20-alpine

WORKDIR /app

# 安装开发工具
RUN apk add --no-cache git bash curl

# 复制依赖文件
COPY package*.json ./
RUN npm install

# 复制源代码 (会被 volume 覆盖)
COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
```

### 4.3 E2E Runner Dockerfile

```dockerfile
# e2e-runner/Dockerfile
# E2E 测试执行器

FROM mcr.microsoft.com/playwright:v1.40.0-jammy

WORKDIR /app

# 安装依赖
COPY package*.json ./
RUN npm ci --only=production

# 复制脚本
COPY . .

# 创建结果目录
RUN mkdir -p /app/results

EXPOSE 3001

CMD ["node", "src/runner.js"]
```

---

## 五、环境变量配置

### 5.1 环境变量文件

```bash
# .env.example
# 复制为 .env 并填写实际值

# ─────────────────────────────────────────────────────────────
# 数据库配置
# ─────────────────────────────────────────────────────────────
MYSQL_ROOT_PASSWORD=your_root_password_here
DB_PASSWORD=your_db_password_here

# ─────────────────────────────────────────────────────────────
# LLM API 配置
# ─────────────────────────────────────────────────────────────
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# 可选：OpenAI
# OPENAI_API_KEY=your_openai_api_key_here

# ─────────────────────────────────────────────────────────────
# 日志配置
# ─────────────────────────────────────────────────────────────
LOG_LEVEL=info

# ─────────────────────────────────────────────────────────────
# 安全配置
# ─────────────────────────────────────────────────────────────
JWT_SECRET=your_jwt_secret_here
API_KEY=your_api_key_here

# ─────────────────────────────────────────────────────────────
# 功能开关
# ─────────────────────────────────────────────────────────────
ENABLE_E2E_RUNNER=true
ENABLE_KNOWLEDGE_BASE=true
MAX_RETRY_COUNT=3
```

### 5.2 配置管理

```yaml
# config/default.yml
# 应用配置

app:
  name: ai-coding-engine
  port: 3000
  env: ${NODE_ENV:development}

database:
  host: ${DB_HOST:mysql}
  port: ${DB_PORT:3306}
  name: ${DB_NAME:ai_coding_engine}
  user: ${DB_USER:ai_coding}
  password: ${DB_PASSWORD}
  pool:
    min: 2
    max: 10

redis:
  host: ${REDIS_HOST:redis}
  port: ${REDIS_PORT:6379}

llm:
  provider: anthropic
  model: claude-sonnet-4-6
  apiKey: ${ANTHROPIC_API_KEY}
  maxTokens: 4096
  temperature: 0.7

gates:
  coverage: 80
  complexity: 15
  typeErrors: 0
  lintErrors: 0

retry:
  maxAttempts: 3
  baseDelay: 1000
  maxDelay: 30000

logging:
  level: ${LOG_LEVEL:info}
  format: json
  output: /app/logs/app.log
```

---

## 六、目录结构

```
ai-coding-engine/
├── docker-compose.yml           # 主配置
├── docker-compose.dev.yml       # 开发环境覆盖
├── docker-compose.prod.yml      # 生产环境覆盖
├── Dockerfile                   # 主服务镜像
├── Dockerfile.dev               # 开发环境镜像
├── .env.example                 # 环境变量模板
├── .dockerignore                # Docker 忽略文件
│
├── init-db/                     # 数据库初始化
│   ├── 01-schema.sql
│   └── 02-seed.sql
│
├── config/                      # 配置文件
│   ├── default.yml
│   └── prompts/
│
├── projects/                    # 目标项目目录
│   └── (挂载的项目)
│
├── logs/                        # 日志目录
│
├── e2e-runner/                  # E2E 执行器
│   ├── Dockerfile
│   └── src/
│
└── scripts/                     # 运维脚本
    ├── start.sh
    ├── stop.sh
    ├── backup.sh
    └── health-check.sh
```

---

## 七、运维脚本

### 7.1 启动脚本

```bash
#!/bin/bash
# scripts/start.sh

set -e

echo "Starting AI Coding Engine..."

# 检查 .env 文件
if [ ! -f .env ]; then
    echo "Error: .env file not found. Please copy .env.example to .env and configure."
    exit 1
fi

# 创建必要目录
mkdir -p logs projects

# 启动服务
docker compose up -d

# 等待服务健康
echo "Waiting for services to be healthy..."
docker compose ps

echo "AI Coding Engine started successfully!"
echo "- API: http://localhost:3000"
echo "- Adminer: http://localhost:8080 (if enabled)"
```

### 7.2 停止脚本

```bash
#!/bin/bash
# scripts/stop.sh

echo "Stopping AI Coding Engine..."

docker compose down

echo "Services stopped."
```

### 7.3 健康检查脚本

```bash
#!/bin/bash
# scripts/health-check.sh

echo "Checking service health..."

# 检查容器状态
docker compose ps

# 检查 API
echo ""
echo "API Health Check:"
curl -s http://localhost:3000/health | jq . || echo "API not responding"

# 检查数据库
echo ""
echo "Database Connection:"
docker compose exec mysql mysqladmin ping -h localhost -u root -p${MYSQL_ROOT_PASSWORD}
```

### 7.4 备份脚本

```bash
#!/bin/bash
# scripts/backup.sh

BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

echo "Creating backup..."

# 备份 MySQL
docker compose exec mysql mysqldump \
    -u root -p${MYSQL_ROOT_PASSWORD} \
    --single-transaction \
    --routines \
    --triggers \
    ai_coding_engine > "$BACKUP_DIR/db_$TIMESTAMP.sql"

# 压缩
gzip "$BACKUP_DIR/db_$TIMESTAMP.sql"

echo "Backup created: $BACKUP_DIR/db_$TIMESTAMP.sql.gz"

# 清理旧备份 (保留最近7个)
ls -t $BACKUP_DIR/db_*.sql.gz | tail -n +8 | xargs -r rm
```

---

## 八、部署命令

### 8.1 常用命令

```bash
# 启动所有服务
docker compose up -d

# 启动包含管理界面
docker compose --profile admin up -d

# 启动包含 E2E Runner
docker compose --profile e2e up -d

# 查看日志
docker compose logs -f ai-engine

# 查看服务状态
docker compose ps

# 重启服务
docker compose restart ai-engine

# 进入容器
docker compose exec ai-engine sh

# 执行数据库迁移
docker compose exec ai-engine npm run migrate

# 查看资源使用
docker stats

# 停止并清理
docker compose down -v

# 生产环境部署
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 8.2 更新部署

```bash
# 拉取最新代码
git pull

# 重新构建并启动
docker compose build --no-cache ai-engine
docker compose up -d ai-engine

# 检查状态
docker compose logs -f ai-engine
```

---

## 九、监控配置

### 9.1 Prometheus 配置 (可选)

```yaml
# prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'ai-engine'
    static_configs:
      - targets: ['ai-engine:3000']
```

### 9.2 Grafana Dashboard (可选)

```yaml
# 添加到 docker-compose.yml
grafana:
  image: grafana/grafana:latest
  ports:
    - "3001:3000"
  volumes:
    - grafana_data:/var/lib/grafana
  depends_on:
    - prometheus
  networks:
    - ai-coding-network
```

---

## 十、安全建议

### 10.1 生产环境检查清单

```
□ 修改所有默认密码
□ 限制端口暴露 (不暴露数据库端口到公网)
□ 使用 secrets 管理敏感信息
□ 配置 HTTPS (使用 nginx 反向代理)
□ 定期备份数据库
□ 设置资源限制
□ 配置日志轮转
□ 定期更新基础镜像
□ 使用安全扫描工具检查镜像
□ 限制容器间网络通信
```

### 10.2 Nginx 反向代理配置

```nginx
# nginx.conf
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;

    location / {
        proxy_pass http://ai-engine:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```