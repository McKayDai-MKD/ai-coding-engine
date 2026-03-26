/**
 * HumanAction - Task Relationship Tests
 *
 * 测试 HumanAction 和 Task 的关系约束
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';

// Mock the Database
jest.mock('../../src/db/database');

const app = express();
app.use(express.json());
app.use('/api', createApiRouter());

describe('HumanAction - Task Relationship', () => {
  describe('一对一约束', () => {
    it('一个 blocked 任务应该只有一个 pending 的 HumanAction', async () => {
      // 创建任务
      const taskRes = await request(app)
        .post('/api/tasks')
        .send({ name: '测试任务', description: '可能需要实现' });

      const taskId = taskRes.body.data.id;

      // 创建第一个 HumanAction
      const action1Res = await request(app)
        .post('/api/human-actions')
        .send({
          taskId,
          type: 'clarification',
          title: '需要澄清',
        });

      expect(action1Res.body.success).toBe(true);

      // 尝试创建第二个 HumanAction（同一个任务的）
      const action2Res = await request(app)
        .post('/api/human-actions')
        .send({
          taskId,
          type: 'clarification',
          title: '第二个澄清',
        });

      // 应该返回已存在的 Action，而不是创建新的
      expect(action2Res.body.data.id).toBe(action1Res.body.data.id);
    });

    it('查询任务列表时，每个 blocked 任务只返回一个 HumanAction', async () => {
      const res = await request(app).get('/api/human-actions');

      const actions = res.body.data.actions;
      const taskIds = actions.map((a: any) => a.taskId);

      // 每个 taskId 应该只出现一次
      const uniqueTaskIds = [...new Set(taskIds)];
      expect(taskIds.length).toBe(uniqueTaskIds.length);
    });

    it('统计数量：blocked 任务数应等于 pending HumanAction 数', async () => {
      const tasksRes = await request(app).get('/api/tasks?status=blocked');
      const actionsRes = await request(app).get('/api/human-actions?status=pending');

      const blockedCount = tasksRes.body.data.tasks.filter(
        (t: any) => t.status === 'blocked'
      ).length;
      const pendingActionCount = actionsRes.body.data.actions.filter(
        (a: any) => a.status === 'pending'
      ).length;

      // 数量应该相等
      expect(pendingActionCount).toBe(blockedCount);
    });
  });

  describe('状态同步', () => {
    it('响应 HumanAction 后，任务状态应变为 pending', async () => {
      // 创建任务并获取 action
      const taskRes = await request(app)
        .post('/api/tasks')
        .send({ name: '测试', description: '可能' });

      const taskId = taskRes.body.data.id;

      // 等待 action 创建
      const actionsRes = await request(app).get('/api/human-actions');
      const action = actionsRes.body.data.actions.find(
        (a: any) => a.taskId === taskId
      );

      // 响应 action
      await request(app)
        .post(`/api/human-actions/${action.id}/respond`)
        .send({
          responseType: 'clarification',
          inputValue: '请实现完整的登录功能',
        });

      // 检查任务状态
      const taskAfterRes = await request(app).get(`/api/tasks/${taskId}`);
      expect(taskAfterRes.body.data.status).not.toBe('blocked');
    });

    it('废弃 HumanAction 后，任务状态应变为 cancelled', async () => {
      const actionsRes = await request(app).get('/api/human-actions?status=pending');
      const action = actionsRes.body.data.actions[0];

      if (!action) {
        return; // 没有待处理的 action
      }

      await request(app)
        .post(`/api/human-actions/${action.id}/discard`);

      const taskRes = await request(app).get(`/api/tasks/${action.taskId}`);
      expect(taskRes.body.data.status).toBe('cancelled');
    });
  });
});