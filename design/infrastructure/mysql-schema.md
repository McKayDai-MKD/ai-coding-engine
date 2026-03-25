# MySQL Schema Design

> AI Coding Engineering System 数据库设计

---

## 一、数据库概述

```yaml
数据库名: ai_coding_engine
字符集: utf8mb4
排序规则: utf8mb4_unicode_ci
```

---

## 二、核心表设计

### 2.1 任务队列表 (task_queue)

```sql
CREATE TABLE task_queue (
    id VARCHAR(36) PRIMARY KEY,              -- UUID
    type ENUM('domain', 'fix', 'techdebt', 'review') NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    priority INT DEFAULT 1,
    status ENUM('pending', 'in_progress', 'verifying', 'healing', 'done', 'blocked') DEFAULT 'pending',

    -- 依赖关系 (JSON 数组)
    dependencies JSON,                        -- ["TASK-001", "TASK-002"]

    -- 复杂度评估
    estimated_complexity ENUM('low', 'medium', 'high'),
    estimated_hours DECIMAL(4, 1),

    -- 时间戳
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP NULL,
    completed_at TIMESTAMP NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    -- 索引
    INDEX idx_status (status),
    INDEX idx_priority (priority),
    INDEX idx_created (created_at)
) ENGINE=InnoDB;
```

### 2.2 域表 (domains)

```sql
CREATE TABLE domains (
    id VARCHAR(36) PRIMARY KEY,              -- DOMAIN-001
    task_id VARCHAR(36) NOT NULL,            -- 关联任务

    name VARCHAR(255) NOT NULL,
    description TEXT,

    status ENUM('pending', 'in_progress', 'dev_complete', 'verifying', 'healing', 'done', 'blocked') DEFAULT 'pending',
    passes BOOLEAN DEFAULT FALSE,

    -- 健康度快照
    health_score INT DEFAULT 0,              -- 0-100
    coverage DECIMAL(5, 2),                  -- 覆盖率
    complexity INT,                          -- 复杂度

    -- 文件列表 (JSON)
    source_files JSON,                       -- ["src/auth/login.ts", ...]
    test_files JSON,                         -- ["tests/unit/auth.test.ts", ...]
    doc_files JSON,                          -- ["docs/design/auth.md", ...]

    -- 阻塞信息
    blockers JSON,                           -- ["原因1", "原因2"]

    -- 时间戳
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_scan_at TIMESTAMP NULL,

    -- 外键和索引
    FOREIGN KEY (task_id) REFERENCES task_queue(id) ON DELETE CASCADE,
    INDEX idx_status (status),
    INDEX idx_task (task_id),
    INDEX idx_health (health_score)
) ENGINE=InnoDB;
```

### 2.3 健康度表 (health_records)

```sql
CREATE TABLE health_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    domain_id VARCHAR(36),                   -- NULL 表示项目整体健康度

    -- 维度分数
    overall_score INT NOT NULL,              -- 0-100
    test_health_score INT,                   -- 测试健康度
    security_score INT,                      -- 安全分数
    code_quality_score INT,                  -- 代码质量分数
    architecture_score INT,                  -- 架构分数
    performance_score INT,                   -- 性能分数

    -- 详细指标 (JSON)
    metrics JSON,                            -- 完整指标数据

    -- 趋势
    trend ENUM('improving', 'stable', 'declining', 'declining_fast') DEFAULT 'stable',

    -- 时间戳
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- 索引
    INDEX idx_domain (domain_id),
    INDEX idx_recorded (recorded_at),
    INDEX idx_score (overall_score),

    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

### 2.4 问题表 (issues)

```sql
CREATE TABLE issues (
    id VARCHAR(36) PRIMARY KEY,              -- ISSUE-xxx
    domain_id VARCHAR(36),

    type ENUM('e2e_failure', 'security', 'coverage', 'complexity', 'type_error', 'lint', 'architecture') NOT NULL,
    severity ENUM('critical', 'high', 'medium', 'low') NOT NULL,

    title VARCHAR(500) NOT NULL,
    description TEXT,

    -- 位置信息
    file_path VARCHAR(500),
    line_number INT,
    function_name VARCHAR(255),

    -- 修复建议
    suggestion TEXT,

    -- 状态
    status ENUM('open', 'in_progress', 'resolved', 'wontfix') DEFAULT 'open',

    -- 时间戳
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,

    -- 索引
    INDEX idx_domain (domain_id),
    INDEX idx_severity (severity),
    INDEX idx_status (status),
    INDEX idx_type (type),

    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

### 2.5 修复历史表 (fix_history)

```sql
CREATE TABLE fix_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_id VARCHAR(36) NOT NULL,
    domain_id VARCHAR(36),

    attempt_number INT NOT NULL,             -- 第几次尝试
    approach TEXT,                           -- 采用的修复方法
    result ENUM('success', 'failed', 'partial') NOT NULL,

    -- 详细信息
    error_message TEXT,
    duration_seconds INT,

    -- 时间戳
    started_at TIMESTAMP NOT NULL,
    ended_at TIMESTAMP NULL,

    -- 索引
    INDEX idx_issue (issue_id),
    INDEX idx_domain (domain_id),

    FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

---

## 三、会话管理表

### 3.1 会话表 (sessions)

```sql
CREATE TABLE sessions (
    id VARCHAR(36) PRIMARY KEY,              -- SESSION-xxx
    agent_type ENUM('orchestrator', 'builder', 'verifier', 'healer') NOT NULL,
    task_id VARCHAR(36),
    domain_id VARCHAR(36),

    -- 阶段执行 (JSON)
    phases JSON,                             -- 各阶段执行情况

    -- 结果
    outcome ENUM('success', 'failure', 'partial', 'paused') NOT NULL,
    retry_count INT DEFAULT 0,

    -- 消息
    action_taken VARCHAR(100),               -- Builder/Verifier/Healer/PAUSE
    reason TEXT,
    message TEXT,

    -- 文件操作记录
    files_read JSON,
    files_written JSON,

    -- 时间
    started_at TIMESTAMP NOT NULL,
    ended_at TIMESTAMP NULL,
    duration_seconds INT,

    -- 索引
    INDEX idx_agent (agent_type),
    INDEX idx_task (task_id),
    INDEX idx_domain (domain_id),
    INDEX idx_started (started_at),

    FOREIGN KEY (task_id) REFERENCES task_queue(id) ON DELETE SET NULL,
    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE SET NULL
) ENGINE=InnoDB;
```

---

## 四、知识库表

### 4.1 知识索引表 (knowledge_entries)

```sql
CREATE TABLE knowledge_entries (
    id VARCHAR(36) PRIMARY KEY,              -- TEC-001, BUS-001, ADR-001, PAT-001
    type ENUM('technical', 'business', 'decision', 'pattern') NOT NULL,

    title VARCHAR(500) NOT NULL,
    summary TEXT NOT NULL,
    content LONGTEXT NOT NULL,               -- 完整的 Markdown 内容

    -- 标签 (JSON 数组)
    tags JSON,                               -- ["websocket", "realtime"]

    -- 严重度
    severity ENUM('critical', 'high', 'medium', 'low'),

    -- 问题与解决方案
    problem TEXT,
    solution TEXT,
    failed_attempts JSON,                    -- 失败尝试列表
    code_example LONGTEXT,
    lessons_learned JSON,

    -- 关联
    related_domains JSON,                    -- ["DOMAIN-001", "DOMAIN-002"]

    -- 来源
    source_agent ENUM('orchestrator', 'builder', 'verifier', 'healer'),
    trigger_reason VARCHAR(100),
    retry_count INT,

    -- 使用统计
    usage_count INT DEFAULT 0,
    helpfulness_score DECIMAL(3, 2),         -- 0.00 - 5.00

    -- 状态
    status ENUM('draft', 'verified', 'active', 'deprecated', 'archived') DEFAULT 'draft',

    -- 时间戳
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_used_at TIMESTAMP NULL,

    -- 索引
    INDEX idx_type (type),
    INDEX idx_severity (severity),
    INDEX idx_status (status),
    INDEX idx_usage (usage_count),
    FULLTEXT INDEX ft_title (title),
    FULLTEXT INDEX ft_content (content)
) ENGINE=InnoDB;
```

### 4.2 知识反馈表 (knowledge_feedback)

```sql
CREATE TABLE knowledge_feedback (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    knowledge_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36),

    helpful BOOLEAN,
    rating INT,                              -- 1-5
    comment TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_knowledge (knowledge_id),
    FOREIGN KEY (knowledge_id) REFERENCES knowledge_entries(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

---

## 五、人类交互表

### 5.1 人类介入请求表 (human_actions)

```sql
CREATE TABLE human_actions (
    id VARCHAR(36) PRIMARY KEY,
    task_id VARCHAR(36),
    domain_id VARCHAR(36),

    type ENUM('choice', 'input', 'resource', 'decision', 'clarification', 'fix_failed') NOT NULL,

    title VARCHAR(500) NOT NULL,
    description TEXT,

    -- 选项 (JSON)
    options JSON,                            -- 选项列表

    -- 默认值
    default_option VARCHAR(100),

    -- 响应
    responded_at TIMESTAMP NULL,
    response_type VARCHAR(50),
    response_value TEXT,
    response_notes TEXT,

    -- 状态
    status ENUM('pending', 'responded', 'expired') DEFAULT 'pending',

    -- 时间戳
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    -- 索引
    INDEX idx_status (status),
    INDEX idx_task (task_id),
    INDEX idx_domain (domain_id),

    FOREIGN KEY (task_id) REFERENCES task_queue(id) ON DELETE CASCADE,
    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

---

## 六、项目配置表

### 6.1 项目配置表 (project_configs)

```sql
CREATE TABLE project_configs (
    id VARCHAR(36) PRIMARY KEY,
    project_name VARCHAR(255) NOT NULL,

    -- 基础配置
    language VARCHAR(50) NOT NULL,
    framework VARCHAR(100),
    runtime VARCHAR(100),

    -- 路径配置 (JSON)
    paths JSON NOT NULL,

    -- 工具配置 (JSON)
    tools JSON,

    -- 门禁配置 (JSON)
    gates JSON,

    -- 命令配置 (JSON)
    commands JSON NOT NULL,

    -- 测试文件模式
    test_file_pattern JSON,

    -- 是否为当前激活项目
    is_active BOOLEAN DEFAULT TRUE,

    -- 时间戳
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_active (is_active)
) ENGINE=InnoDB;
```

---

## 七、E2E 执行表

### 7.1 E2E 任务表 (e2e_tasks)

```sql
CREATE TABLE e2e_tasks (
    id VARCHAR(36) PRIMARY KEY,
    domain_id VARCHAR(36) NOT NULL,

    status ENUM('pending', 'running', 'passed', 'failed', 'timeout') DEFAULT 'pending',
    runner_id VARCHAR(100),

    -- 结果
    total_tests INT,
    passed_tests INT,
    failed_tests INT,

    -- 详细结果 (JSON)
    results JSON,

    -- 产物路径
    screenshots_path VARCHAR(500),
    videos_path VARCHAR(500),
    logs_path VARCHAR(500),

    -- 时间
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP NULL,
    ended_at TIMESTAMP NULL,
    duration_seconds INT,

    INDEX idx_status (status),
    INDEX idx_domain (domain_id),

    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

---

## 八、视图设计

### 8.1 项目概览视图

```sql
CREATE VIEW v_project_overview AS
SELECT
    (SELECT COUNT(*) FROM task_queue WHERE status = 'pending') AS pending_tasks,
    (SELECT COUNT(*) FROM task_queue WHERE status IN ('in_progress', 'verifying', 'healing')) AS active_tasks,
    (SELECT COUNT(*) FROM task_queue WHERE status = 'done') AS completed_tasks,
    (SELECT COUNT(*) FROM task_queue WHERE status = 'blocked') AS blocked_tasks,
    (SELECT COUNT(*) FROM domains WHERE passes = TRUE) AS passed_domains,
    (SELECT COUNT(*) FROM issues WHERE status = 'open' AND severity = 'critical') AS critical_issues,
    (SELECT overall_score FROM health_records ORDER BY recorded_at DESC LIMIT 1) AS current_health_score;
```

### 8.2 域状态视图

```sql
CREATE VIEW v_domain_status AS
SELECT
    d.id,
    d.name,
    d.status,
    d.passes,
    d.health_score,
    d.coverage,
    d.complexity,
    t.name AS task_name,
    t.priority,
    (SELECT COUNT(*) FROM issues i WHERE i.domain_id = d.id AND i.status = 'open') AS open_issues,
    (SELECT COUNT(*) FROM sessions s WHERE s.domain_id = d.id) AS session_count,
    d.updated_at
FROM domains d
LEFT JOIN task_queue t ON d.task_id = t.id;
```

---

## 九、索引优化建议

```sql
-- 复合索引优化查询
CREATE INDEX idx_task_status_priority ON task_queue(status, priority);
CREATE INDEX idx_issue_severity_status ON issues(severity, status);
CREATE INDEX idx_session_agent_started ON sessions(agent_type, started_at);

-- 全文索引用于知识库搜索
CREATE FULLTEXT INDEX ft_knowledge_search ON knowledge_entries(title, summary, content);
```

---

## 十、数据库初始化脚本

```sql
-- 创建数据库
CREATE DATABASE IF NOT EXISTS ai_coding_engine
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE ai_coding_engine;

-- 创建用户
CREATE USER IF NOT EXISTS 'ai_coding'@'%' IDENTIFIED BY 'ai_coding_password';
GRANT ALL PRIVILEGES ON ai_coding_engine.* TO 'ai_coding'@'%';
FLUSH PRIVILEGES;

-- 按顺序创建表 (已在上面定义)
-- 1. task_queue
-- 2. domains
-- 3. health_records
-- 4. issues
-- 5. fix_history
-- 6. sessions
-- 7. knowledge_entries
-- 8. knowledge_feedback
-- 9. human_actions
-- 10. project_configs
-- 11. e2e_tasks

-- 创建视图
-- v_project_overview
-- v_domain_status
```

---

## 十一、ER 图

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              ER Diagram                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────┐       ┌─────────────┐       ┌─────────────┐              │
│  │task_queue   │──1:1──│   domains   │──1:N──│health_records│              │
│  └─────────────┘       └─────────────┘       └─────────────┘              │
│        │                     │                                              │
│        │                     │                                              │
│        │               ┌─────┴─────┐                                        │
│        │               │           │                                        │
│        │               ▼           ▼                                        │
│        │         ┌──────────┐ ┌──────────┐                                  │
│        │         │  issues  │ │ sessions │                                  │
│        │         └──────────┘ └──────────┘                                  │
│        │              │                                                      │
│        │              │                                                      │
│        │              ▼                                                      │
│        │         ┌─────────────┐                                            │
│        │         │fix_history  │                                            │
│        │         └─────────────┘                                            │
│        │                                                                     │
│        └──────────────────────┐                                             │
│                               │                                             │
│                               ▼                                             │
│                        ┌──────────────┐                                     │
│                        │human_actions │                                     │
│                        └──────────────┘                                     │
│                                                                              │
│  ┌──────────────────┐     ┌────────────────────┐                           │
│  │knowledge_entries │──1:N│knowledge_feedback  │                           │
│  └──────────────────┘     └────────────────────┘                           │
│                                                                              │
│  ┌──────────────────┐     ┌──────────────────┐                             │
│  │ project_configs  │     │    e2e_tasks     │                             │
│  └──────────────────┘     └──────────────────┘                             │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```