# Project Configuration Schema

> 项目配置文件的 Schema 定义，支持多语言

---

## Schema Definition

```json
{
  "$schema": "project-config",
  "type": "object",
  "required": ["language", "paths", "commands"],
  "properties": {
    "language": {
      "type": "string",
      "description": "主要编程语言",
      "enum": ["typescript", "javascript", "python", "go", "java", "rust", "csharp", "php", "ruby"]
    },
    "framework": {
      "type": "string",
      "description": "使用的框架"
    },
    "runtime": {
      "type": "string",
      "description": "运行时环境"
    },
    "paths": {
      "type": "object",
      "required": ["source"],
      "properties": {
        "source": {
          "type": "string",
          "description": "源代码目录"
        },
        "tests": {
          "type": "object",
          "properties": {
            "unit": { "type": "string" },
            "integration": { "type": "string" },
            "e2e": { "type": "string" }
          }
        },
        "docs": {
          "type": "string",
          "description": "文档目录"
        }
      }
    },
    "tools": {
      "type": "object",
      "properties": {
        "packageManager": {
          "type": "string",
          "description": "包管理器"
        },
        "testRunner": {
          "type": "string",
          "description": "测试运行器"
        },
        "e2eRunner": {
          "type": "string",
          "description": "E2E 测试运行器"
        },
        "linter": {
          "type": "string",
          "description": "代码检查工具"
        },
        "formatter": {
          "type": "string",
          "description": "代码格式化工具"
        },
        "typeChecker": {
          "type": "string",
          "description": "类型检查器"
        }
      }
    },
    "gates": {
      "type": "object",
      "description": "门禁阈值配置",
      "properties": {
        "coverage": {
          "type": "number",
          "default": 80,
          "description": "测试覆盖率阈值 (%)"
        },
        "complexity": {
          "type": "number",
          "default": 15,
          "description": "代码复杂度阈值"
        },
        "typeErrors": {
          "type": "number",
          "default": 0,
          "description": "类型错误数量阈值"
        },
        "lintErrors": {
          "type": "number",
          "default": 0,
          "description": "Lint 错误数量阈值"
        }
      }
    },
    "commands": {
      "type": "object",
      "required": ["test"],
      "properties": {
        "install": {
          "type": "string",
          "description": "安装依赖命令"
        },
        "build": {
          "type": "string",
          "description": "构建命令"
        },
        "test": {
          "type": "string",
          "description": "单元测试命令"
        },
        "test:e2e": {
          "type": "string",
          "description": "E2E 测试命令"
        },
        "lint": {
          "type": "string",
          "description": "代码检查命令"
        },
        "typecheck": {
          "type": "string",
          "description": "类型检查命令"
        },
        "coverage": {
          "type": "string",
          "description": "覆盖率报告命令"
        }
      }
    },
    "testFilePattern": {
      "type": "object",
      "properties": {
        "suffix": {
          "type": "string",
          "description": "测试文件后缀"
        },
        "pattern": {
          "type": "string",
          "description": "测试文件匹配模式"
        }
      }
    }
  }
}
```

---

## 配置验证逻辑

### 验证规则

```python
class ProjectConfigValidator:
    """项目配置验证器"""

    # 必填字段
    REQUIRED_FIELDS = ["language", "paths", "commands"]

    # 字段类型校验
    FIELD_TYPES = {
        "language": str,
        "framework": str,
        "runtime": str,
        "paths": dict,
        "tools": dict,
        "gates": dict,
        "commands": dict,
        "testFilePattern": dict
    }

    # 语言枚举值
    VALID_LANGUAGES = [
        "typescript", "javascript", "python", "go",
        "java", "rust", "csharp", "php", "ruby"
    ]

    def validate(self, config: dict) -> ValidationResult:
        """验证配置文件"""
        errors = []
        warnings = []

        # 1. 检查必填字段
        for field in self.REQUIRED_FIELDS:
            if field not in config:
                errors.append(f"缺少必填字段: {field}")

        # 2. 检查字段类型
        for field, expected_type in self.FIELD_TYPES.items():
            if field in config and not isinstance(config[field], expected_type):
                errors.append(
                    f"字段 '{field}' 类型错误: 期望 {expected_type.__name__}, "
                    f"实际 {type(config[field]).__name__}"
                )

        # 3. 检查 language 枚举值
        if "language" in config:
            if config["language"] not in self.VALID_LANGUAGES:
                errors.append(
                    f"无效的语言: {config['language']}, "
                    f"有效值: {', '.join(self.VALID_LANGUAGES)}"
                )

        # 4. 检查 paths 结构
        if "paths" in config:
            paths_errors = self._validate_paths(config["paths"])
            errors.extend(paths_errors)

        # 5. 检查 commands 结构
        if "commands" in config:
            commands_errors = self._validate_commands(config["commands"])
            errors.extend(commands_errors)

        # 6. 检查 gates 范围
        if "gates" in config:
            gates_warnings = self._validate_gates(config["gates"])
            warnings.extend(gates_warnings)

        # 7. 检查命令可执行性
        if "commands" in config:
            cmd_warnings = self._check_commands_executable(config["commands"])
            warnings.extend(cmd_warnings)

        return ValidationResult(
            valid=len(errors) == 0,
            errors=errors,
            warnings=warnings
        )

    def _validate_paths(self, paths: dict) -> list[str]:
        """验证 paths 结构"""
        errors = []

        if "source" not in paths:
            errors.append("paths.source 是必填字段")

        if "tests" in paths:
            if not isinstance(paths["tests"], dict):
                errors.append("paths.tests 应该是对象类型")

        return errors

    def _validate_commands(self, commands: dict) -> list[str]:
        """验证 commands 结构"""
        errors = []

        if "test" not in commands:
            errors.append("commands.test 是必填字段")

        return errors

    def _validate_gates(self, gates: dict) -> list[str]:
        """验证 gates 范围"""
        warnings = []

        if "coverage" in gates:
            if not (0 <= gates["coverage"] <= 100):
                warnings.append(f"gates.coverage 范围应在 0-100 之间: {gates['coverage']}")

        if "complexity" in gates:
            if gates["complexity"] < 1:
                warnings.append(f"gates.complexity 应该 >= 1: {gates['complexity']}")

        return warnings

    def _check_commands_executable(self, commands: dict) -> list[str]:
        """检查命令是否可执行 (警告级别)"""
        warnings = []

        for name, cmd in commands.items():
            # 检查命令是否包含占位符
            if "{" in cmd or "}" in cmd:
                warnings.append(f"命令 '{name}' 包含未解析的占位符: {cmd}")

        return warnings
```

### 验证结果格式

```python
@dataclass
class ValidationResult:
    """验证结果"""
    valid: bool
    errors: list[str]
    warnings: list[str]

    def to_dict(self) -> dict:
        return {
            "valid": self.valid,
            "errors": self.errors,
            "warnings": self.warnings,
            "errorCount": len(self.errors),
            "warningCount": len(self.warnings)
        }
```

---

## 默认值处理

### 默认值定义

```python
class ProjectConfigDefaults:
    """项目配置默认值"""

    # 按语言分组的默认值
    LANGUAGE_DEFAULTS = {
        "typescript": {
            "tools": {
                "packageManager": "npm",
                "testRunner": "vitest",
                "e2eRunner": "playwright",
                "linter": "eslint",
                "formatter": "prettier",
                "typeChecker": "tsc"
            },
            "testFilePattern": {
                "suffix": ".test.ts",
                "pattern": "**/*.test.ts"
            }
        },
        "javascript": {
            "tools": {
                "packageManager": "npm",
                "testRunner": "vitest",
                "e2eRunner": "playwright",
                "linter": "eslint",
                "formatter": "prettier"
            },
            "testFilePattern": {
                "suffix": ".test.js",
                "pattern": "**/*.test.js"
            }
        },
        "python": {
            "tools": {
                "packageManager": "pip",
                "testRunner": "pytest",
                "e2eRunner": "pytest",
                "linter": "ruff",
                "typeChecker": "mypy"
            },
            "testFilePattern": {
                "suffix": "_test.py",
                "pattern": "test_*.py"
            }
        },
        "go": {
            "tools": {
                "packageManager": "go mod",
                "testRunner": "go test",
                "e2eRunner": "go test",
                "linter": "golangci-lint"
            },
            "testFilePattern": {
                "suffix": "_test.go",
                "pattern": "*_test.go"
            }
        },
        "java": {
            "tools": {
                "packageManager": "maven",
                "testRunner": "mvn test",
                "e2eRunner": "mvn verify",
                "linter": "spotbugs"
            },
            "testFilePattern": {
                "suffix": "Test.java",
                "pattern": "*Test.java"
            }
        },
        "rust": {
            "tools": {
                "packageManager": "cargo",
                "testRunner": "cargo test",
                "e2eRunner": "cargo test",
                "linter": "clippy"
            },
            "testFilePattern": {
                "suffix": "mod tests",
                "pattern": "tests.rs"
            }
        },
        "csharp": {
            "tools": {
                "packageManager": "nuget",
                "testRunner": "dotnet test",
                "linter": "StyleCop"
            },
            "testFilePattern": {
                "suffix": "Tests.cs",
                "pattern": "*Tests.cs"
            }
        },
        "php": {
            "tools": {
                "packageManager": "composer",
                "testRunner": "phpunit",
                "linter": "PHP_CodeSniffer"
            },
            "testFilePattern": {
                "suffix": "Test.php",
                "pattern": "*Test.php"
            }
        },
        "ruby": {
            "tools": {
                "packageManager": "bundler",
                "testRunner": "rspec",
                "linter": "rubocop"
            },
            "testFilePattern": {
                "suffix": "_test.rb",
                "pattern": "*_test.rb"
            }
        }
    }

    # 通用默认值
    COMMON_DEFAULTS = {
        "gates": {
            "coverage": 80,
            "complexity": 15,
            "typeErrors": 0,
            "lintErrors": 0
        },
        "paths": {
            "source": "src",
            "tests": {
                "unit": "tests/unit",
                "integration": "tests/integration",
                "e2e": "tests/e2e"
            },
            "docs": "docs"
        }
    }

    @classmethod
    def merge_with_defaults(cls, config: dict) -> dict:
        """将用户配置与默认值合并"""
        language = config.get("language")
        if not language:
            raise ValueError("配置必须包含 language 字段")

        # 获取语言特定默认值
        lang_defaults = cls.LANGUAGE_DEFAULTS.get(language, {})

        # 从默认值开始
        merged = {
            **cls.COMMON_DEFAULTS,
            **lang_defaults
        }

        # 用用户配置覆盖
        for key in ["framework", "runtime", "paths", "tools", "gates", "commands", "testFilePattern"]:
            if key in config:
                if isinstance(config[key], dict) and key in merged:
                    # 深度合并字典
                    merged[key] = {**merged[key], **config[key]}
                else:
                    merged[key] = config[key]

        return merged
```

### 合并示例

```python
# 用户配置
user_config = {
    "language": "typescript",
    "framework": "react",
    "commands": {
        "test": "vitest run",
        "build": "npm run build"
    }
}

# 合并后
merged_config = ProjectConfigDefaults.merge_with_defaults(user_config)

# 结果:
{
    "language": "typescript",
    "framework": "react",
    "runtime": "node",  # 从语言推断
    "paths": {
        "source": "src",
        "tests": {
            "unit": "tests/unit",
            "integration": "tests/integration",
            "e2e": "tests/e2e"
        },
        "docs": "docs"
    },
    "tools": {
        "packageManager": "npm",
        "testRunner": "vitest",
        "e2eRunner": "playwright",
        "linter": "eslint",
        "formatter": "prettier",
        "typeChecker": "tsc"
    },
    "gates": {
        "coverage": 80,
        "complexity": 15,
        "typeErrors": 0,
        "lintErrors": 0
    },
    "commands": {
        "test": "vitest run",
        "build": "npm run build"
    },
    "testFilePattern": {
        "suffix": ".test.ts",
        "pattern": "**/*.test.ts"
    }
}
```

---

## 配置版本兼容性

### 版本检测

```python
class ConfigVersionManager:
    """配置版本管理"""

    CURRENT_VERSION = "1.0.0"
    COMPATIBLE_VERSIONS = ["1.0.0", "0.9.0", "0.8.0"]

    def check_compatibility(self, config: dict) -> CompatibilityResult:
        """检查配置版本兼容性"""
        version = config.get("$schema_version", "0.8.0")  # 默认旧版本

        if version == self.CURRENT_VERSION:
            return CompatibilityResult(compatible=True, migration_needed=False)

        if version in self.COMPATIBLE_VERSIONS:
            return CompatibilityResult(
                compatible=True,
                migration_needed=True,
                migration_script=f"migrate_{version}_to_{self.CURRENT_VERSION}"
            )

        return CompatibilityResult(
            compatible=False,
            migration_needed=False,
            error=f"不支持的配置版本: {version}"
        )

    def migrate(self, config: dict, from_version: str) -> dict:
        """迁移配置到当前版本"""
        migrated = config.copy()

        # 应用迁移链
        migrations = self._get_migration_chain(from_version)

        for migration in migrations:
            migrated = migration.apply(migrated)

        migrated["$schema_version"] = self.CURRENT_VERSION
        return migrated

    def _get_migration_chain(self, from_version: str) -> list[Migration]:
        """获取迁移链"""
        # 定义迁移步骤
        migrations = {
            "0.8.0": [
                Migration_0_8_0_to_0_9_0(),
                Migration_0_9_0_to_1_0_0()
            ],
            "0.9.0": [
                Migration_0_9_0_to_1_0_0()
            ]
        }
        return migrations.get(from_version, [])
```

### 迁移示例

```python
class Migration_0_9_0_to_1_0_0(Migration):
    """0.9.0 到 1.0.0 的迁移"""

    def apply(self, config: dict) -> dict:
        """应用迁移"""
        migrated = config.copy()

        # 1. 重命名字段
        if "testCoverage" in migrated.get("gates", {}):
            migrated["gates"]["coverage"] = migrated["gates"].pop("testCoverage")

        # 2. 添加新字段
        if "testFilePattern" not in migrated:
            migrated["testFilePattern"] = {
                "suffix": self._infer_suffix(migrated["language"]),
                "pattern": self._infer_pattern(migrated["language"])
            }

        # 3. 结构调整
        if "paths" in migrated and isinstance(migrated["paths"]["tests"], str):
            # 旧格式: tests: "tests/"
            # 新格式: tests: { unit: "tests/unit", ... }
            base = migrated["paths"]["tests"]
            migrated["paths"]["tests"] = {
                "unit": f"{base}/unit",
                "integration": f"{base}/integration",
                "e2e": f"{base}/e2e"
            }

        return migrated
```

---

## 语言默认值

| Language | 测试文件后缀 | 包管理器 | 安全扫描 | 类型检查 | Linter |
|----------|-------------|---------|---------|---------|--------|
| TypeScript | .test.ts | npm/yarn/pnpm | npm audit | tsc | eslint |
| JavaScript | .test.js | npm/yarn/pnpm | npm audit | - | eslint |
| Python | _test.py | pip/poetry | pip-audit, safety | mypy | ruff |
| Go | _test.go | go mod | govulncheck | - | golangci-lint |
| Java | *Test.java | maven/gradle | OWASP dependency-check | - | spotbugs |
| Rust | mod tests | cargo | cargo audit | - | clippy |
| C# | *Tests.cs | nuget | dotnet list package | - | StyleCop |
| PHP | *Test.php | composer | composer audit | - | PHP_CodeSniffer |
| Ruby | *_test.rb | bundler | bundle audit | - | rubocop |

---

## 示例配置

### TypeScript + React

```json
{
  "language": "typescript",
  "framework": "react",
  "runtime": "node",
  "paths": {
    "source": "src",
    "tests": {
      "unit": "tests/unit",
      "integration": "tests/integration",
      "e2e": "tests/e2e"
    },
    "docs": "docs"
  },
  "tools": {
    "packageManager": "npm",
    "testRunner": "vitest",
    "e2eRunner": "playwright",
    "linter": "eslint",
    "formatter": "prettier",
    "typeChecker": "tsc"
  },
  "gates": {
    "coverage": 80,
    "complexity": 15,
    "typeErrors": 0,
    "lintErrors": 0
  },
  "commands": {
    "install": "npm install",
    "build": "npm run build",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "lint": "eslint src/",
    "typecheck": "tsc --noEmit",
    "coverage": "vitest run --coverage"
  },
  "testFilePattern": {
    "suffix": ".test.ts",
    "pattern": "**/*.test.ts"
  }
}
```

### Python + FastAPI

```json
{
  "language": "python",
  "framework": "fastapi",
  "runtime": "python",
  "paths": {
    "source": "app",
    "tests": {
      "unit": "tests/unit",
      "integration": "tests/integration",
      "e2e": "tests/e2e"
    },
    "docs": "docs"
  },
  "tools": {
    "packageManager": "pip",
    "testRunner": "pytest",
    "e2eRunner": "pytest",
    "linter": "ruff",
    "typeChecker": "mypy"
  },
  "gates": {
    "coverage": 80,
    "complexity": 15,
    "lintErrors": 0
  },
  "commands": {
    "install": "pip install -r requirements.txt",
    "test": "pytest tests/unit/",
    "test:e2e": "pytest tests/e2e/",
    "lint": "ruff check app/",
    "typecheck": "mypy app/",
    "coverage": "pytest --cov=app tests/"
  },
  "testFilePattern": {
    "suffix": "_test.py",
    "pattern": "test_*.py"
  }
}
```

### Go + Gin

```json
{
  "language": "go",
  "framework": "gin",
  "runtime": "go",
  "paths": {
    "source": ".",
    "tests": {
      "unit": ".",
      "integration": "tests/integration",
      "e2e": "tests/e2e"
    },
    "docs": "docs"
  },
  "tools": {
    "packageManager": "go mod",
    "testRunner": "go test",
    "e2eRunner": "go test",
    "linter": "golangci-lint"
  },
  "gates": {
    "coverage": 80,
    "complexity": 15,
    "lintErrors": 0
  },
  "commands": {
    "test": "go test ./...",
    "test:e2e": "go test ./tests/e2e/...",
    "lint": "golangci-lint run",
    "coverage": "go test -cover ./..."
  },
  "testFilePattern": {
    "suffix": "_test.go",
    "pattern": "*_test.go"
  }
}
```