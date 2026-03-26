# 设计文档与实现差距 - TDD 修复计划

## 概述

基于设计文档 (`design/architecture/Detailed-Design.md` 和 `design/agents/Agent-Roles.md`) 与当前代码的对比分析，制定以下 TDD 修复计划。

---

## ✅ 完成状态

| 模块 | 测试数 | 状态 |
|------|--------|------|
| Orchestrator 决策规则 | 12 | ✅ 完成 |
| Domain 状态机 | 24 | ✅ 完成 |
| Builder TDD 工作流 | 16 | ✅ 完成 |
| 健康度评分系统 | 25 | ✅ 完成 |
| E2E 远程执行架构 | 21 | ✅ 完成 |
| 知识库 Agent 集成 | 15 | ✅ 完成 |
| Git 工作流集成 | 34 | ✅ 完成 |
| API 集成测试修复 | - | ✅ 完成 |
| **总计** | **802 通过** | ✅ 全部完成 |

---

## 已完成的实现

### P0 - 核心流程修复

#### Orchestrator 决策规则增强
- ✅ 8 个优先级规则
- ✅ humanActionNeeded 检查 (priority: 2000)
- ✅ 任务阻塞状态检查 (priority: 1500)
- ✅ 健康度检查 (priority: 1000)
- ✅ 任务状态路由 (priority: 800)
- ✅ Domain 状态路由 (priority: 700)

#### Domain 状态机实现
- ✅ 7 种状态：pending, in_progress, dev_complete, verifying, healing, done, blocked
- ✅ 状态转换验证
- ✅ 超时处理（in_progress 4h, verifying 1h, healing 2h）
- ✅ passes 状态管理（仅 Verifier 可设置）

### P1 - Agent 工作流改造

#### Builder Agent TDD 工作流
- ✅ 7 阶段：understand → design → red → green → refactor → verify → complete
- ✅ 需求澄清检测（空需求、模糊词汇）
- ✅ 测试先行（RED 阶段）
- ✅ 最小实现（GREEN 阶段）
- ✅ 覆盖率验证
- ✅ HANDOFF 机制

#### 健康度评分系统
- ✅ 5 维度加权计算：
  - testHealth: 30%
  - security: 25%
  - codeQuality: 20%
  - architecture: 15%
  - performance: 10%
- ✅ 状态判定：excellent, good, warning, poor, critical
- ✅ 趋势检测算法
- ✅ Critical/High 问题处理

### P2 - 架构增强

#### E2E 远程执行架构
- ✅ 任务入队/出队
- ✅ Runner 管理
- ✅ 结果写入
- ✅ 超时处理
- ✅ 优先级排序

#### 知识库 Agent 集成
- ✅ Builder 查询知识
- ✅ Healer 贡献知识
- ✅ 自动入库（同类问题 >= 2 次）
- ✅ 知识评分
- ✅ 标签索引

---

## Phase 1: 核心流程修复 (P0)

### 1.1 Orchestrator 决策规则增强

**目标**: 实现设计文档中定义的完整决策规则

**设计文档要求** (Agent-Roles.md:50-77):
```
IF humanActionNeeded != null → PAUSE
IF health.score < 60 → Healer
IF currentTask.status == "verifying" → Verifier
IF currentTask.status == "healing" → Healer
IF currentTask.status == "blocked" → PAUSE
```

**TDD 测试用例**:

```typescript
// tests/unit/orchestrator-decision.test.ts

describe('OrchestratorAgent - 决策规则', () => {
  describe('人类介入检查', () => {
    it('当 humanActionNeeded 存在时应返回 PAUSE 决策')
    it('当 humanActionNeeded 为 null 时应继续正常流程')
  })

  describe('健康度检查', () => {
    it('当 health.score < 60 时应调度 Healer')
    it('当 health.score >= 60 时应继续正常流程')
  })

  describe('任务状态路由', () => {
    it('当 task.status == "verifying" 时应调度 Verifier')
    it('当 task.status == "healing" 时应调度 Healer')
    it('当 task.status == "blocked" 时应返回 PAUSE 决策')
    it('当 task.status == "dev_complete" 时应触发验证流程')
  })

  describe('Domain 状态路由', () => {
    it('当 domain.status == "pending" 且依赖满足时应调度 Builder')
    it('当 domain.status == "pending" 且依赖不满足时应阻塞')
  })
})
```

**实现步骤**:
1. 创建 `DecisionContext` 接口，包含 humanActionNeeded、health、domain 状态
2. 实现决策规则优先级排序
3. 添加 `humanActionNeeded` 检查规则
4. 添加健康度检查规则
5. 添加任务状态路由规则

---

### 1.2 Domain 状态机实现

**目标**: 实现 7 状态 Domain 生命周期管理

**设计文档要求** (Detailed-Design.md:246-280):
```
pending → in_progress → dev_complete → verifying → done
                 ↓              ↓            ↓
             blocked ← ← ← ← healing ← ← ←
```

**TDD 测试用例**:

```typescript
// tests/unit/domain-state-machine.test.ts

describe('DomainStateMachine', () => {
  describe('状态转换', () => {
    it('pending → in_progress (Builder 开始)')
    it('pending → blocked (依赖未就绪)')
    it('in_progress → dev_complete (TDD 循环完成)')
    it('in_progress → blocked (需求不清)')
    it('dev_complete → verifying (开始验证)')
    it('verifying → done (检查通过)')
    it('verifying → healing (发现问题)')
    it('healing → verifying (修复完成)')
    it('healing → blocked (修复失败3次)')
    it('blocked → in_progress (blocker 清除)')
    it('blocked → pending (人工重新规划)')
  })

  describe('超时处理', () => {
    it('in_progress 超过 4h 应阻塞')
    it('verifying 超过 1h 应重试')
    it('healing 超过 2h 应阻塞')
  })

  describe('passes 状态管理', () => {
    it('只有 Verifier 可以设置 passes=true')
    it('passes=true 需要满足所有条件')
  })
})
```

**实现步骤**:
1. 定义 `DomainStatus` 枚举
2. 创建 `DomainStateMachine` 类
3. 实现状态转换验证
4. 实现超时检测
5. 实现 `passes` 状态管理

---

## Phase 2: Agent 工作流改造 (P1)

### 2.1 Builder Agent TDD 工作流

**目标**: 实现 Red-Green-Refactor 循环

**设计文档要求** (Agent-Roles.md:92-126):
```
Phase 1: 理解需求 → 检查澄清
Phase 2: 设计 → 输出设计文档
Phase 3: RED → 写测试，确认失败
Phase 4: GREEN → 最小实现，测试通过
Phase 5: REFACTOR → 优化代码
Phase 6: 本地验证 → 覆盖率检查
Phase 7: 更新状态 → HANDOFF
```

**TDD 测试用例**:

```typescript
// tests/unit/builder-tdd-workflow.test.ts

describe('BuilderAgent - TDD 工作流', () => {
  describe('Phase 1: 需求理解', () => {
    it('需求为空时应创建 clarification 介入')
    it('需求包含模糊词汇时应创建 clarification 介入')
    it('需求明确时应继续设计阶段')
  })

  describe('Phase 3: RED', () => {
    it('应先创建测试文件')
    it('测试应初始失败')
    it('测试用例应精确描述预期行为')
  })

  describe('Phase 4: GREEN', () => {
    it('应实现最小代码使测试通过')
    it('不应添加测试未要求的功能')
  })

  describe('Phase 5: REFACTOR', () => {
    it('重构后测试应仍然通过')
    it('应检查复杂度是否降低')
  })

  describe('Phase 6: 本地验证', () => {
    it('覆盖率 >= 80% 时应通过')
    it('覆盖率 < 80% 时应补充测试')
  })

  describe('Phase 7: 状态更新', () => {
    it('完成后应设置 domain.status = "dev_complete"')
    it('应触发 Verifier 调度')
  })
})
```

**实现步骤**:
1. 重构 `build()` 方法为阶段式执行
2. 实现 `analyzeRequirement()` 阶段
3. 实现 `design()` 阶段
4. 实现 `red()` 阶段 - 测试先行
5. 实现 `green()` 阶段 - 最小实现
6. 实现 `refactor()` 阶段
7. 实现 `verify()` 阶段
8. 实现 `handoff()` 机制

---

### 2.2 健康度评分系统

**目标**: 实现 5 维度加权健康度评分

**设计文档要求** (Detailed-Design.md:581-684):
```json
{
  "dimensions": {
    "testHealth": { "weight": 0.30 },
    "security": { "weight": 0.25 },
    "codeQuality": { "weight": 0.20 },
    "architecture": { "weight": 0.15 },
    "performance": { "weight": 0.10 }
  }
}
```

**TDD 测试用例**:

```typescript
// tests/unit/health-scoring.test.ts

describe('HealthScoringService', () => {
  describe('维度评分', () => {
    it('testHealth 应基于覆盖率计算')
    it('security 应基于漏洞扫描结果')
    it('codeQuality 应基于复杂度和重复度')
    it('architecture 应基于循环依赖和耦合度')
    it('performance 应基于构建大小和响应时间')
  })

  describe('总分计算', () => {
    it('应使用加权平均计算总分')
    it('Critical 问题应使维度分数归零')
    it('High 问题应扣除 30 分')
  })

  describe('状态判定', () => {
    it('90-100 应为 excellent')
    it('80-89 应为 good')
    it('70-79 应为 warning')
    it('60-69 应为 poor')
    it('0-59 应为 critical')
  })

  describe('趋势检测', () => {
    it('slope < -2 应为 declining_fast')
    it('slope < -0.5 应为 declining')
    it('slope > 0.5 应为 improving')
  })
})
```

**实现步骤**:
1. 创建 `HealthScoringService`
2. 实现各维度评分计算
3. 实现加权总分计算
4. 实现状态判定
5. 实现趋势检测算法
6. 生成 `health.json`

---

## Phase 3: 架构增强 (P2)

### 3.1 E2E 远程执行架构

**目标**: 实现 E2E 任务队列和远程执行

**TDD 测试用例**:

```typescript
// tests/unit/e2e-queue.test.ts

describe('E2E Queue', () => {
  describe('任务入队', () => {
    it('Builder 完成后应创建 E2E 任务')
    it('任务应包含 domain ID 和优先级')
  })

  describe('任务出队', () => {
    it('Runner 应能拉取 pending 任务')
    it('任务状态应变更为 running')
  })

  describe('结果写入', () => {
    it('应记录测试结果和截图')
    it('应包含错误分析和建议')
  })
})
```

### 3.2 知识库 Agent 集成

**TDD 测试用例**:

```typescript
// tests/unit/knowledge-integration.test.ts

describe('Knowledge Integration', () => {
  describe('Builder 查询', () => {
    it('开始开发时应查询相关知识')
    it('应根据任务标签匹配知识条目')
  })

  describe('Healer 贡献', () => {
    it('修复成功后应提取知识')
    it('同类问题出现 >= 2 次应自动入库')
  })
})
```

---

## Phase 4: 完善集成 (P3)

### 4.1 Git 工作流集成

**TDD 测试用例**:

```typescript
// tests/unit/git-workflow.test.ts

describe('Git Workflow', () => {
  describe('分支创建', () => {
    it('域开发开始时应创建 feature 分支')
    it('分支名应为 feature/DOMAIN-{id}-{name}')
  })

  describe('提交策略', () => {
    it('RED 完成后应提交测试文件')
    it('GREEN 完成后应提交实现代码')
    it('提交消息应包含 Domain ID')
  })

  describe('合并策略', () => {
    it('domain.status == "done" 且 passes == true 时可合并')
    it('合并失败时应创建冲突记录')
  })
})
```

---

## 实施顺序

```
Week 1:
├── Day 1-2: Orchestrator 决策规则增强
└── Day 3-5: Domain 状态机实现

Week 2:
├── Day 1-3: Builder TDD 工作流改造
└── Day 4-5: 健康度评分系统

Week 3:
├── Day 1-2: E2E 远程执行架构
└── Day 3-5: 知识库 + Git 集成
```

---

## 验收标准

每个模块完成后应满足:

1. ✅ 所有测试通过
2. ✅ 覆盖率 >= 80%
3. ✅ TypeScript 类型检查通过
4. ✅ 符合设计文档定义的行为