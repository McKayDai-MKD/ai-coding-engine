# AI Coding Engineering Architecture v2

> 面向1人公司的精简化、高精度、自愈式 AI 编码系统

---

## 📢 项目进度

**当前版本**: v0.1.0 (2026-03-25)

详见: **[PROGRESS.md](PROGRESS.md)** - 完整的实现进度与模块说明

| 模块 | 状态 |
|------|------|
| 类型系统 | ✅ 完成 |
| 数据库层 | ✅ 完成 |
| Agent 系统 | ✅ 完成 |
| API 层 | ✅ 完成 |
| Docker 部署 | ✅ 完成 |
| Web Dashboard | ⏳ 待开发 |

---

## 文档索引

```
design/
│
├── README.md                           # 本文件 - 文档导航
│
├── architecture/                       # 架构设计
│   ├── Architecture-v2.md              # v2 核心架构
│   ├── Detailed-Design.md              # 详细设计文档
│   └── Architecture-Comparison.md      # 架构对比分析
│
├── agents/                             # Agent 设计
│   ├── Agent-Prompts.md                # Agent 提示词 (多语言支持)
│   └── Agent-Roles.md                  # Agent 角色定义
│
├── knowledge/                          # 知识库系统
│   └── Knowledge-Base-System.md        # 知识库设计
│
├── config/                             # 配置文件
│   ├── system-config.json              # 系统配置
│   ├── workflow-config.yaml            # 工作流配置
│   └── project-config-schema.md        # 项目配置 Schema
│
└── examples/                           # 示例文件
    ├── feature_list.example.json       # Feature List 示例
    ├── knowledge-index.example.json    # 知识索引示例
    ├── knowledge-entry.example.md      # 知识条目示例
    └── project-config.example.json     # 项目配置示例
```

---

## 快速导航

### 核心概念

| 文档 | 说明 |
|------|------|
| [Architecture-v2.md](architecture/Architecture-v2.md) | v2 精简架构 - 3个Agent、单队列、域聚焦开发 |
| [Detailed-Design.md](architecture/Detailed-Design.md) | 完整的数据结构、E2E执行、健康度算法 |
| [Agent-Prompts.md](agents/Agent-Prompts.md) | 可直接使用的 Agent System Prompts |

### v2 核心特点

```
┌─────────────────────────────────────────────────────────────────┐
│              v2 架构 (面向1人公司)                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Agent 数量: 6个 → 3个                                          │
│  ├── Orchestrator (调度者)                                      │
│  ├── Builder (构建者) - 合并 Test/Code/QA                       │
│  └── Healer (修复者)                                            │
│                                                                  │
│  队列数量: 多个 → 1个                                           │
│  └── 统一的人类待办队列                                          │
│                                                                  │
│  工作模式: 并行异步 → 串行同步                                   │
│  └── 每次只做一件事                                              │
│                                                                  │
│  精度保障: Agent分工 → 工具强制                                  │
│  └── 覆盖率门禁、复杂度检查、安全扫描                            │
│                                                                  │
│  自愈能力: 有限 → 优先自愈                                       │
│  └── 自动修复3次后才请求人类                                     │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 使用方式

### 作为 System Prompt

将 `agents/Agent-Prompts.md` 中对应 Agent 的内容直接作为系统提示词。

### 作为配置文件

读取 `config/` 目录下的配置文件：
- `system-config.json` - 决策规则、文件路径、Schema
- `workflow-config.yaml` - 会话生命周期、执行模板

### 初始化新项目

参考 `examples/` 目录下的示例文件创建项目结构。

---

## 核心约束

```
使用场景: 1人公司，只有1个人类用户驱动
关键约束: 人类精力有限

意味着:
• 无法频繁介入决策
• 无法同时关注多个异步队列
• 需要系统"静默运行"
• 介入时必须是最重要的事
• 不需要复杂的多方协调机制
```

---

## 文档版本

| 版本 | 说明 |
|------|------|
| v1 | 多Agent架构 (6个Agent) |
| v2 | 精简架构 (3个Agent) - 当前版本 |