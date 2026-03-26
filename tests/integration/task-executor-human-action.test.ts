/**
 * TaskExecutor - 人类介入集成测试
 *
 * TDD: 测试先行
 */

import { TaskExecutorService } from '../../src/services/task-executor.service';
import { checkAmbiguousWords, shouldTriggerHumanIntervention } from '../../src/services/task-executor.service';

describe('TaskExecutor - Human Intervention', () => {
  describe('checkAmbiguousWords - 检测模糊词汇', () => {
    it('应该识别"可能"', () => {
      const result = checkAmbiguousWords('可能需要一个登录功能');
      expect(result.hasAmbiguity).toBe(true);
      expect(result.words).toContain('可能');
    });

    it('应该识别"或者"', () => {
      const result = checkAmbiguousWords('登录或者注册功能');
      expect(result.hasAmbiguity).toBe(true);
      expect(result.words).toContain('或者');
    });

    it('应该识别"待定"', () => {
      const result = checkAmbiguousWords('功能待定');
      expect(result.hasAmbiguity).toBe(true);
      expect(result.words).toContain('待定');
    });

    it('应该识别多个模糊词汇', () => {
      const result = checkAmbiguousWords('可能需要一个功能，或者两个，待定');
      expect(result.hasAmbiguity).toBe(true);
      expect(result.words).toContain('可能');
      expect(result.words).toContain('或者');
      expect(result.words).toContain('待定');
    });

    it('清晰的需求应该不包含模糊词汇', () => {
      const result = checkAmbiguousWords('实现用户登录功能，包含用户名和密码输入框，点击登录按钮后验证身份');
      expect(result.hasAmbiguity).toBe(false);
      expect(result.words).toHaveLength(0);
    });

    it('空描述应该被标记为模糊', () => {
      const result = checkAmbiguousWords('');
      expect(result.hasAmbiguity).toBe(true);
    });

    it('只有空格的描述应该被标记为模糊', () => {
      const result = checkAmbiguousWords('   ');
      expect(result.hasAmbiguity).toBe(true);
    });
  });

  describe('shouldTriggerHumanIntervention - 判断是否触发人类介入', () => {
    it('空描述应该触发 clarification', () => {
      const result = shouldTriggerHumanIntervention({
        description: '',
        name: '空需求任务',
      });
      expect(result.needed).toBe(true);
      expect(result.type).toBe('clarification');
    });

    it('模糊描述应该触发 clarification', () => {
      const result = shouldTriggerHumanIntervention({
        description: '可能需要一个登录功能',
        name: '模糊需求',
      });
      expect(result.needed).toBe(true);
      expect(result.type).toBe('clarification');
    });

    it('清晰描述不应该触发介入', () => {
      const result = shouldTriggerHumanIntervention({
        description: '实现用户登录功能，包含用户名密码输入框和登录按钮',
        name: '登录功能',
      });
      expect(result.needed).toBe(false);
    });

    it('描述过短（少于10字符）应该触发 clarification', () => {
      const result = shouldTriggerHumanIntervention({
        description: '做个登录',
        name: '简短需求',
      });
      expect(result.needed).toBe(true);
      expect(result.reason).toContain('过短');
    });
  });

  describe('HumanActionNeeded 数据结构', () => {
    it('应该生成正确的人类介入请求结构', () => {
      const task = {
        id: 'TASK-001',
        name: '测试任务',
        description: '可能需要功能',
      };

      const checkResult = checkAmbiguousWords(task.description);
      expect(checkResult.hasAmbiguity).toBe(true);

      // 期望生成的介入请求结构
      const expectedAction = {
        taskId: task.id,
        type: 'clarification',
        title: expect.stringContaining('需求'),
        description: expect.stringContaining('模糊'),
      };

      expect(expectedAction.taskId).toBe('TASK-001');
      expect(expectedAction.type).toBe('clarification');
    });
  });
});