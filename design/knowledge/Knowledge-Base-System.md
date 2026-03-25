# Self-Evolving Knowledge Base System

> 让 AI Agent 在开发过程中自动沉淀知识，形成可复用的知识资产

---

## 核心理念

### 知识从哪里来？

```
┌─────────────────────────────────────────────────────────────────┐
│                    Knowledge Generation Sources                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌──────────────┐                                              │
│   │   Failures   │──────▶ 最有价值的知识来源                      │
│   │  (失败记录)   │        每次失败都是学习机会                      │
│   └──────────────┘                                              │
│          │                                                       │
│          ▼                                                       │
│   ┌──────────────┐                                              │
│   │   Retries    │──────▶ 重试 = 难点识别                        │
│   │  (重试模式)   │        重试次数 > 2 自动记录                   │
│   └──────────────┘                                              │
│          │                                                       │
│          ▼                                                       │
│   ┌──────────────┐                                              │
│   │  Rollbacks   │──────▶ 回滚 = 重要教训                        │
│   │  (代码回滚)   │        记录错误路径和正确方案                   │
│   └──────────────┘                                              │
│          │                                                       │
│          ▼                                                       │
│   ┌──────────────┐                                              │
│   │  Decisions   │──────▶ 架构决策记录 (ADR)                     │
│   │  (技术决策)   │        为什么选择这个方案？                     │
│   └──────────────┘                                              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 知识类型分类

| 类型 | 来源 Agent | 触发条件 | 示例 |
|------|-----------|----------|------|
| **Technical Pitfall** | Builder/Healer | 实现失败、重试 > 2 | "React 18 StrictMode 下 useEffect 执行两次" |
| **Architecture Decision** | Orchestrator | 技术选型决策 | "选择 PostgreSQL 而非 MongoDB，因为需要事务支持" |
| **Business Rule** | Builder | 边界条件测试 | "订单金额 > 10000 需要人工审核" |
| **Performance Pattern** | Verifier | 性能问题 | "大数据列表使用虚拟滚动，阈值 1000 条" |
| **Security Finding** | Verifier | 安全审计 | "用户输入必须转义，防止 XSS" |
| **Integration Gotcha** | Builder | 第三方 API 问题 | "OpenAI API 429 错误需要指数退避重试" |

---

## 系统架构

### 文件结构扩展

```
project/
├── .agent/
│   ├── feature_list.json
│   ├── progress.md
│   ├── architecture.md
│   │
│   ├── knowledge/                    # 知识库目录
│   │   ├── index.json                # 知识索引
│   │   ├── technical/                # 技术知识
│   │   │   ├── TEC-001-react-useeffect.md
│   │   │   ├── TEC-002-postgres-transaction.md
│   │   │   └── ...
│   │   ├── business/                 # 业务知识
│   │   │   ├── BUS-001-order-rules.md
│   │   │   └── ...
│   │   ├── decisions/                # 架构决策记录 (ADR)
│   │   │   ├── ADR-001-database-choice.md
│   │   │   └── ...
│   │   └── patterns/                 # 代码模式
│   │       ├── PAT-001-error-handling.md
│   │       └── ...
│   │
│   ├── sessions/                     # 会话记录（用于知识挖掘）
│   │   ├── 2024-01-15-builder-DOMAIN001.md
│   │   └── ...
│   │
│   └── metrics/                      # 指标数据
│       ├── failure-patterns.json     # 失败模式统计
│       └── knowledge-stats.json      # 知识库统计
│
└── ...
```

### 知识索引结构 (index.json)

```json
{
  "version": "1.0.0",
  "lastUpdated": "2024-01-16T15:30:00Z",
  "statistics": {
    "totalEntries": 23,
    "byType": {
      "technical": 12,
      "business": 5,
      "decision": 4,
      "pattern": 2
    },
    "byAgent": {
      "builder": 8,
      "verifier": 10,
      "orchestrator": 2
    }
  },
  "recentEntries": [
    {
      "id": "TEC-023",
      "title": "React useEffect cleanup in StrictMode",
      "type": "technical",
      "createdAt": "2024-01-16T14:20:00Z",
      "relatedDomains": ["DOMAIN-005"],
      "tags": ["react", "hooks", "cleanup"]
    }
  ],
  "searchIndex": {
    "react": ["TEC-023", "TEC-015", "PAT-001"],
    "database": ["ADR-001", "TEC-008"],
    "error-handling": ["PAT-001", "TEC-003"]
  }
}
```

---

## 知识提取机制

### 1. 自动触发规则

```yaml
# .agent/knowledge-triggers.yaml

triggers:
  # Builder Agent 重试检测
  - name: builder_retry
    condition: "retry_count >= 2"
    check:
      file: ".agent/domains.json"
      path: "domains[].sessions[].retryCount"
      operator: ">="
      value: 2
    action: "create_knowledge_entry"
    knowledge_type: "technical"
    priority: "high"
    message: "Builder 在开发过程中遇到困难，重试 >= 2 次"

  # 严重重试
  - name: critical_retry
    condition: "retry_count >= 4"
    check:
      file: ".agent/domains.json"
      path: "domains[].sessions[].retryCount"
      operator: ">="
      value: 4
    action: "create_knowledge_entry"
    knowledge_type: "technical"
    priority: "critical"
    message: "Builder 遇到严重困难，重试 >= 4 次，可能需要人工介入"

  # 回滚事件
  - name: rollback_event
    condition: "git_reset_occurred = true"
    check:
      file: ".agent/rollback-record.json"
      path: "exists"
      operator: "=="
      value: true
    action: "create_knowledge_entry"
    knowledge_type: "technical"
    priority: "critical"
    message: "发生了代码回滚，记录原因和教训"

  # 测试失败模式
  - name: test_failure_pattern
    condition: "same_test_fails_in_multiple_sessions"
    check:
      file: ".agent/sessions/*.json"
      method: "aggregate"
      query: "count(sessions where phases[].testFailures contains same test) >= 2"
    action: "create_knowledge_entry"
    knowledge_type: "technical"
    priority: "medium"
    message: "同一测试在多个会话中失败，可能存在系统性问题"

  # 人工介入
  - name: human_escalation
    condition: "escalation_triggered = true"
    check:
      file: ".agent/queue.json"
      path: "humanActionNeeded.required"
      operator: "=="
      value: true
    action: "create_knowledge_entry"
    knowledge_type: "decision"
    priority: "critical"
    message: "问题升级到人工处理，记录决策过程"

  # 性能回归
  - name: performance_regression
    condition: "test_duration > baseline * 2"
    check:
      file: ".agent/sessions/*.json"
      method: "compare"
      baseline_file: ".agent/metrics/baseline.json"
      query: "phases[].duration > baseline.phase_duration * 2"
    action: "create_knowledge_entry"
    knowledge_type: "pattern"
    priority: "medium"
    message: "测试执行时间超过基线2倍，可能存在性能问题"

  # 安全发现
  - name: security_finding
    condition: "security_issue_detected = true"
    check:
      file: ".agent/health.json"
      path: "dimensions.security.metrics.criticalVulnerabilities.value"
      operator: ">"
      value: 0
    action: "create_knowledge_entry"
    knowledge_type: "technical"
    priority: "critical"
    message: "发现安全漏洞，记录漏洞详情和修复方案"

  # 架构决策
  - name: architecture_decision
    condition: "major_tech_choice_made"
    check:
      file: ".agent/knowledge/decisions/*.md"
      method: "file_created"
    action: "create_knowledge_entry"
    knowledge_type: "decision"
    priority: "high"
    message: "记录重要的技术选型决策"

  # Healer 修复成功
  - name: healer_fix_success
    condition: "fix_successful_after_retry"
    check:
      file: ".agent/domains.json"
      path: "domains[].fixHistory"
      method: "filter"
      query: "result == 'fixed' AND attempts >= 2"
    action: "create_knowledge_entry"
    knowledge_type: "technical"
    priority: "high"
    message: "经过多次尝试成功修复问题，记录解决方案"
```

### 2. 触发条件检测实现

```python
class KnowledgeTriggerDetector:
    """知识库触发条件检测器"""

    def __init__(self, config_path: str):
        self.triggers = self._load_triggers(config_path)
        self.state_cache = {}

    def check_triggers(self, session_data: dict) -> list[TriggerResult]:
        """检查所有触发条件"""
        triggered = []

        for trigger in self.triggers:
            result = self._evaluate_trigger(trigger, session_data)
            if result.matched:
                triggered.append(result)

        return triggered

    def _evaluate_trigger(self, trigger: Trigger, session_data: dict) -> TriggerResult:
        """评估单个触发条件"""
        check = trigger.check

        # 根据检查方法选择评估逻辑
        if check.method == "aggregate":
            return self._check_aggregate(trigger, session_data)
        elif check.method == "compare":
            return self._check_compare(trigger, session_data)
        elif check.method == "filter":
            return self._check_filter(trigger, session_data)
        elif check.method == "file_created":
            return self._check_file_created(trigger, session_data)
        else:
            return self._check_simple(trigger, session_data)

    def _check_simple(self, trigger: Trigger, session_data: dict) -> TriggerResult:
        """简单路径检查"""
        check = trigger.check

        # 读取文件
        file_content = self._read_json(check.file)
        if file_content is None:
            return TriggerResult(matched=False, trigger=trigger)

        # 获取路径值
        value = self._get_path_value(file_content, check.path)

        # 比较
        matched = self._compare(value, check.operator, check.value)

        return TriggerResult(
            matched=matched,
            trigger=trigger,
            actual_value=value,
            expected_value=check.value
        )

    def _check_aggregate(self, trigger: Trigger, session_data: dict) -> TriggerResult:
        """聚合检查 - 跨多个会话/文件"""
        check = trigger.check

        # 读取所有匹配的文件
        files = glob.glob(check.file)
        all_data = [self._read_json(f) for f in files]

        # 执行聚合查询
        if "same_test_fails" in check.query:
            # 找出在多个会话中失败的测试
            test_fail_counts = {}
            for data in all_data:
                failures = self._extract_test_failures(data)
                for test in failures:
                    test_fail_counts[test] = test_fail_counts.get(test, 0) + 1

            # 检查是否有测试失败 >= 2 次
            repeated_failures = [
                test for test, count in test_fail_counts.items()
                if count >= 2
            ]

            matched = len(repeated_failures) > 0
            return TriggerResult(
                matched=matched,
                trigger=trigger,
                details={"repeated_failures": repeated_failures}
            )

        return TriggerResult(matched=False, trigger=trigger)

    def _compare(self, actual, operator: str, expected) -> bool:
        """比较操作"""
        ops = {
            "==": lambda a, b: a == b,
            "!=": lambda a, b: a != b,
            ">": lambda a, b: a > b,
            ">=": lambda a, b: a >= b,
            "<": lambda a, b: a < b,
            "<=": lambda a, b: a <= b,
            "contains": lambda a, b: b in a if a else False,
            "exists": lambda a, b: a is not None
        }
        return ops.get(operator, lambda a, b: False)(actual, expected)
```

### 3. retry_count 定义与记录

```
retry_count 定义:
───────────────

retry_count 记录的是 Agent 在同一问题上的重复尝试次数，区分"尝试不同方案"和"重复同一错误"。

记录位置: .agent/domains.json
路径: domains[].sessions[].retryCount

分类:
────────

1. 实现重试 (implementation_retry)
   - 定义: 同一功能点实现失败后重新尝试
   - 计数时机: Builder Agent Phase 4 (GREEN) 每次循环
   - 示例: 测试失败 → 修改代码 → 重测

2. 修复重试 (fix_retry)
   - 定义: 修复问题失败后尝试不同方案
   - 计数时机: Healer Agent 每次修复尝试
   - 示例: 升级依赖失败 → 尝试重构

3. 验证重试 (verify_retry)
   - 定义: 验证失败后重新验证
   - 计数时机: Verifier Agent 每次验证周期
   - 示例: E2E 超时 → 重试

区分逻辑:
────────

相同问题重试:
  - 问题类型相同
  - 问题位置相同
  - 重试计数 +1

不同方案尝试:
  - 记录为 attempts 数组
  - 每个元素是一个尝试记录
  - retry_count = len(attempts)

记录格式:
────────

{
  "session": {
    "phase": "development",
    "retryCount": 3,
    "attempts": [
      {
        "attemptId": 1,
        "type": "implementation_retry",
        "approach": "直接 WebSocket 连接",
        "result": "failed",
        "error": "Connection dropped after 30s",
        "duration": 300
      },
      {
        "attemptId": 2,
        "type": "implementation_retry",
        "approach": "添加心跳机制",
        "result": "failed",
        "error": "Server not responding to pings",
        "duration": 450
      },
      {
        "attemptId": 3,
        "type": "implementation_retry",
        "approach": "WebSocket + 心跳 + 指数退避",
        "result": "success",
        "duration": 500
      }
    ]
  }
}

触发条件计算:
────────────

IF session.retryCount >= 2:
  → 触发 builder_retry (high)

IF session.retryCount >= 4:
  → 触发 critical_retry (critical)
  → 同时建议设置 humanActionNeeded
```

### 2. 知识提取流程

```
┌─────────────────────────────────────────────────────────────────┐
│                  Knowledge Extraction Pipeline                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│  │   Session    │───▶│   Trigger    │───▶│   Extract    │      │
│  │   Running    │    │   Detection  │    │   Knowledge  │      │
│  └──────────────┘    └──────────────┘    └──────────────┘      │
│         │                   │                   │               │
│         │                   │                   ▼               │
│         │                   │           ┌──────────────┐       │
│         │                   │           │   Classify   │       │
│         │                   │           │   & Store    │       │
│         │                   │           └──────────────┘       │
│         │                   │                   │               │
│         ▼                   ▼                   ▼               │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    Session Log                           │   │
│  │  - Actions taken                                         │   │
│  │  - Failures encountered                                  │   │
│  │  - Solutions attempted                                    │   │
│  │  - Final outcome                                         │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              │                                   │
│                              ▼                                   │
│                      ┌──────────────┐                          │
│                      │  Knowledge   │                          │
│                      │     KB       │                          │
│                      └──────────────┘                          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## v2 架构下的知识库定位

### v1 vs v2 知识库设计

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

### 知识消费机制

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

### 知识提取触发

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

---

## 实战示例

### 场景：Builder Agent 遇到困难

#### Session Log 记录

```markdown
# Session: 2024-01-16-builder-DOMAIN005.md

## Agent: Builder Agent
## Domain: DOMAIN-005 (Real-time chat updates)

### Timeline:

14:00 - Started implementing WebSocket connection
14:05 - First attempt: Direct WebSocket connection
14:08 - **FAILURE**: Connection drops after 30s idle
14:10 - Second attempt: Added heartbeat ping
14:15 - **FAILURE**: Still drops, server not receiving pings
14:20 - Third attempt: Changed to Server-Sent Events (SSE)
14:25 - **FAILURE**: SSE doesn't support bidirectional
14:30 - Fourth attempt: WebSocket with proper heartbeat + reconnect
14:45 - **SUCCESS**: Working with exponential backoff

### Retry Count: 3
### Knowledge Triggers: retry_count >= 2
### Outcome: Implemented with lessons learned

### Key Insights:
1. WebSocket needs heartbeat to keep connection alive
2. Server must respond to pings
3. Exponential backoff prevents server overload
4. Connection state management is critical
```

#### 自动生成的知识条目

```markdown
# TEC-024: WebSocket Connection Stability

## Context
- **Type**: technical
- **Source Agent**: builder
- **Related Domains**: DOMAIN-005
- **Created**: 2024-01-16
- **Severity**: high
- **Retry Count**: 3

## Problem
WebSocket connections were dropping after 30 seconds of idle time, causing real-time updates to fail silently.

## Failed Attempts
1. Direct WebSocket connection - dropped after 30s
2. Client-only heartbeat - server not responding
3. SSE fallback - unidirectional, not suitable for chat

## Solution
Implemented robust WebSocket with:
1. Bidirectional heartbeat (client sends ping, server responds pong)
2. Exponential backoff for reconnection
3. Connection state management

## Code Example
\`\`\`typescript
// WebSocket manager with heartbeat and reconnect
class ChatWebSocket {
  private ws: WebSocket | null = null;
  private heartbeatInterval: number = 30000;
  private reconnectAttempts: number = 0;
  private maxReconnectDelay: number = 30000;

  connect() {
    this.ws = new WebSocket(WS_URL);

    this.ws.onopen = () => {
      this.startHeartbeat();
      this.reconnectAttempts = 0;
    };

    this.ws.onclose = () => {
      this.scheduleReconnect();
    };
  }

  private startHeartbeat() {
    setInterval(() => {
      this.ws?.send(JSON.stringify({ type: 'ping' }));
    }, this.heartbeatInterval);
  }

  private scheduleReconnect() {
    const delay = Math.min(
      1000 * Math.pow(2, this.reconnectAttempts),
      this.maxReconnectDelay
    );
    setTimeout(() => this.connect(), delay);
    this.reconnectAttempts++;
  }
}
\`\`\`

## Lessons Learned
1. Always implement heartbeat for long-lived WebSocket connections
2. Server must actively respond to heartbeat messages
3. Use exponential backoff to prevent thundering herd
4. Track connection state to handle UI feedback

## Tags
#websocket #realtime #heartbeat #reconnection #error-handling
```

---

## 知识库演进

### 知识质量评分

```json
{
  "id": "TEC-024",
  "usageCount": 5,
  "helpfulnessScore": 4.2,
  "lastUsed": "2024-01-20T10:00:00Z",
  "feedback": [
    {
      "agent": "builder",
      "domain": "DOMAIN-008",
      "helpful": true,
      "comment": "Saved me from making the same mistake"
    }
  ]
}
```

### 知识生命周期

```
┌─────────────────────────────────────────────────────────────────┐
│                   Knowledge Lifecycle                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   Created ──▶ Verified ──▶ Active ──▶ Deprecated ──▶ Archived   │
│      │           │           │            │            │        │
│      │           │           │            │            │        │
│   新建时     被使用     使用次数多    技术过时     长期未用       │
│   (draft)   (verified)  (active)   (deprecated) (archived)      │
│                                                                  │
│   Quality Score:  0 ────────▶ 1-3 ──────▶ 4-5 ─────▶ N/A        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 知识去重与合并

```python
# 伪代码：知识去重逻辑
def should_merge(knowledge_a, knowledge_b):
    # 标题相似度
    title_similarity = fuzzy_match(knowledge_a.title, knowledge_b.title)

    # 标签重叠
    tag_overlap = len(set(knowledge_a.tags) & set(knowledge_b.tags)) / \
                  max(len(knowledge_a.tags), len(knowledge_b.tags))

    # 问题相似度
    problem_similarity = semantic_similarity(
        knowledge_a.problem,
        knowledge_b.problem
    )

    # 综合判断
    if title_similarity > 0.8 and tag_overlap > 0.6:
        return True
    if problem_similarity > 0.85:
        return True

    return False
```

---

## 指标与监控

### 知识库健康度

```json
{
  "healthScore": 85,
  "metrics": {
    "totalEntries": 23,
    "averageQualityScore": 4.1,
    "usageRate": 0.72,
    "duplicateRate": 0.05,
    "staleEntries": 2,
    "recentGrowth": {
      "weekly": 5,
      "monthly": 18
    }
  },
  "recommendations": [
    "Consider archiving 2 stale entries older than 6 months",
    "3 entries have low quality scores, consider enhancing"
  ]
}
```

### Agent 学习效率

```json
{
  "learningMetrics": {
    "knowledgeReuseCount": 15,
    "avoidedMistakes": 8,
    "timeSavedMinutes": 120,
    "topUsedKnowledge": [
      "TEC-012 (error-handling)",
      "PAT-001 (async-patterns)",
      "TEC-008 (database-transaction)"
    ]
  }
}
```

---

## 最佳实践

### Do's ✅

1. **失败即知识** - 每次失败都要记录
2. **重试即信号** - 重试次数越多，知识价值越高
3. **查询优先** - 每个 Agent 会话前先查 KB
4. **定期清理** - 每月检查过期知识
5. **标签规范** - 使用一致的标签体系

### Don'ts ❌

1. **不要记录一切** - 只记录有价值的难点
2. **不要重复记录** - 合并相似知识
3. **不要忽略知识** - 查到知识要用起来
4. **不要过度分类** - 保持类型简洁
5. **不要删除历史** - 用 archive 代替 delete

---

## 总结

### 知识库价值链

```
失败/难点 ──▶ 提取 ──▶ 结构化 ──▶ 索引 ──▶ 复用 ──▶ 避免重复错误
    │          │          │          │         │           │
    ▼          ▼          ▼          ▼         ▼           ▼
 Session    Builder/   KB Entry   Index    Agent      Better
   Log       Healer    Template   JSON    Query       Code
```

### ROI 预估

| 指标 | 无 KB | 有 KB | 改善 |
|------|-------|-------|------|
| 重复错误率 | 35% | 12% | -66% |
| Agent 重试次数 | 4.2次/feature | 2.1次/feature | -50% |
| 人工介入率 | 18% | 8% | -56% |
| 开发效率 | 基准 | +30% | +30% |