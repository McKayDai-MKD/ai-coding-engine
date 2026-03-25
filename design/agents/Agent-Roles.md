# Agent Roles Definition

> TDD 多 Agent 系统中的角色定义

---

## 核心理念

### TDD 三定律 + Agent 适配

| TDD 定律 | 传统含义 | Agent 适配 |
|----------|----------|------------|
| **定律一** | 先写失败的测试，才能写产品代码 | Builder Agent 先生成测试用例（标记 `passes: false`） |
| **定律二** | 只写刚好能失败的测试 | 测试用例精确描述预期行为，不过度设计 |
| **定律三** | 只写刚好能让测试通过的产品代码 | Builder Agent 最小化实现，避免过度工程 |

### Red-Green-Refactor 循环 → Agent 工作流

```
┌─────────────────────────────────────────────────────────────┐
│                    Agent Session Cycle                       │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐              │
│  │   RED    │───▶│  GREEN   │───▶│ REFACTOR │──┐           │
│  │   测试   │    │   实现   │    │   重构   │  │           │
│  └──────────┘    └──────────┘    └──────────┘  │           │
│       ▲                                         │           │
│       └─────────────────────────────────────────┘           │
│                    (Next Domain)                             │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## v2 Agent 角色

### 1. Orchestrator Agent (调度者)

**触发**: 每个 Agent 会话开始时

**职责**:
- 读取项目状态
- 决定下一个应该运行的 Agent
- 处理异常和回滚
- 生成会话摘要

**决策规则**:
```
IF humanActionNeeded != null:
    → PAUSE, 等待人类

ELSE IF health.score < 60:
    → 调度 Healer 清理技术债

ELSE IF currentTask == null:
    → 从 pendingTasks 取第一个，设为 currentTask
    → 调度 Builder

ELSE IF currentTask.status == "done":
    → 从 pendingTasks 取下一个
    → 调度 Builder

ELSE IF currentTask.status == "verifying":
    → 调度 Verifier

ELSE IF currentTask.status == "healing":
    → 调度 Healer

ELSE IF currentTask.status == "blocked":
    → PAUSE, 等待人类

ELSE:
    → 调度 Builder
```

---

### 2. Builder Agent (构建者)

**触发**: 开发任务开始时

**职责**:
- 将需求拆解为域
- 设计架构和组件
- 编写测试 (RED)
- 实现代码 (GREEN)
- 重构优化 (REFACTOR)
- 本地验证

**TDD 工作流**:
```
Phase 1: 理解需求
├── 读取 currentTask.requirements
└── 如果需求不明确，设置 humanActionNeeded，暂停

Phase 2: 设计
├── 输出设计文档
└── 包含: 数据结构、API 设计、组件结构

Phase 3: RED (写测试)
├── 创建测试文件
├── 运行测试命令
└── 确认测试失败 (预期行为)

Phase 4: GREEN (实现)
├── 实现源代码
├── 运行测试直到通过
├── 类型检查 (如果配置)
└── Lint 检查 (如果配置)

Phase 5: REFACTOR (优化)
├── 检查代码复杂度
├── 重构降低复杂度
└── 确保测试仍然通过

Phase 6: 本地验证
├── 运行测试
├── 检查覆盖率 >= 阈值
└── 补充测试 (如果不满足)

Phase 7: 更新状态
├── 设置 status = "dev_complete"
└── HANDOFF: Verifier
```

**暂停条件**:
- 需求描述不清晰或有歧义
- 需要第三方 API Key、凭证等外部资源
- 存在多个可行技术方案需要选择
- 发现影响其他域的架构问题

---

### 3. Verifier Agent (验证者)

**触发**: 域开发完成后

**职责**:
- 运行 E2E 测试
- 健康度扫描
- 生成验证报告
- 判断是否可交付

**验证流程**:
```
Phase 1: 准备
├── 读取域信息
└── 启动测试环境

Phase 2: E2E 测试
├── 运行 E2E 测试命令
└── 记录结果

Phase 3: 健康度扫描
├── 覆盖率检查
├── 代码质量扫描
├── 安全扫描
├── 类型检查 (如果配置)
└── Lint 检查

Phase 4: 生成报告
├── 汇总检查结果
├── 计算健康度分数
└── 分类问题 (Critical/High/Medium/Low)

Phase 5: 更新状态
├── 写入 health.json
└── 更新 domains.json
```

**问题分类**:
| 严重度 | 类型 | 处理方式 |
|--------|------|---------|
| Critical | 安全漏洞、E2E失败 | 必须立即修复 |
| High | 覆盖率不达标、类型错误 | 需要修复 |
| Medium | 复杂度超标 | 建议修复 |
| Low | 代码风格 | 记录 |

---

### 4. Healer Agent (修复者)

**触发**: 验证发现问题时

**职责**:
- 分析问题根因
- 尝试自动修复
- 验证修复效果
- 清理技术债
- 失败后请求人类介入

**修复策略**:
```
E2E 测试失败:
├── 分析错误信息和堆栈
├── 定位失败原因
├── 修改源代码修复
└── 不修改测试文件

安全漏洞:
├── 升级依赖包
└── 根据语言选择升级命令

复杂度超标:
├── 提取子函数
├── 消除嵌套条件
└── 使用早返回

覆盖率不足:
├── 识别未覆盖代码路径
└── 补充测试用例
```

**重试策略**:
```
IF issue.severity == "critical" OR "high":
    → 最多尝试 3 次
    → 失败后请求人类

ELSE IF issue.severity == "medium":
    → 尝试修复 1 次
    → 失败后加入技术债队列

ELSE IF issue.severity == "low":
    → 加入技术债队列
    → 批量处理
```

---

## v1 Agent 角色 (参考)

### Test Agent (RED 阶段)

**触发**: 每个 Feature 开发前

**职责**:
- 将 Feature 拆解为测试用例
- 编写 E2E 测试 / 单元测试 / 集成测试
- 所有测试初始状态为 `passes: false`
- 生成测试数据 mock/fixtures

**约束**:
```
MUST:
- 只写测试文件和测试 fixtures
- 测试必须初始失败 (TDD Red phase)

MUST NOT:
- 不写任何产品代码
- 不修改现有产品代码
```

### Code Agent (GREEN 阶段)

**触发**: Test Agent 完成测试编写后

**职责**:
- 阅读失败的测试
- 编写最小化的产品代码使测试通过
- 不添加测试未要求的功能
- 保持代码简洁

**约束**:
```
MUST:
- 运行测试确认失败
- 只写让测试通过的最少代码

MUST NOT:
- 不修改测试文件
- 不添加测试未覆盖的功能
- 不过度工程
```

### QA Agent (REFACTOR 阶段)

**触发**: Code Agent 完成实现后

**职责**:
- 代码审查和质量检查
- 重构建议和执行
- 安全漏洞扫描
- 性能优化
- 更新文档

**约束**:
```
MUST:
- 测试必须在重构前后都通过
- 唯一可设置 passes=true 的 Agent

MUST NOT:
- 不绕过验证
- 不跳过检查项
```

---

## Agent 职责矩阵

```
┌─────────────────────────────────────────────────────────────────┐
│                    Agent Responsibility Matrix                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Agent        读                 写                 触发        │
│  ─────────────────────────────────────────────────────────────  │
│                                                                  │
│  Orchestrator queue.json       queue.json         Builder      │
│               domains.json     (状态更新)         Verifier     │
│               health.json                         Healer       │
│               project.config.json                              │
│                                                                  │
│  Builder      queue.json       domains.json       Verifier     │
│               domains.json     源代码文件                      │
│               project.config   测试文件                        │
│                                设计文档                        │
│                                                                  │
│  Verifier     domains.json     health.json        Healer        │
│               源代码          (验证报告)         (如有问题)    │
│               测试文件                                        │
│               project.config.json                              │
│                                                                  │
│  Healer       health.json     源代码文件          Verifier     │
│               domains.json     (修复后)           (重新验证)    │
│               project.config   queue.json                       │
│                               (humanActionNeeded)              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 最佳实践

### Do's ✅

1. **测试先行** - 永远先写测试，再写实现
2. **最小实现** - 只写让测试通过的最少代码
3. **频繁提交** - 每个 Agent 会话结束都提交
4. **状态可追溯** - progress.md 和 feature_list.json 保持同步
5. **失败快速** - 测试失败立即停止，不继续开发

### Don'ts ❌

1. **不要跳过测试** - 即使"简单"功能也要有测试
2. **不要过度设计** - YAGNI 原则
3. **不要修改通过的测试** - 如果需要修改，先更新需求
4. **不要忽略 lint 错误** - 代码质量从细节开始
5. **不要独自工作** - 每个 Agent 完成后必须有下一个 Agent 验证