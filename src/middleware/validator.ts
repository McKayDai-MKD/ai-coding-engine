/**
 * Input Validation 中间件
 *
 * 验证请求数据
 */

import { Request, Response, NextFunction } from 'express';

interface ValidationError {
  field: string;
  message: string;
}

interface ValidatorRule {
  field: string;
  source: 'body' | 'query' | 'params';
  rules: Rule[];
}

interface Rule {
  type: string;
  value?: unknown;
  message?: string;
}

/**
 * 验证器构建器
 */
class ValidatorBuilder {
  private field: string;
  private source: 'body' | 'query' | 'params';
  private rules: Rule[] = [];

  constructor(field: string, source: 'body' | 'query' | 'params') {
    this.field = field;
    this.source = source;
  }

  required(): this {
    this.rules.push({ type: 'required', message: `${this.field} is required` });
    return this;
  }

  optional(): this {
    this.rules.push({ type: 'optional' });
    return this;
  }

  isEmail(): this {
    this.rules.push({ type: 'email', message: `${this.field} must be a valid email` });
    return this;
  }

  isInt(): this {
    this.rules.push({ type: 'int', message: `${this.field} must be an integer` });
    return this;
  }

  isUUID(): this {
    this.rules.push({ type: 'uuid', message: `${this.field} must be a valid UUID` });
    return this;
  }

  maxLength(length: number): this {
    this.rules.push({ type: 'maxLength', value: length, message: `${this.field} must be at most ${length} characters` });
    return this;
  }

  build(): ValidatorRule {
    return {
      field: this.field,
      source: this.source,
      rules: this.rules,
    };
  }
}

/**
 * 创建 body 验证器
 */
export function body(field: string): ValidatorBuilder {
  return new ValidatorBuilder(field, 'body');
}

/**
 * 创建 query 验证器
 */
export function query(field: string): ValidatorBuilder {
  return new ValidatorBuilder(field, 'query');
}

/**
 * 创建 params 验证器
 */
export function params(field: string): ValidatorBuilder {
  return new ValidatorBuilder(field, 'params');
}

/**
 * 验证中间件
 */
export function validate(...validators: ValidatorBuilder[]) {
  const rules = validators.map(v => v.build());

  return (req: Request, res: Response, next: NextFunction) => {
    const errors: ValidationError[] = [];

    for (const rule of rules) {
      const value = req[rule.source]?.[rule.field];
      let isOptional = false;

      for (const r of rule.rules) {
        if (r.type === 'optional') {
          isOptional = true;
          continue;
        }

        // 如果是可选且值为空，跳过验证
        if (isOptional && (value === undefined || value === null || value === '')) {
          continue;
        }

        // 执行验证
        const error = validateRule(rule.field, value, r);
        if (error) {
          errors.push(error);
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    next();
  };
}

/**
 * 验证单个规则
 */
function validateRule(field: string, value: unknown, rule: Rule): ValidationError | null {
  switch (rule.type) {
    case 'required':
      if (value === undefined || value === null || value === '') {
        return { field, message: rule.message || `${field} is required` };
      }
      break;

    case 'email':
      if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
        return { field, message: rule.message || `${field} must be a valid email` };
      }
      break;

    case 'int':
      if (value && !/^\d+$/.test(String(value))) {
        return { field, message: rule.message || `${field} must be an integer` };
      }
      break;

    case 'uuid':
      if (value && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value))) {
        return { field, message: rule.message || `${field} must be a valid UUID` };
      }
      break;

    case 'maxLength':
      if (value && String(value).length > (rule.value as number)) {
        return { field, message: rule.message || `${field} must be at most ${rule.value} characters` };
      }
      break;
  }

  return null;
}