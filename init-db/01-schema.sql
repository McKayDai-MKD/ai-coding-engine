-- ============================================================
-- AI Coding Engine Database Schema
-- Version: 1.0.0
-- ============================================================

-- 创建数据库
CREATE DATABASE IF NOT EXISTS ai_coding_engine
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE ai_coding_engine;

-- 创建用户
CREATE USER IF NOT EXISTS 'ai_coding'@'%' IDENTIFIED BY 'ai_coding_password';
GRANT ALL PRIVILEGES ON ai_coding_engine.* TO 'ai_coding'@'%';
FLUSH PRIVILEGES;

-- ============================================================
-- 核心表
-- ============================================================

-- 任务队列表
CREATE TABLE IF NOT EXISTS task_queue (
    id VARCHAR(36) PRIMARY KEY,
    type ENUM('domain', 'fix', 'techdebt', 'review') NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    priority INT DEFAULT 1,
    status ENUM('pending', 'in_progress', 'verifying', 'healing', 'done', 'blocked') DEFAULT 'pending',
    dependencies JSON,
    estimated_complexity ENUM('low', 'medium', 'high'),
    estimated_hours DECIMAL(4, 1),
    requirements TEXT,
    tags JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP NULL,
    completed_at TIMESTAMP NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_status (status),
    INDEX idx_priority (priority),
    INDEX idx_created (created_at),
    INDEX idx_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 域表
CREATE TABLE IF NOT EXISTS domains (
    id VARCHAR(36) PRIMARY KEY,
    task_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('pending', 'in_progress', 'dev_complete', 'verifying', 'healing', 'done', 'blocked') DEFAULT 'pending',
    passes BOOLEAN DEFAULT FALSE,

    health_score INT DEFAULT 0,
    coverage DECIMAL(5, 2),
    complexity INT,

    source_files JSON,
    test_files JSON,
    doc_files JSON,
    blockers JSON,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_scan_at TIMESTAMP NULL,

    FOREIGN KEY (task_id) REFERENCES task_queue(id) ON DELETE CASCADE,
    INDEX idx_status (status),
    INDEX idx_task (task_id),
    INDEX idx_health (health_score),
    INDEX idx_passes (passes)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 健康度记录表
CREATE TABLE IF NOT EXISTS health_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    domain_id VARCHAR(36),
    overall_score INT NOT NULL,
    test_health_score INT,
    security_score INT,
    code_quality_score INT,
    architecture_score INT,
    performance_score INT,
    metrics JSON,
    trend ENUM('improving', 'stable', 'declining', 'declining_fast') DEFAULT 'stable',
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_domain (domain_id),
    INDEX idx_recorded (recorded_at),
    INDEX idx_score (overall_score),

    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 问题表
CREATE TABLE IF NOT EXISTS issues (
    id VARCHAR(36) PRIMARY KEY,
    domain_id VARCHAR(36),
    type ENUM('e2e_failure', 'security', 'coverage', 'complexity', 'type_error', 'lint', 'architecture') NOT NULL,
    severity ENUM('critical', 'high', 'medium', 'low') NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    file_path VARCHAR(500),
    line_number INT,
    function_name VARCHAR(255),
    suggestion TEXT,
    status ENUM('open', 'in_progress', 'resolved', 'wontfix') DEFAULT 'open',
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,

    INDEX idx_domain (domain_id),
    INDEX idx_severity (severity),
    INDEX idx_status (status),
    INDEX idx_type (type),

    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 修复历史表
CREATE TABLE IF NOT EXISTS fix_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_id VARCHAR(36) NOT NULL,
    domain_id VARCHAR(36),
    attempt_number INT NOT NULL,
    approach TEXT,
    result ENUM('success', 'failed', 'partial') NOT NULL,
    error_message TEXT,
    duration_seconds INT,
    started_at TIMESTAMP NOT NULL,
    ended_at TIMESTAMP NULL,

    INDEX idx_issue (issue_id),
    INDEX idx_domain (domain_id),

    FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 会话管理表
-- ============================================================

-- 会话表
CREATE TABLE IF NOT EXISTS sessions (
    id VARCHAR(36) PRIMARY KEY,
    agent_type ENUM('orchestrator', 'builder', 'verifier', 'healer') NOT NULL,
    task_id VARCHAR(36),
    domain_id VARCHAR(36),
    phases JSON,
    outcome ENUM('success', 'failure', 'partial', 'paused') NOT NULL,
    retry_count INT DEFAULT 0,
    action_taken VARCHAR(100),
    reason TEXT,
    message TEXT,
    files_read JSON,
    files_written JSON,
    started_at TIMESTAMP NOT NULL,
    ended_at TIMESTAMP NULL,
    duration_seconds INT,
    metadata JSON,

    INDEX idx_agent (agent_type),
    INDEX idx_task (task_id),
    INDEX idx_domain (domain_id),
    INDEX idx_started (started_at),
    INDEX idx_outcome (outcome),

    FOREIGN KEY (task_id) REFERENCES task_queue(id) ON DELETE SET NULL,
    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 知识库表
-- ============================================================

-- 知识条目表
CREATE TABLE IF NOT EXISTS knowledge_entries (
    id VARCHAR(36) PRIMARY KEY,
    type ENUM('technical', 'business', 'decision', 'pattern') NOT NULL,
    title VARCHAR(500) NOT NULL,
    summary TEXT NOT NULL,
    content LONGTEXT NOT NULL,
    tags JSON,
    severity ENUM('critical', 'high', 'medium', 'low'),
    problem TEXT,
    solution TEXT,
    failed_attempts JSON,
    code_example LONGTEXT,
    lessons_learned JSON,
    related_domains JSON,
    related_issues JSON,
    source_agent ENUM('orchestrator', 'builder', 'verifier', 'healer'),
    trigger_reason VARCHAR(100),
    retry_count INT,
    session_id VARCHAR(36),
    usage_count INT DEFAULT 0,
    helpfulness_score DECIMAL(3, 2),
    status ENUM('draft', 'verified', 'active', 'deprecated', 'archived') DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_used_at TIMESTAMP NULL,

    INDEX idx_type (type),
    INDEX idx_severity (severity),
    INDEX idx_status (status),
    INDEX idx_usage (usage_count),
    INDEX idx_source_agent (source_agent),
    FULLTEXT INDEX ft_title (title),
    FULLTEXT INDEX ft_content (content)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 知识反馈表
CREATE TABLE IF NOT EXISTS knowledge_feedback (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    knowledge_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36),
    helpful BOOLEAN,
    rating INT,
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_knowledge (knowledge_id),

    FOREIGN KEY (knowledge_id) REFERENCES knowledge_entries(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 人类交互表
-- ============================================================

-- 人类介入请求表
CREATE TABLE IF NOT EXISTS human_actions (
    id VARCHAR(36) PRIMARY KEY,
    task_id VARCHAR(36),
    domain_id VARCHAR(36),
    type ENUM('choice', 'input', 'resource', 'decision', 'clarification', 'fix_failed') NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    options JSON,
    default_option VARCHAR(100),
    responded_at TIMESTAMP NULL,
    response_type VARCHAR(50),
    response_value TEXT,
    response_notes TEXT,
    status ENUM('pending', 'responded', 'expired') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_status (status),
    INDEX idx_task (task_id),
    INDEX idx_domain (domain_id),

    FOREIGN KEY (task_id) REFERENCES task_queue(id) ON DELETE CASCADE,
    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 项目配置表
-- ============================================================

-- 项目配置表
CREATE TABLE IF NOT EXISTS project_configs (
    id VARCHAR(36) PRIMARY KEY,
    project_name VARCHAR(255) NOT NULL,
    language VARCHAR(50) NOT NULL,
    framework VARCHAR(100),
    runtime VARCHAR(100),
    paths JSON NOT NULL,
    tools JSON,
    gates JSON,
    commands JSON NOT NULL,
    test_file_pattern JSON,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- E2E 执行表
-- ============================================================

-- E2E 任务表
CREATE TABLE IF NOT EXISTS e2e_tasks (
    id VARCHAR(36) PRIMARY KEY,
    domain_id VARCHAR(36) NOT NULL,
    status ENUM('pending', 'running', 'passed', 'failed', 'timeout') DEFAULT 'pending',
    runner_id VARCHAR(100),
    total_tests INT,
    passed_tests INT,
    failed_tests INT,
    results JSON,
    screenshots_path VARCHAR(500),
    videos_path VARCHAR(500),
    logs_path VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP NULL,
    ended_at TIMESTAMP NULL,
    duration_seconds INT,

    INDEX idx_status (status),
    INDEX idx_domain (domain_id),

    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 视图
-- ============================================================

-- 项目概览视图
CREATE OR REPLACE VIEW v_project_overview AS
SELECT
    (SELECT COUNT(*) FROM task_queue WHERE status = 'pending') AS pending_tasks,
    (SELECT COUNT(*) FROM task_queue WHERE status IN ('in_progress', 'verifying', 'healing')) AS active_tasks,
    (SELECT COUNT(*) FROM task_queue WHERE status = 'done') AS completed_tasks,
    (SELECT COUNT(*) FROM task_queue WHERE status = 'blocked') AS blocked_tasks,
    (SELECT COUNT(*) FROM domains WHERE passes = TRUE) AS passed_domains,
    (SELECT COUNT(*) FROM issues WHERE status = 'open' AND severity = 'critical') AS critical_issues,
    (SELECT overall_score FROM health_records ORDER BY recorded_at DESC LIMIT 1) AS current_health_score;

-- 域状态视图
CREATE OR REPLACE VIEW v_domain_status AS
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

-- ============================================================
-- 复合索引
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_task_status_priority ON task_queue(status, priority);
CREATE INDEX IF NOT EXISTS idx_issue_severity_status ON issues(severity, status);
CREATE INDEX IF NOT EXISTS idx_session_agent_started ON sessions(agent_type, started_at);
CREATE INDEX IF NOT EXISTS idx_knowledge_type_status ON knowledge_entries(type, status);

-- ============================================================
-- 初始化数据
-- ============================================================

-- 插入默认项目配置
INSERT INTO project_configs (id, project_name, language, framework, runtime, paths, tools, gates, commands, test_file_pattern, is_active)
VALUES (
    UUID(),
    'default-project',
    'typescript',
    'react',
    'node',
    '{"source": "src", "tests": {"unit": "tests/unit", "integration": "tests/integration", "e2e": "tests/e2e"}, "docs": "docs"}',
    '{"packageManager": "npm", "testRunner": "vitest", "e2eRunner": "playwright", "linter": "eslint", "typeChecker": "tsc"}',
    '{"coverage": 80, "complexity": 15, "typeErrors": 0, "lintErrors": 0}',
    '{"install": "npm install", "build": "npm run build", "test": "vitest run", "testE2e": "playwright test", "lint": "eslint src/", "typecheck": "tsc --noEmit", "coverage": "vitest run --coverage"}',
    '{"suffix": ".test.ts", "pattern": "**/*.test.ts"}',
    TRUE
) ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- 完成
SELECT 'Database initialized successfully!' AS message;