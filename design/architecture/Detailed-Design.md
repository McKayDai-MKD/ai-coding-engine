# AI Coding Architecture v2 - Detailed Design

> 所有待讨论细节的完整建议

---

## 一、数据结构定义

### 1.1 queue.json

```json
{
  "$schema": "queue",
  "version": "1.0.0",

  "currentTask": {
    "id": "TASK-001",
    "type": "domain",
    "name": "用户认证域",
    "description": "实现用户登录、注册、Token管理",
    "status": "in_progress",
    "priority": 1,
    "startedAt": "2024-01-16T10:00:00Z",
    "estimatedComplexity": "medium"
  },

  "pendingTasks": [
    {
      "id": "TASK-002",
      "type": "domain",
      "name": "实时聊天域",
      "priority": 2,
      "dependencies": ["TASK-001"],
      "estimatedComplexity": "high"
    },
    {
      "id": "TASK-003",
      "type": "domain",
      "name": "支付集成域",
      "priority": 3,
      "dependencies": ["TASK-001"],
      "estimatedComplexity": "high"
    }
  ],

  "completedTasks": ["TASK-000"],

  "humanActionNeeded": null,

  "lastDecision": {
    "action": "Builder",
    "reason": "TASK-001 status is in_progress",
    "timestamp": "2024-01-16T10:00:00Z"
  },

  "statistics": {
    "totalTasks": 4,
    "completed": 1,
    "inProgress": 1,
    "pending": 2,
    "blocked": 0
  }
}
```

### 1.2 domains.json

```json
{
  "$schema": "domains",
  "version": "1.0.0",

  "domains": [
    {
      "id": "DOMAIN-001",
      "taskId": "TASK-001",
      "name": "用户认证域",
      "description": "用户登录、注册、Token管理",

      "status": "dev_complete",
      "passes": false,

      "files": {
        "source": ["src/auth/login.ts", "src/auth/register.ts", "src/auth/token.ts"],
        "tests": ["tests/unit/auth.test.ts"],
        "docs": ["docs/design/auth.md"]
      },

      "health": {
        "score": 75,
        "coverage": 82,
        "complexity": 12,
        "lastScan": "2024-01-16T11:00:00Z"
      },

      "sessions": [
        {
          "phase": "design",
          "startedAt": "2024-01-16T10:00:00Z",
          "endedAt": "2024-01-16T10:15:00Z",
          "outcome": "success"
        },
        {
          "phase": "development",
          "startedAt": "2024-01-16T10:15:00Z",
          "endedAt": "2024-01-16T11:00:00Z",
          "outcome": "success",
          "retryCount": 0
        }
      ],

      "fixHistory": [],

      "relatedKnowledge": [],

      "blockers": []
    }
  ],

  "statistics": {
    "totalDomains": 3,
    "byStatus": {
      "pending": 2,
      "in_progress": 0,
      "dev_complete": 1,
      "verifying": 0,
      "healing": 0,
      "done": 0,
      "blocked": 0
    }
  }
}
```

### 1.3 health.json

```json
{
  "$schema": "health",
  "version": "1.0.0",

  "overallScore": 78,
  "status": "warning",
  "lastUpdated": "2024-01-16T11:30:00Z",

  "dimensions": {
    "testHealth": {
      "score": 85,
      "status": "pass",
      "metrics": {
        "unitCoverage": { "value": 82, "target": 80, "status": "pass" },
        "integrationCoverage": { "value": 65, "target": 60, "status": "pass" },
        "e2ePassRate": { "value": 100, "target": 100, "status": "pass" }
      }
    },

    "codeQuality": {
      "score": 72,
      "status": "warning",
      "metrics": {
        "maxComplexity": { "value": 18, "target": 15, "status": "warning" },
        "avgComplexity": { "value": 8, "target": 10, "status": "pass" },
        "codeDuplication": { "value": 2.5, "target": 3, "status": "pass" },
        "codeSmells": { "value": 3, "target": 5, "status": "pass" }
      }
    },

    "security": {
      "score": 95,
      "status": "pass",
      "metrics": {
        "criticalVulnerabilities": { "value": 0, "target": 0, "status": "pass" },
        "highVulnerabilities": { "value": 0, "target": 0, "status": "pass" },
        "mediumVulnerabilities": { "value": 1, "target": 3, "status": "pass" },
        "secretLeaks": { "value": 0, "target": 0, "status": "pass" }
      }
    },

    "architecture": {
      "score": 90,
      "status": "pass",
      "metrics": {
        "circularDependencies": { "value": 0, "target": 0, "status": "pass" },
        "couplingScore": { "value": 25, "target": 30, "status": "pass" },
        "unusedCode": { "value": 3, "target": 5, "status": "pass" }
      }
    }
  },

  "issues": [
    {
      "id": "ISSUE-001",
      "domain": "DOMAIN-001",
      "type": "codeQuality",
      "severity": "medium",
      "title": "函数复杂度过高",
      "description": "函数 handleLogin 复杂度为 18，超过阈值 15",
      "location": {
        "file": "src/auth/login.ts",
        "line": 45,
        "function": "handleLogin"
      },
      "suggestion": "提取子函数降低复杂度",
      "status": "open",
      "createdAt": "2024-01-16T11:30:00Z"
    }
  ],

  "history": [
    { "date": "2024-01-14", "score": 85 },
    { "date": "2024-01-15", "score": 82 },
    { "date": "2024-01-16", "score": 78 }
  ],

  "trend": "declining",

  "alerts": []
}
```

### 1.4 任务类型定义

```
Task Types:
───────────

domain: 域开发任务
  - 完整的开发循环
  - 包含设计、测试、实现、验证

fix: 修复任务
  - 由 Healer 触发
  - 修复特定问题

techdebt: 技术债清理
  - 由健康度扫描触发
  - 批量处理 Medium/Low 问题

review: 架构审查
  - 由趋势恶化触发
  - 人工参与决策
```

---

## 二、Domain 状态机完整定义

### 2.1 状态定义

```
┌─────────────────────────────────────────────────────────────────┐
│                    Domain State Machine                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  状态           说明                    超时      可转换状态     │
│  ─────────────────────────────────────────────────────────────  │
│                                                                  │
│  null          域未创建              -        pending           │
│                                                                  │
│  pending       等待开发              -        in_progress       │
│                                      ↑        (阻塞时)blocked   │
│                                                                  │
│  in_progress   正在开发              4h       dev_complete      │
│                                      ↑        blocked           │
│                                                                  │
│  dev_complete  开发完成，待验证      30min    verifying         │
│                                                                  │
│  verifying     正在验证              1h       done              │
│                                      ↑        healing           │
│                                      ↑        blocked           │
│                                                                  │
│  healing       正在修复              2h       verifying         │
│                                      ↑        blocked           │
│                                                                  │
│  done          已完成                -        (回归时)healing   │
│                                                                  │
│  blocked       被阻塞                -        in_progress       │
│                                      ↑        pending           │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 状态转换矩阵

| 当前状态 | 目标状态 | 触发条件 | 执行者 | 副作用 |
|----------|----------|----------|--------|--------|
| null | pending | Orchestrator 创建域 | Orchestrator | 写入 domains.json |
| pending | in_progress | Builder 开始开发 | Orchestrator | 更新 queue.json |
| pending | blocked | 依赖域未完成 | Orchestrator | 记录 blocker |
| in_progress | dev_complete | TDD 循环完成 | Builder | 写入文件，更新 health |
| in_progress | blocked | 需求不清/资源缺失 | Builder | 设置 humanActionNeeded |
| dev_complete | verifying | 开始 E2E 验证 | Orchestrator | 触发 E2E 任务 |
| verifying | done | 所有检查通过 | Verifier | 设置 passes=true |
| verifying | healing | 发现 Critical/High 问题 | Verifier | 创建 issue 记录 |
| verifying | blocked | E2E Runner 不可用 | Verifier | 记录 blocker |
| healing | verifying | 修复完成 | Healer | 更新 fixHistory |
| healing | blocked | 修复失败 >= 3 次 | Healer | 设置 humanActionNeeded |
| done | healing | 回归检测到问题 | Verifier | 创建回归 issue |
| blocked | in_progress | blocker 被清除 | Orchestrator | 清除 humanActionNeeded |
| blocked | pending | 人工决定重新规划 | Human | 重置状态 |

### 2.3 状态转换时序图

```
正常流程:
─────────

    ┌──────────┐     Builder      ┌──────────────┐     Verifier    ┌──────┐
    │ pending  │ ───────────────▶ │ in_progress  │ ───────────────▶ │ done │
    └──────────┘                   └──────────────┘                  └──────┘
                                        │    ▲
                                        ▼    │
                                  ┌──────────────┐
                                  │ dev_complete │
                                  └──────────────┘
                                        │    ▲
                                        ▼    │
                                  ┌──────────────┐
                                  │  verifying   │
                                  └──────────────┘


异常流程:
─────────

    ┌──────────┐                   ┌──────────────┐
    │ pending  │ ──(依赖未就绪)──▶ │   blocked    │
    └──────────┘                   └──────────────┘
                                        │
                                        │ (依赖就绪)
                                        ▼
                                  ┌──────────────┐
                                  │ in_progress  │
                                  └──────────────┘
                                        │
                                        │ (需求不清)
                                        ▼
                                  ┌──────────────┐     清除blocker    ┌──────────────┐
                                  │   blocked    │ ◀────────────────▶ │    Human     │
                                  └──────────────┘                    └──────────────┘


修复流程:
─────────

    ┌──────────────┐     发现问题     ┌──────────┐     修复成功    ┌──────────────┐
    │  verifying   │ ───────────────▶ │ healing  │ ───────────────▶ │  verifying   │
    └──────────────┘                  └──────────┘                  └──────────────┘
                                            │
                                            │ (修复失败3次)
                                            ▼
                                      ┌──────────────┐     人工修复    ┌──────────┐
                                      │   blocked    │ ◀──────────────▶ │  Human   │
                                      └──────────────┘                  └──────────┘
```

### 2.4 状态超时处理

```json
{
  "timeoutConfig": {
    "in_progress": {
      "duration": "4h",
      "action": "block",
      "message": "开发超时，可能域粒度过大或遇到阻塞",
      "escalate": true
    },
    "dev_complete": {
      "duration": "30min",
      "action": "auto_trigger_verify",
      "message": "自动触发验证流程"
    },
    "verifying": {
      "duration": "1h",
      "action": "retry",
      "maxRetries": 2,
      "fallback": "block",
      "message": "验证超时，可能是 E2E Runner 问题"
    },
    "healing": {
      "duration": "2h",
      "action": "block",
      "message": "修复超时，可能需要人工介入"
    }
  }
}
```

### 2.5 passes 状态管理

```
passes 字段管理规则:
────────────────────

passes = true 的唯一授权者: Verifier Agent

设置条件:
  - 所有 E2E 测试通过
  - 健康度分数 >= 60
  - 无 Critical 或 High 级别问题
  - 覆盖率 >= gates.coverage

passes = false 的情况:
  - 域创建时初始值
  - 回归检测到问题
  - 修复导致新问题

passes 状态转换记录:
  每次改变 passes 值时，必须记录:
  - 时间戳
  - 改变原因
  - 健康度快照
  - 触发 Agent
```

---

## 二、E2E 远程执行

### 2.1 架构设计

```
┌─────────────────────────────────────────────────────────────────┐
│                    E2E Remote Execution                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐         ┌─────────────┐         ┌───────────┐ │
│  │   Builder   │───────▶ │   E2E       │───────▶ │  Result   │ │
│  │   (本地)    │  触发    │   Queue     │  拉取    │  Queue    │ │
│  └─────────────┘         └──────┬──────┘         └─────┬─────┘ │
│                                 │                      │       │
│                                 ▼                      │       │
│                          ┌─────────────┐              │       │
│                          │   E2E       │              │       │
│                          │   Runner    │──────────────┘       │
│                          │   (远程)    │  写入结果            │
│                          └─────────────┘                      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 E2E 任务队列

```json
{
  "pendingE2E": [
    {
      "id": "E2E-001",
      "domain": "DOMAIN-001",
      "triggeredAt": "2024-01-16T11:00:00Z",
      "triggeredBy": "Builder",
      "status": "pending",
      "priority": 1
    }
  ],

  "runningE2E": [
    {
      "id": "E2E-002",
      "domain": "DOMAIN-002",
      "startedAt": "2024-01-16T11:05:00Z",
      "runner": "runner-01",
      "status": "running"
    }
  ],

  "completedE2E": [
    {
      "id": "E2E-000",
      "domain": "DOMAIN-000",
      "status": "passed",
      "startedAt": "2024-01-16T10:00:00Z",
      "endedAt": "2024-01-16T10:15:00Z",
      "duration": 900,
      "runner": "runner-01"
    }
  ]
}
```

### 2.3 E2E 结果报告

```json
{
  "id": "E2E-001",
  "domain": "DOMAIN-001",
  "status": "failed",
  "executedAt": "2024-01-16T11:30:00Z",
  "duration": 180,
  "runner": "runner-01",

  "summary": {
    "total": 8,
    "passed": 6,
    "failed": 2,
    "skipped": 0
  },

  "results": [
    {
      "test": "用户可以使用正确凭证登录",
      "status": "passed",
      "duration": 2.5
    },
    {
      "test": "用户使用错误密码显示错误提示",
      "status": "passed",
      "duration": 1.8
    },
    {
      "test": "登录成功后跳转到首页",
      "status": "failed",
      "duration": 5.2,
      "error": {
        "message": "AssertionError: Expected element '#welcome' to be visible",
        "stack": "at LoginPage.spec.ts:45:12",
        "screenshot": "screenshots/E2E-001/login-failure.png",
        "video": "videos/E2E-001/login-failure.webm"
      },
      "analysis": {
        "suspectedCause": "Welcome element not rendered after login",
        "suspectedFile": "src/auth/login.ts",
        "suspectedLine": 78
      }
    }
  ],

  "artifacts": {
    "screenshots": "artifacts/E2E-001/screenshots/",
    "videos": "artifacts/E2E-001/videos/",
    "logs": "artifacts/E2E-001/logs/"
  }
}
```

### 2.4 Runner 配置

```json
{
  "runners": [
    {
      "id": "runner-01",
      "url": "http://192.168.1.100:3000",
      "status": "idle",
      "capabilities": ["playwright", "chrome", "firefox"],
      "maxConcurrency": 3
    },
    {
      "id": "runner-02",
      "url": "http://192.168.1.101:3000",
      "status": "busy",
      "currentJob": "E2E-002",
      "capabilities": ["playwright", "chrome"],
      "maxConcurrency": 2
    }
  ]
}
```

### 2.5 执行流程

```
1. Builder 完成开发
2. 写入 E2E 任务到 e2e_queue.json
3. 设置 domain.status = "verifying"

4. E2E Runner (远程/定时)
   - 轮询 e2e_queue.json
   - 拉取 pending 任务
   - 执行测试
   - 写入结果到 e2e_results.json

5. Verifier Agent
   - 读取 e2e_results.json
   - 分析结果
   - 决定下一步动作
```

---

## 三、健康度评分算法

### 3.1 维度权重

```
┌─────────────────────────────────────────────────────────────────┐
│                    Dimension Weights                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  维度              权重    说明                                  │
│  ─────────────────────────────────────────────────────────────  │
│                                                                  │
│  testHealth        30%    测试覆盖率和稳定性最关键              │
│                                                                  │
│  security          25%    安全漏洞必须重视                      │
│                                                                  │
│  codeQuality       20%    代码质量影响可维护性                  │
│                                                                  │
│  architecture      15%    架构健康影响长期发展                  │
│                                                                  │
│  performance       10%    性能问题可后期优化                    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 分数计算公式

```
Overall Score = Σ (Dimension Score × Weight)

Dimension Score = Σ (Metric Score × Metric Weight)

Metric Score = 100 - (|current - target| / target × 100)
             = MAX(0, MIN(100, calculated))

特殊处理:
- Critical 问题: Dimension Score 直接 = 0
- High 问题: Dimension Score 扣除 30 分
- Medium 问题: Dimension Score 扣除 10 分
```

### 3.3 各维度计算

```json
{
  "testHealth": {
    "weight": 0.30,
    "metrics": {
      "unitCoverage": { "weight": 0.4, "target": 80 },
      "integrationCoverage": { "weight": 0.2, "target": 60 },
      "e2ePassRate": { "weight": 0.4, "target": 100 }
    }
  },

  "security": {
    "weight": 0.25,
    "metrics": {
      "criticalVulnerabilities": { "weight": 0.5, "target": 0, "critical": true },
      "highVulnerabilities": { "weight": 0.3, "target": 0 },
      "mediumVulnerabilities": { "weight": 0.2, "target": 3 }
    }
  },

  "codeQuality": {
    "weight": 0.20,
    "metrics": {
      "maxComplexity": { "weight": 0.3, "target": 15 },
      "codeDuplication": { "weight": 0.2, "target": 3 },
      "codeSmells": { "weight": 0.3, "target": 5 },
      "unusedCode": { "weight": 0.2, "target": 5 }
    }
  },

  "architecture": {
    "weight": 0.15,
    "metrics": {
      "circularDependencies": { "weight": 0.4, "target": 0 },
      "couplingScore": { "weight": 0.4, "target": 30 },
      "architectureViolations": { "weight": 0.2, "target": 0 }
    }
  },

  "performance": {
    "weight": 0.10,
    "metrics": {
      "bundleSize": { "weight": 0.3, "target": 200 },
      "firstContentfulPaint": { "weight": 0.4, "target": 2 },
      "apiResponseP95": { "weight": 0.3, "target": 500 }
    }
  }
}
```

### 3.4 状态判定

```
Score Range    Status       Action
─────────────────────────────────────────
90-100         excellent    无需处理
80-89          good         正常维护
70-79          warning      关注趋势
60-69          poor         需要改进
0-59           critical     必须立即处理
```

### 3.5 趋势检测

```
算法:
────────

1. 计算最近 N 天的趋势斜率 (线性回归)
   slope = Σ(x - x̄)(y - ȳ) / Σ(x - x̄)²

2. 判定趋势:
   - slope < -2: declining_fast (快速下降)
   - slope < -0.5: declining (下降)
   - slope > 0.5: improving (改善)
   - 其他: stable (稳定)

3. 触发告警:
   - declining_fast: 立即告警
   - declining 连续 3 天: 告警
   - score < 60: 立即告警
```

### 3.6 趋势检测算法详细实现

#### 参数配置

```json
{
  "trendConfig": {
    "dataPoints": 7,
    "minDataPoints": 3,
    "outlierThreshold": 15,
    "slopeThresholds": {
      "decliningFast": -2,
      "declining": -0.5,
      "improving": 0.5
    },
    "alertRules": {
      "decliningFastDays": 1,
      "decliningDays": 3,
      "criticalScore": 60
    }
  }
}
```

#### 数据点不足处理

```python
def calculate_trend(history, config):
    """
    计算健康度趋势
    """
    # 数据点不足时的处理
    if len(history) < config.minDataPoints:
        return {
            "status": "insufficient_data",
            "message": f"需要至少 {config.minDataPoints} 天数据，当前 {len(history)} 天",
            "action": "continue_collecting"
        }

    # 使用最近 N 天的数据
    recent = history[-config.dataPoints:]

    # 异常值处理
    cleaned = remove_outliers(recent, config.outlierThreshold)

    # 线性回归计算斜率
    x = list(range(len(cleaned)))
    y = [d.score for d in cleaned]

    slope = calculate_slope(x, y)

    return classify_trend(slope, config)
```

#### 异常值检测与处理

```python
def remove_outliers(data, threshold):
    """
    使用 IQR 方法检测并处理异常值
    """
    scores = [d.score for d in data]
    q1 = percentile(scores, 25)
    q3 = percentile(scores, 75)
    iqr = q3 - q1

    lower_bound = q1 - 1.5 * iqr
    upper_bound = q3 + 1.5 * iqr

    # 异常值用相邻值替换
    cleaned = []
    for i, d in enumerate(data):
        if d.score < lower_bound or d.score > upper_bound:
            # 记录异常值
            log_outlier(d, threshold)
            # 使用移动平均替换
            replacement = moving_average_neighbor(data, i)
            cleaned.append(DataPoint(d.date, replacement, is_interpolated=True))
        else:
            cleaned.append(d)

    return cleaned
```

#### 趋势分类

```python
def classify_trend(slope, config):
    """
    根据斜率分类趋势
    """
    if slope < config.slopeThresholds.decliningFast:
        return {
            "trend": "declining_fast",
            "slope": slope,
            "severity": "critical",
            "action": "immediate_alert",
            "message": "健康度快速下降，需要立即关注"
        }
    elif slope < config.slopeThresholds.declining:
        return {
            "trend": "declining",
            "slope": slope,
            "severity": "warning",
            "action": "watch",
            "message": "健康度呈下降趋势"
        }
    elif slope > config.slopeThresholds.improving:
        return {
            "trend": "improving",
            "slope": slope,
            "severity": "info",
            "action": "none",
            "message": "健康度正在改善"
        }
    else:
        return {
            "trend": "stable",
            "slope": slope,
            "severity": "info",
            "action": "none",
            "message": "健康度保持稳定"
        }
```

#### 波动 vs 趋势区分

```python
def distinguish_noise_from_trend(history, config):
    """
    区分正常波动和真实趋势
    """
    scores = [d.score for d in history]

    # 计算变异系数 (CV)
    mean_score = mean(scores)
    std_dev = stdev(scores)
    cv = std_dev / mean_score * 100

    # 变异系数 < 5% 视为稳定
    if cv < 5:
        return {
            "type": "stable_variation",
            "cv": cv,
            "message": "波动在正常范围内"
        }

    # 检查是否有持续方向性变化
    direction_changes = count_direction_changes(scores)

    # 方向变化频繁 = 噪声
    if direction_changes > len(scores) * 0.5:
        return {
            "type": "noise",
            "cv": cv,
            "direction_changes": direction_changes,
            "message": "高频波动，可能是测量噪声"
        }

    # 持续同向变化 = 趋势
    return {
        "type": "real_trend",
        "cv": cv,
        "direction_changes": direction_changes,
        "message": "存在持续趋势"
    }
```

---

## 四、知识库融合

### 4.1 v2 架构下的知识库定位

```
v1 架构:
────────
独立 Knowledge Agent，异步处理
多 Agent 协作，知识在 Agent 间传递

v2 架构调整:
────────────
知识库作为辅助信息源
Builder Agent 在开发时查询相关知识
Healer Agent 在修复时参考历史解决方案
不独立运行，嵌入到各 Agent 流程中
```

### 4.2 知识库结构 (精简)

```
knowledge/
├── index.json              # 知识索引
├── technical/              # 技术知识
│   ├── TEC-001.md
│   └── ...
└── patterns/               # 代码模式
    ├── PAT-001.md
    └── ...
```

### 4.3 知识索引

```json
{
  "entries": [
    {
      "id": "TEC-001",
      "title": "WebSocket 连接稳定性",
      "tags": ["websocket", "realtime", "connection"],
      "summary": "WebSocket 需要心跳和指数退避重连",
      "file": "knowledge/technical/TEC-001.md",
      "relatedDomains": ["DOMAIN-002"],
      "usageCount": 3,
      "helpfulnessScore": 4.5
    }
  ],

  "searchIndex": {
    "byTag": {
      "websocket": ["TEC-001"],
      "auth": ["TEC-002", "TEC-005"],
      "database": ["TEC-003"]
    }
  }
}
```

### 4.4 知识提取触发

```
自动提取时机:
────────────

1. Healer 修复成功后
   - 问题类型: Critical/High
   - 记录: 问题、失败尝试、最终方案

2. 同类问题出现 >= 2 次
   - 自动识别模式
   - 生成知识条目

不自动提取:
──────────

- Medium/Low 问题 (记录但不入库)
- 一次性问题 (不太可能复现)
```

### 4.5 Agent 知识消费

```
Builder Agent:
──────────────
Phase 1 启动时:
1. 读取 knowledge/index.json
2. 根据当前域标签搜索相关知识
3. 加载相关知识内容
4. 在开发时参考

Healer Agent:
─────────────
Phase 1 分析时:
1. 读取 knowledge/index.json
2. 根据问题类型搜索相关知识
3. 参考历史解决方案
```

### 4.6 知识条目格式

```markdown
# TEC-001: WebSocket 连接稳定性

## 问题
WebSocket 连接在空闲 30 秒后断开

## 原因
缺少心跳机制，服务器超时关闭连接

## 解决方案
1. 实现双向心跳 (ping/pong)
2. 指数退避重连
3. 连接状态管理

## 代码示例
\`\`\`typescript
// 心跳实现
setInterval(() => ws.send(JSON.stringify({ type: 'ping' })), 30000);
\`\`\`

## 标签
#websocket #realtime #connection

## 相关域
DOMAIN-002
```

---

## 五、工具门禁集成

### 5.1 Git Hooks 配置

```bash
#!/bin/bash
# .git/hooks/pre-commit

# 运行 lint
npm run lint
if [ $? -ne 0 ]; then
  echo "Lint failed. Please fix before commit."
  exit 1
fi

# 运行类型检查
npm run typecheck
if [ $? -ne 0 ]; then
  echo "Type check failed. Please fix before commit."
  exit 1
fi

# 运行单元测试
npm test
if [ $? -ne 0 ]; then
  echo "Tests failed. Please fix before commit."
  exit 1
fi

# 检查覆盖率
COVERAGE=$(npm run coverage -- --reporter=json-summary 2>/dev/null | grep -o '"total":[0-9]*' | head -1 | grep -o '[0-9]*')
if [ "$COVERAGE" -lt 80 ]; then
  echo "Coverage $COVERAGE% is below 80% threshold."
  exit 1
fi

echo "All gates passed!"
exit 0
```

### 5.2 CI 配置 (GitHub Actions 示例)

```yaml
# .github/workflows/verify.yml
name: Verify

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  verify:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Setup
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Type Check
        run: npm run typecheck

      - name: Unit Tests
        run: npm test -- --coverage

      - name: Coverage Gate
        run: |
          COVERAGE=$(cat coverage/coverage-summary.json | jq '.total.lines.pct')
          if [ "$COVERAGE" -lt 80 ]; then
            echo "Coverage $COVERAGE% below 80%"
            exit 1
          fi

      - name: Security Audit
        run: npm audit --audit-level=high

      - name: E2E Tests
        run: npm run test:e2e
```

### 5.3 门禁报告格式

```json
{
  "gateCheckId": "GATE-2024-01-16-001",
  "timestamp": "2024-01-16T12:00:00Z",
  "trigger": "pre-commit",

  "results": [
    {
      "gate": "lint",
      "status": "passed",
      "duration": 2.5
    },
    {
      "gate": "typecheck",
      "status": "passed",
      "duration": 1.2
    },
    {
      "gate": "unit-test",
      "status": "passed",
      "duration": 15.3,
      "details": {
        "total": 45,
        "passed": 45,
        "failed": 0
      }
    },
    {
      "gate": "coverage",
      "status": "failed",
      "duration": 15.5,
      "details": {
        "actual": 75,
        "target": 80,
        "gap": 5
      },
      "message": "Coverage 75% below threshold 80%"
    }
  ],

  "overall": "failed",
  "blockingGates": ["coverage"]
}
```

### 5.4 与 Agent 集成

```
Builder Agent:
──────────────
Phase 4/5/6 结束时:
  运行本地门禁 (lint, typecheck, test, coverage)
  不通过则不能进入下一阶段

Verifier Agent:
───────────────
Phase 3 时:
  运行完整门禁检查
  生成门禁报告
  写入 health.json

Healer Agent:
─────────────
修复后:
  运行相关门禁验证
  确保没有引入新问题
```

---

## 六、Git 工作流设计

### 6.1 分支策略

```
┌─────────────────────────────────────────────────────────────────┐
│                    Git Branch Strategy                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  main ──────────────────────────────────────────────────────▶   │
│    │                                                             │
│    ├─▶ feature/DOMAIN-001-auth ─────(完成)─────┐               │
│    │                                            │               │
│    ├─▶ feature/DOMAIN-002-chat ────────────────┼──▶ merge      │
│    │                                            │               │
│    ├─▶ feature/DOMAIN-003-payment ─────────────┘               │
│    │                                                             │
│    └─▶ backup/auto-recovery (自动备份分支)                      │
│                                                                  │
│  分支命名规则:                                                   │
│  ─────────────                                                  │
│  feature/DOMAIN-{id}-{name}  - 域开发分支                       │
│  fix/ISSUE-{id}-{name}       - 问题修复分支                     │
│  backup/{reason}-{date}      - 自动备份分支                     │
│  release/v{version}          - 发布分支                         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 6.2 分支创建时机

```
创建新分支的条件:
────────────────

1. 域开发开始 (Builder Agent)
   条件: currentTask.status == "in_progress"
   分支名: feature/DOMAIN-{id}-{domain_name}
   操作: git checkout -b feature/DOMAIN-001-auth

2. 问题修复开始 (Healer Agent)
   条件: issue.severity == "critical" 或修复尝试 >= 2
   分支名: fix/ISSUE-{id}-{issue_type}
   操作: git checkout -b fix/ISSUE-001-security

3. 自动备份 (系统)
   条件: 回滚前
   分支名: backup/before-rollback-{date}
   操作: git branch backup/before-rollback-20240116

不创建新分支的情况:
────────────────

- Medium/Low 问题修复 (直接在当前分支修改)
- 简单的代码调整
- 测试补充
```

### 6.3 提交策略

```
提交时机:
────────

1. Builder Agent:
   - Phase 3 (RED) 完成后: 提交测试文件
   - Phase 4 (GREEN) 完成后: 提交实现代码
   - Phase 5 (REFACTOR) 完成后: 提交重构代码

2. Verifier Agent:
   - 验证完成后: 不提交 (只更新状态文件)

3. Healer Agent:
   - 每次修复尝试后: 提交修复代码

提交消息格式:
────────────

feat(DOMAIN-001): implement user authentication

- Add login/logout/register endpoints
- Implement JWT token management
- Add unit tests with 85% coverage

Domain: DOMAIN-001
Files: src/auth/login.ts, src/auth/register.ts, src/auth/token.ts
Coverage: 85%
RetryCount: 0

提交类型:
────────

feat(DOMAIN-xxx): 新功能
fix(ISSUE-xxx): 修复问题
refactor(DOMAIN-xxx): 重构
test(DOMAIN-xxx): 测试补充
docs: 文档更新
chore: 配置/工具变更
```

### 6.4 合并策略

```
合并到 main 的条件:
────────────────

1. 域开发完成
   - domain.status == "done"
   - domain.passes == true
   - 所有测试通过
   - 健康度 >= 60

2. 问题修复完成
   - issue.status == "resolved"
   - 验证通过
   - 无新问题引入

合并流程:
────────

Step 1: 确保分支最新
  git checkout main
  git pull origin main

Step 2: 合并特性分支
  git merge feature/DOMAIN-001-auth --no-ff

Step 3: 解决冲突 (如有)
  IF 存在冲突:
    → 尝试自动解决
    → 自动解决失败:
        → 创建冲突记录
        → 设置 humanActionNeeded
        → 暂停等待人工解决

Step 4: 推送远程
  git push origin main

Step 5: 清理特性分支
  git branch -d feature/DOMAIN-001-auth
```

### 6.5 冲突处理

```
冲突检测:
────────

在以下操作前检查冲突:
- git merge
- git rebase
- git pull

冲突类型和处理:
──────────────

类型1: 状态文件冲突 (queue.json, domains.json, health.json)
  策略: 自动合并
  方法:
    1. 读取两个版本的文件
    2. 合并数据和状态
    3. 优先采用更新的值

类型2: 源代码冲突
  策略: 尝试自动解决
  方法:
    1. 分析冲突区域
    2. IF 冲突在不同函数/文件:
        → 自动合并
    3. IF 冲突在同一区域:
        → 标记为需要人工解决

类型3: 测试文件冲突
  策略: 保留所有测试
  方法: 合并测试用例，不删除

冲突处理流程:
────────────

git merge feature/DOMAIN-002-chat
IF 存在冲突:
  1. git status 查看冲突文件
  2. 分类处理:
     - 状态文件: 自动合并脚本
     - 源代码: 分析冲突
  3. IF 可自动解决:
     → 执行合并
     → git add .
     → git commit
  4. IF 无法自动解决:
     → git merge --abort (取消合并)
     → 创建冲突报告
     → 设置 humanActionNeeded = {
         type: "conflict",
         files: [...],
         suggestions: [...]
       }
```

### 6.6 回滚操作

```
回滚命令:
────────

场景1: 回滚到上一个提交
  git reset --hard HEAD~1

场景2: 回滚到指定提交
  git reset --hard <commit-hash>

场景3: 回滚单个文件
  git checkout HEAD~1 -- <file-path>

场景4: 创建回滚提交 (保留历史)
  git revert <commit-hash>

Agent 回滚流程:
──────────────

1. 保存当前状态
   BACKUP_BRANCH="backup/before-rollback-$(date +%Y%m%d-%H%M%S)"
   git branch $BACKUP_BRANCH

2. 查找稳定版本
   STABLE_COMMIT=$(find_last_stable_commit)

3. 执行回滚
   git reset --hard $STABLE_COMMIT

4. 更新状态文件
   更新 domain.status = "blocked"
   记录回滚信息

5. 通知人类
   设置 humanActionNeeded
```

### 6.7 Git 操作权限矩阵

```
┌─────────────────────────────────────────────────────────────────┐
│                    Git Operation Permissions                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  操作              Orchestrator  Builder  Verifier  Healer     │
│  ─────────────────────────────────────────────────────────────  │
│                                                                  │
│  git add            ✗            ✓        ✗         ✓          │
│  git commit         ✗            ✓        ✗         ✓          │
│  git push           ✗            ✓        ✗         ✗          │
│  git checkout       ✓            ✓        ✗         ✓          │
│  git branch         ✓            ✓        ✗         ✓          │
│  git merge          ✓            ✗        ✗         ✗          │
│  git reset          ✗            ✗        ✗         ✓          │
│  git revert         ✗            ✗        ✗         ✓          │
│                                                                  │
│  说明:                                                           │
│  ✓ = 允许执行                                                   │
│  ✗ = 禁止执行                                                   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 6.8 Git 钩子集成

```bash
#!/bin/bash
# .git/hooks/pre-push
# 推送前检查

# 1. 检查是否有未提交的更改
if ! git diff-index --quiet HEAD --; then
  echo "Warning: You have uncommitted changes."
  read -p "Continue push? (y/n) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi

# 2. 检查当前分支
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
if [[ "$CURRENT_BRANCH" == "main" ]]; then
  echo "Pushing to main branch..."
  # 可以添加额外的检查
fi

# 3. 检查状态文件完整性
if [[ -f ".agent/queue.json" ]]; then
  if ! jq empty .agent/queue.json 2>/dev/null; then
    echo "Error: queue.json is not valid JSON"
    exit 1
  fi
fi

exit 0
```

```bash
#!/bin/bash
# .git/hooks/post-merge
# 合并后操作

# 1. 更新依赖
if [[ -f "package.json" ]] && [[ -f "package-lock.json" ]]; then
  echo "Installing dependencies..."
  npm ci
fi

# 2. 检查状态文件
if [[ -d ".agent" ]]; then
  echo "Checking agent state files..."

  # 如果合并带来了新的状态，重新加载
  if git diff --name-only ORIG_HEAD HEAD | grep -q ".agent/"; then
    echo "Agent state files changed, may need attention"
  fi
fi

echo "Merge completed successfully"
```

---

## 六、会话管理

### 6.1 Session 生命周期

```
┌─────────────────────────────────────────────────────────────────┐
│                    Session Lifecycle                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. Start                                                       │
│     ├── 读取项目配置                                            │
│     ├── 读取当前状态文件                                        │
│     ├── 确定当前任务                                            │
│     └── 加载相关上下文                                          │
│                                                                  │
│  2. Execute                                                     │
│     ├── 按 Workflow 执行各阶段                                  │
│     ├── 记录进度到 session.log                                  │
│     ├── 遇到问题触发 Decision Rules                             │
│     └── 必要时设置 humanActionNeeded                            │
│                                                                  │
│  3. Checkpoint                                                  │
│     ├── 每个阶段结束时保存状态                                  │
│     ├── 写入中间产物                                            │
│     └── 更新 queue.json                                         │
│                                                                  │
│  4. End                                                         │
│     ├── 更新所有状态文件                                        │
│     ├── 生成 Session 报告                                       │
│     ├── 确定下一个 Agent                                        │
│     └── 写入交接信息                                            │
│                                                                  │
│  5. Interrupt (可选)                                            │
│     ├── 保存当前进度                                            │
│     ├── 记录中断点                                              │
│     └── 标记需要恢复                                            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 6.2 Session 日志

```json
{
  "sessionId": "SESSION-2024-01-16-001",
  "agent": "Builder",
  "task": "TASK-001",
  "domain": "DOMAIN-001",

  "startedAt": "2024-01-16T10:00:00Z",
  "endedAt": "2024-01-16T11:30:00Z",
  "duration": 5400,

  "phases": [
    {
      "name": "design",
      "startedAt": "2024-01-16T10:00:00Z",
      "endedAt": "2024-01-16T10:15:00Z",
      "status": "success",
      "outputs": ["docs/design/auth.md"]
    },
    {
      "name": "red",
      "startedAt": "2024-01-16T10:15:00Z",
      "endedAt": "2024-01-16T10:30:00Z",
      "status": "success",
      "outputs": ["tests/unit/auth.test.ts"],
      "metrics": { "testsWritten": 8 }
    },
    {
      "name": "green",
      "startedAt": "2024-01-16T10:30:00Z",
      "endedAt": "2024-01-16T11:00:00Z",
      "status": "success",
      "outputs": ["src/auth/login.ts", "src/auth/register.ts"],
      "metrics": { "retryCount": 0 }
    },
    {
      "name": "refactor",
      "startedAt": "2024-01-16T11:00:00Z",
      "endedAt": "2024-01-16T11:15:00Z",
      "status": "success"
    },
    {
      "name": "verify",
      "startedAt": "2024-01-16T11:15:00Z",
      "endedAt": "2024-01-16T11:30:00Z",
      "status": "success",
      "metrics": { "coverage": 82 }
    }
  ],

  "outcome": "success",
  "nextAgent": "Verifier",

  "issues": []
}
```

### 6.3 中断恢复

```json
{
  "interruptedSession": {
    "sessionId": "SESSION-2024-01-16-002",
    "agent": "Builder",
    "task": "TASK-002",

    "interruptedAt": "2024-01-16T14:30:00Z",
    "interruptReason": "human_pause",

    "currentPhase": "green",
    "phaseProgress": 60,

    "checkpoint": {
      "filesCreated": ["src/chat/websocket.ts"],
      "filesModified": [],
      "testsStatus": "3 passed, 2 failing",
      "pendingActions": [
        "Fix failing test: should reconnect on disconnect",
        "Run full test suite"
      ]
    },

    "resumeContext": {
      "lastAction": "Implementing reconnection logic",
      "nextAction": "Fix the reconnection test case",
      "relevantKnowledge": ["TEC-001"]
    }
  }
}
```

### 6.4 进度持久化

```
状态文件更新时机:
────────────────

实时更新:
- queue.json: 每个阶段结束时
- session.log: 每个操作后

阶段更新:
- domains.json: 阶段完成时
- health.json: 验证完成时

会话更新:
- session.json: 会话结束时
```

---

## 七、人类交互界面

### 7.1 humanActionNeeded 格式

```json
{
  "humanActionNeeded": {
    "required": true,
    "type": "choice | input | resource | decision",

    "title": "需要选择技术方案",
    "description": "WebSocket 连接有多种实现方式，请选择:",

    "options": [
      {
        "id": "A",
        "label": "原生 WebSocket",
        "description": "简单直接，但需要自己处理重连",
        "pros": ["轻量", "无依赖"],
        "cons": ["需要手动处理边界情况"]
      },
      {
        "id": "B",
        "label": "Socket.io",
        "description": "功能完善，自动重连",
        "pros": ["功能完整", "自动重连", "房间管理"],
        "cons": ["包体积较大", "依赖服务端配合"]
      }
    ],

    "defaultOption": "B",
    "timeout": null,

    "createdAt": "2024-01-16T14:00:00Z",
    "relatedDomain": "DOMAIN-002",
    "relatedIssue": null
  }
}
```

### 7.2 各类型定义

```
类型定义:
────────

choice: 多选一
  - 提供 options 列表
  - 用户选择一个

input: 文本输入
  - 提供提示文字
  - 用户输入文本
  - 例: API Key、配置值

resource: 资源提供
  - 需要外部资源
  - 例: 凭证、文件、URL

decision: 决策确认
  - 重要决策需要确认
  - 提供 context 和 implications
  - 用户确认或拒绝
```

### 7.3 响应处理

```json
{
  "humanResponse": {
    "actionId": "HUMAN-001",
    "respondedAt": "2024-01-16T14:30:00Z",

    "type": "choice",
    "selectedOption": "B",
    "additionalInput": null,

    "notes": "选择 Socket.io，因为功能更完善"
  }
}
```

### 7.4 处理流程

```
1. Agent 设置 humanActionNeeded
2. 系统暂停，等待人类
3. 人类读取请求，提供响应
4. 清除 humanActionNeeded
5. 写入 humanResponse
6. Agent 继续执行
```

### 7.5 通知机制

```
通知渠道 (可配置):
──────────────────

1. 文件通知
   - 写入 notification.json
   - 适合集成到其他系统

2. 控制台输出
   - 明确格式化输出
   - 适合终端交互

3. Webhook
   - 发送到指定 URL
   - 适合集成 IM/邮件

通知内容:
────────

{
  "notification": {
    "level": "action_required",
    "title": "需要人类决策",
    "message": "WebSocket 实现方案需要选择",
    "actionNeeded": { ... }
  }
}
```

### 7.6 操作记录

```json
{
  "humanActions": [
    {
      "id": "HUMAN-001",
      "timestamp": "2024-01-16T14:30:00Z",
      "type": "choice",
      "context": "WebSocket implementation",
      "decision": "Socket.io",
      "notes": "选择功能更完善的方案"
    },
    {
      "id": "HUMAN-002",
      "timestamp": "2024-01-17T09:00:00Z",
      "type": "resource",
      "context": "Payment API Key",
      "provided": "sk_test_xxx",
      "notes": "提供 Stripe 测试密钥"
    }
  ]
}
```

---

## 八、错误处理与恢复

### 8.1 错误分类

```
┌─────────────────────────────────────────────────────────────────┐
│                    Error Classification                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Level 1: 可自动恢复                                            │
│  ────────────────────                                           │
│  • 测试失败 → 自动修复                                          │
│  • Lint 错误 → 自动修复                                         │
│  • 依赖问题 → 自动安装/升级                                     │
│  • 复杂度超标 → 自动重构                                        │
│                                                                  │
│  Level 2: 需要重试                                              │
│  ────────────────────                                           │
│  • 网络超时 → 指数退避重试                                      │
│  • 资源临时不可用 → 等待后重试                                  │
│  • 外部服务错误 → 重试                                          │
│                                                                  │
│  Level 3: 需要人类介入                                          │
│  ────────────────────                                           │
│  • 修复失败 >= 3 次                                             │
│  • 需求不明确                                                   │
│  • 需要外部资源                                                 │
│  • 架构决策                                                     │
│                                                                  │
│  Level 4: 需要回滚                                              │
│  ────────────────────                                           │
│  • 严重架构问题                                                 │
│  • 数据损坏                                                     │
│  • 无法修复的错误                                               │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 8.2 错误场景完整映射

#### Agent 执行错误

| 错误场景 | 错误等级 | 检测方法 | 自动处理 | 人工介入条件 |
|----------|----------|----------|----------|--------------|
| **测试执行超时** | Level 2 | 执行时间 > 阈值 | 终止并重试，最多2次 | 重试2次失败 |
| **测试运行器崩溃** | Level 2 | 进程退出码非0 | 重启运行器，重试1次 | 重试失败 |
| **内存不足** | Level 3 | OOM 错误 | 无法自动处理 | 立即通知 |
| **CPU 占用过高** | Level 2 | 监控 > 90% | 等待资源释放 | 持续超过5分钟 |

#### 文件操作错误

| 错误场景 | 错误等级 | 检测方法 | 自动处理 | 人工介入条件 |
|----------|----------|----------|----------|--------------|
| **文件不存在** | Level 1 | 读操作返回 ENOENT | 从 git 恢复 | 文件不在 git 中 |
| **文件权限不足** | Level 3 | EACCES 错误 | 无法自动处理 | 立即通知 |
| **磁盘空间不足** | Level 3 | ENOSPC 错误 | 清理临时文件 | 清理后仍不足 |
| **文件锁定** | Level 2 | ELOCKED 错误 | 等待并重试，最多3次 | 重试失败 |
| **JSON 解析失败** | Level 1 | 解析抛出异常 | 从备份恢复 | 无备份可用 |
| **编码错误** | Level 2 | 读取乱码 | 尝试不同编码 | UTF-8/GBK 均失败 |

#### Git 操作错误

| 错误场景 | 错误等级 | 检测方法 | 自动处理 | 人工介入条件 |
|----------|----------|----------|----------|--------------|
| **合并冲突** | Level 2 | git status 显示 both modified | 尝试自动合并 | 无法自动解决 |
| **推送被拒绝** | Level 2 | git push 返回 rejected | pull 并重试 | 冲突无法自动解决 |
| **工作区脏** | Level 1 | git status 显示未提交 | stash 后操作 | stash 失败 |
| **分支不存在** | Level 1 | git checkout 失败 | 创建新分支 | - |
| ** detached HEAD** | Level 2 | HEAD 不指向分支 | 创建新分支保存 | - |
| **rebase 失败** | Level 3 | rebase 返回冲突 | abort 并通知 | 立即通知 |
| **大文件提交** | Level 2 | 文件 > 100MB | 拒绝提交并提示 | - |

#### 依赖管理错误

| 错误场景 | 错误等级 | 检测方法 | 自动处理 | 人工介入条件 |
|----------|----------|----------|----------|--------------|
| **依赖安装失败** | Level 2 | install 命令非0退出 | 清除缓存重试 | 重试3次失败 |
| **依赖版本冲突** | Level 2 | peer dependency 警告 | 尝试兼容版本 | 无兼容版本 |
| **私有依赖缺失** | Level 3 | 404 Not Found | 无法自动处理 | 提供访问凭证 |
| **依赖安全漏洞** | Level 1 | npm audit 检测 | 自动升级 | 升级导致破坏性变更 |
| **锁文件冲突** | Level 2 | lock 文件变化 | 重新生成 | - |

#### 网络通信错误

| 错误场景 | 错误等级 | 检测方法 | 自动处理 | 人工介入条件 |
|----------|----------|----------|----------|--------------|
| **请求超时** | Level 2 | ETIMEDOUT | 指数退避重试 | 重试5次失败 |
| **DNS 解析失败** | Level 2 | ENOTFOUND | 使用备用 DNS | - |
| **SSL 证书错误** | Level 3 | CERT_ERROR | 无法自动处理 | 立即通知 |
| **连接被重置** | Level 2 | ECONNRESET | 重试 | 重试3次失败 |
| **429 限流** | Level 2 | HTTP 429 | 等待 Retry-After | 等待超过1小时 |

#### 外部服务错误

| 错误场景 | 错误等级 | 检测方法 | 自动处理 | 人工介入条件 |
|----------|----------|----------|----------|--------------|
| **API Key 无效** | Level 3 | 401 Unauthorized | 无法自动处理 | 提供有效 Key |
| **API 配额耗尽** | Level 3 | 403 Forbidden | 无法自动处理 | 充值或更换 Key |
| **服务不可用** | Level 2 | 503 Service Unavailable | 等待并重试 | 持续超过30分钟 |
| **API 响应格式变化** | Level 3 | 解析失败 | 无法自动处理 | 更新适配代码 |

#### 测试相关错误

| 错误场景 | 错误等级 | 检测方法 | 自动处理 | 人工介入条件 |
|----------|----------|----------|----------|--------------|
| **测试全部失败** | Level 3 | 通过率 0% | 无法自动处理 | 可能环境问题 |
| **测试随机失败** | Level 2 | 多次运行结果不一致 | 隔离并标记 flaky | 标记后仍影响开发 |
| **E2E 超时** | Level 2 | 超过设定时间 | 增加超时重试 | 重试失败 |
| **覆盖率无法采集** | Level 2 | 覆盖率工具报错 | 重启覆盖率进程 | 重启失败 |

#### Agent 特定错误

| 错误场景 | 错误等级 | 检测方法 | 自动处理 | 人工介入条件 |
|----------|----------|----------|----------|--------------|
| **Orchestrator 决策死循环** | Level 3 | 相同决策重复出现 | 记录并强制暂停 | 立即通知 |
| **Builder 实现循环** | Level 3 | retry_count > 5 | 强制暂停 | 分析原因 |
| **Verifier 扫描失败** | Level 2 | 扫描进程崩溃 | 重启扫描 | 重启3次失败 |
| **Healer 修复引入新问题** | Level 3 | 修复后健康度下降 | 自动回滚 | 回滚失败 |
| **会话上下文丢失** | Level 3 | 状态文件损坏 | 从备份恢复 | 无备份 |

### 8.3 多域阻塞处理

```
场景: 多个域同时需要人类介入

优先级排序规则:
────────────────

1. 按 severity 排序
   Critical > High > Medium > Low

2. 同 severity 按影响范围
   阻塞其他域 > 独立域

3. 同影响范围按时间
   等待时间长 > 等待时间短

处理策略:
────────

single_blocker:
  直接处理，无需排序

multiple_blockers (<=3):
  按优先级排序，逐个展示给人类
  humanActionNeeded 显示所有选项

multiple_blockers (>3):
  合并为一个汇总报告
  按类型分组展示
  提供"批量处理"选项

示例:
────

{
  "humanActionNeeded": {
    "required": true,
    "type": "multiple",
    "title": "3个域需要您的关注",
    "items": [
      {
        "domain": "DOMAIN-003",
        "priority": 1,
        "severity": "critical",
        "title": "支付集成缺少 API Key",
        "blockingCount": 2
      },
      {
        "domain": "DOMAIN-002",
        "priority": 2,
        "severity": "high",
        "title": "WebSocket 修复失败",
        "blockingCount": 0
      },
      {
        "domain": "DOMAIN-005",
        "priority": 3,
        "severity": "medium",
        "title": "搜索功能技术选型",
        "blockingCount": 1
      }
    ]
  }
}
```

### 8.4 重试策略

```json
{
  "retryPolicies": {
    "network": {
      "maxAttempts": 3,
      "baseDelay": 1000,
      "maxDelay": 30000,
      "strategy": "exponential",
      "jitter": true,
      "description": "网络请求重试，指数退避+随机抖动"
    },

    "test": {
      "maxAttempts": 1,
      "strategy": "none",
      "description": "测试失败不自动重试，需要修复代码"
    },

    "fix": {
      "maxAttempts": 3,
      "strategy": "different_approach",
      "description": "每次重试使用不同修复方案"
    },

    "external": {
      "maxAttempts": 5,
      "baseDelay": 5000,
      "strategy": "linear",
      "description": "外部服务调用，线性增长延迟"
    },

    "file_operation": {
      "maxAttempts": 3,
      "baseDelay": 500,
      "strategy": "fixed",
      "description": "文件操作重试，固定延迟"
    },

    "git_operation": {
      "maxAttempts": 2,
      "baseDelay": 1000,
      "strategy": "exponential",
      "description": "Git 操作重试"
    }
  }
}
```

#### 重试策略实现

```python
def calculate_delay(attempt, policy):
    """
    计算重试延迟时间
    """
    if policy.strategy == "none":
        return None  # 不重试

    if policy.strategy == "fixed":
        delay = policy.baseDelay

    elif policy.strategy == "linear":
        delay = policy.baseDelay * attempt

    elif policy.strategy == "exponential":
        delay = policy.baseDelay * (2 ** (attempt - 1))

    # 添加随机抖动 (防止惊群效应)
    if policy.jitter:
        delay = delay * (0.5 + random() * 0.5)

    # 不超过最大延迟
    return min(delay, policy.maxDelay)


def execute_with_retry(operation, policy):
    """
    带重试的执行包装器
    """
    for attempt in range(1, policy.maxAttempts + 1):
        try:
            result = operation()
            return RetryResult(success=True, result=result)

        except RetryableError as e:
            delay = calculate_delay(attempt, policy)

            if delay is None or attempt == policy.maxAttempts:
                return RetryResult(
                    success=False,
                    error=e,
                    attempts=attempt
                )

            log_retry_attempt(attempt, delay, e)
            sleep(delay / 1000)

        except NonRetryableError as e:
            return RetryResult(
                success=False,
                error=e,
                attempts=attempt,
                reason="non_retryable_error"
            )
```

### 8.5 回滚机制

```
回滚触发条件:
────────────

1. Healer 修复导致更多测试失败
2. 代码变更导致健康度大幅下降 (>20分)
3. 无法恢复的 Critical 错误
4. 人工触发回滚

回滚流程:
─────────

1. 识别最后一个稳定版本
   git log --oneline -10
   找到最后一个 health.score >= 80 的提交

2. 保存当前状态
   创建分支保存当前工作
   git branch backup/broken-session

3. 执行回滚
   git reset --hard <stable-commit>

4. 更新状态文件
   - 记录回滚原因
   - 更新 domain.status = "blocked"
   - 设置 humanActionNeeded

5. 生成报告
   记录回滚详情供分析
```

#### 回滚详细步骤

```bash
#!/bin/bash
# rollback.sh

# 1. 查找最近的稳定提交
STABLE_COMMIT=$(git log --oneline --all | while read hash msg; do
  # 检查该提交时的健康度
  if git show $hash:.agent/health.json 2>/dev/null | \
     jq -e '.overallScore >= 80' > /dev/null 2>&1; then
    echo $hash
    break
  fi
done)

if [ -z "$STABLE_COMMIT" ]; then
  echo "无法找到稳定版本"
  exit 1
fi

# 2. 保存当前工作
BACKUP_BRANCH="backup/rollback-$(date +%Y%m%d-%H%M%S)"
git branch $BACKUP_BRANCH
echo "当前工作已保存到: $BACKUP_BRANCH"

# 3. 执行回滚
git reset --hard $STABLE_COMMIT

# 4. 记录回滚信息
cat > .agent/rollback-record.json << EOF
{
  "timestamp": "$(date -Iseconds)",
  "rolledBackFrom": "$(git rev-parse $BACKUP_BRANCH)",
  "rolledBackTo": "$STABLE_COMMIT",
  "reason": "automated_rollback"
}
EOF

echo "回滚完成，稳定版本: $STABLE_COMMIT"
```

#### 回滚后恢复

```python
def after_rollback(domain_id):
    """
    回滚后的状态恢复
    """
    # 1. 更新域状态
    update_domain(domain_id, {
        "status": "blocked",
        "lastRollback": datetime.now(),
        "blockers": ["需要分析回滚原因"]
    })

    # 2. 创建知识库条目
    create_knowledge_entry({
        "type": "technical",
        "severity": "critical",
        "title": f"Domain {domain_id} 回滚",
        "problem": "代码变更导致严重问题",
        "solution": "回滚到上一个稳定版本"
    })

    # 3. 设置人类介入
    set_human_action_needed({
        "type": "decision",
        "title": "回滚后需要决策",
        "options": [
            {"id": "A", "label": "重新开发此域"},
            {"id": "B", "label": "调整域设计方案"},
            {"id": "C", "label": "拆分此域为更小粒度"}
        ]
    })
```

### 8.6 错误记录

```json
{
  "errors": [
    {
      "id": "ERROR-001",
      "timestamp": "2024-01-16T15:00:00Z",
      "agent": "Healer",
      "domain": "DOMAIN-002",

      "type": "fix_failed",
      "level": 3,

      "message": "修复 WebSocket 连接问题失败",
      "details": {
        "issueId": "ISSUE-003",
        "attempts": 3,
        "approaches": [
          "添加心跳机制",
          "修改重连策略",
          "更换 WebSocket 库"
        ],
        "lastError": "Tests still failing after 3 attempts"
      },

      "recoveryAction": "human_intervention",
      "humanActionNeeded": {
        "type": "decision",
        "title": "WebSocket 问题无法自动修复",
        "description": "已尝试 3 种方案均失败，需要人工介入",
        "options": [
          { "id": "A", "label": "查看错误详情，手动修复" },
          { "id": "B", "label": "回滚到上一个稳定版本" },
          { "id": "C", "label": "跳过此域，稍后处理" }
        ]
      }
    }
  ]
}
```

### 8.7 灾难恢复

```
灾难场景:
────────

1. 状态文件损坏
   - 恢复: 从 git 历史恢复
   - 文件: queue.json, domains.json, health.json

2. 进度丢失
   - 恢复: 从 session.log 重建
   - 识别最后一个完成的阶段

3. 依赖环境问题
   - 恢复: 重新安装依赖
   - 运行: {commands.install}

恢复流程:
─────────

1. 检测异常
   - 文件不存在
   - JSON 解析失败
   - 必要字段缺失

2. 自动恢复
   - 从 git 恢复最近版本
   - 从 session.log 重建状态

3. 通知人类
   - 记录恢复操作
   - 如无法恢复，请求人类

恢复配置:
─────────

{
  "recovery": {
    "autoRecover": true,
    "backupBranch": "backup/auto-recovery",
    "maxRecoveryAttempts": 2,
    "notifyOnRecovery": true
  }
}
```

---

## 九、完整文件结构

```
project/
├── .agent/                          # Agent 工作目录
│   ├── queue.json                   # 任务队列
│   ├── domains.json                 # 域状态
│   ├── health.json                  # 健康度
│   ├── e2e_queue.json               # E2E 任务队列
│   ├── e2e_results.json             # E2E 结果
│   ├── sessions/                    # 会话日志
│   │   └── SESSION-xxx.json
│   ├── errors/                      # 错误记录
│   │   └── ERROR-xxx.json
│   └── notifications/               # 通知记录
│       └── NOTIFY-xxx.json
│
├── knowledge/                       # 知识库
│   ├── index.json
│   ├── technical/
│   └── patterns/
│
├── project.config.json              # 项目配置
│
├── src/                             # 源代码
├── tests/                           # 测试
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/                            # 文档
│
└── .git/                            # Git
    └── hooks/
        └── pre-commit               # 门禁钩子
```

---

## 十、总结

```
┌─────────────────────────────────────────────────────────────────┐
│                    Design Summary                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  核心数据文件:                                                   │
│  ├── queue.json - 任务调度中心                                  │
│  ├── domains.json - 域状态管理                                  │
│  ├── health.json - 健康度监控                                   │
│  └── project.config.json - 项目配置                             │
│                                                                  │
│  异步执行:                                                       │
│  ├── E2E 测试远程执行                                           │
│  ├── 结果写入队列                                               │
│  └── Verifier 统一处理                                          │
│                                                                  │
│  健康度系统:                                                     │
│  ├── 5 个维度加权计算                                           │
│  ├── 趋势检测算法                                               │
│  └── 自动告警机制                                               │
│                                                                  │
│  知识库:                                                         │
│  ├── 精简结构，嵌入 Agent 流程                                  │
│  ├── 按需查询，不独立运行                                       │
│  └── 自动提取高价值知识                                         │
│                                                                  │
│  人类交互:                                                       │
│  ├── humanActionNeeded 统一格式                                 │
│  ├── 多种通知方式                                               │
│  └── 操作全程记录                                               │
│                                                                  │
│  错误处理:                                                       │
│  ├── 4 级错误分类                                               │
│  ├── 自动重试策略                                               │
│  ├── 回滚机制                                                   │
│  └── 灾难恢复                                                   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```