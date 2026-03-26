/**
 * Human Action Discard and Defer API Tests
 */

import request from 'supertest';
import express from 'express';
import { createApiRouter } from '../../src/api/routes';

// Mock the Database
jest.mock('../../src/db/database');

const app = express();
app.use(express.json());
app.use('/api', createApiRouter());

describe('Human Action Discard and Defer API', () => {
  describe('POST /api/human-actions/:id/discard', () => {
    it('应该废弃任务并关闭介入请求', async () => {
      const response = await request(app)
        .post('/api/human-actions/ACTION-TEST/discard')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.message).toBe('任务已废弃');
    });

    it('不存在的介入请求返回 404', async () => {
      const response = await request(app)
        .post('/api/human-actions/NON-EXISTENT/discard')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('POST /api/human-actions/:id/defer', () => {
    it('应该成功延后处理', async () => {
      const response = await request(app)
        .post('/api/human-actions/ACTION-TEST/defer')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.message).toBe('已延后处理');
    });

    it('不存在的介入请求返回 404', async () => {
      const response = await request(app)
        .post('/api/human-actions/NON-EXISTENT/defer')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });
});