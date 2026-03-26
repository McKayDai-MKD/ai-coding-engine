/**
 * HumanActionService - 人类介入服务
 *
 * 处理人类介入请求的业务逻辑
 */

import { HumanActionRepository, HumanActionEntity, HumanActionType } from '../db/repositories/human-action.repository';
import { TaskRepository } from '../db/repositories/task.repository';
import { SessionRepository } from '../db/repositories/session.repository';
import { createLogger } from '../utils/logger';
import { Status } from '../types';

const logger = createLogger('human-action-service');

/**
 * 有效的人类介入类型
 */
const VALID_ACTION_TYPES: HumanActionType[] = [
  'choice',
  'input',
  'resource',
  'decision',
  'clarification',
  'fix_failed',
];

/**
 * 创建介入请求参数
 */
export interface CreateActionParams {
  taskId?: string;
  domainId?: string;
  type: HumanActionType;
  title: string;
  description?: string;
  options?: Array<{ id: string; label: string; description?: string }>;
  defaultOption?: string;
}

/**
 * 响应参数
 */
export interface RespondParams {
  responseType: 'choice' | 'input' | 'resource' | 'decision' | 'clarification';
  selectedOption?: string;
  inputValue?: string;
  resourceValue?: string;
  notes?: string;
}

/**
 * 响应结果
 */
export interface RespondResult {
  success: boolean;
  action: HumanActionEntity;
  nextStep: 'continue' | 'block' | 'retry';
  message: string;
}

/**
 * HumanActionService
 */
export class HumanActionService {
  private actionRepo: HumanActionRepository;
  private taskRepo: TaskRepository;
  private sessionRepo: SessionRepository;

  constructor(
    actionRepo: HumanActionRepository,
    taskRepo: TaskRepository,
    sessionRepo: SessionRepository
  ) {
    this.actionRepo = actionRepo;
    this.taskRepo = taskRepo;
    this.sessionRepo = sessionRepo;
  }

  /**
   * 创建人类介入请求
   *
   * 一对一约束：一个任务在同一时间只能有一个 pending 状态的 HumanAction
   */
  async createAction(params: CreateActionParams): Promise<HumanActionEntity> {
    // 验证类型
    if (!VALID_ACTION_TYPES.includes(params.type)) {
      throw new Error(`无效的人类介入类型: ${params.type}`);
    }

    // 一对一约束：检查是否已存在该任务的 pending action
    if (params.taskId) {
      const existingActions = await this.actionRepo.findByTaskId(params.taskId);
      const pendingAction = existingActions.find(a => a.status === 'pending');

      if (pendingAction) {
        logger.info('Returning existing pending action', {
          actionId: pendingAction.id,
          taskId: params.taskId,
        });
        return pendingAction;
      }
    }

    logger.info('Creating human action', {
      type: params.type,
      taskId: params.taskId,
      title: params.title,
    });

    const action = await this.actionRepo.create(params);

    logger.info('Human action created', { actionId: action.id });

    return action;
  }

  /**
   * 获取所有待处理的介入请求
   */
  async getPendingActions(): Promise<HumanActionEntity[]> {
    return this.actionRepo.findPending();
  }

  /**
   * 根据ID获取介入请求
   */
  async getActionById(id: string): Promise<HumanActionEntity | null> {
    return this.actionRepo.findById(id);
  }

  /**
   * 获取任务相关的介入请求
   */
  async getActionsByTaskId(taskId: string): Promise<HumanActionEntity[]> {
    return this.actionRepo.findByTaskId(taskId);
  }

  /**
   * 响应介入请求
   */
  async respond(actionId: string, params: RespondParams): Promise<RespondResult> {
    // 获取原始请求
    const action = await this.actionRepo.findById(actionId);

    if (!action) {
      throw new Error('介入请求不存在');
    }

    if (action.status !== 'pending') {
      throw new Error('该介入请求已经被响应');
    }

    // 确定响应值
    let responseValue = '';
    switch (params.responseType) {
      case 'choice':
        responseValue = params.selectedOption || '';
        break;
      case 'input':
      case 'clarification':
        responseValue = params.inputValue || '';
        break;
      case 'resource':
        responseValue = params.resourceValue || '';
        break;
      default:
        responseValue = params.inputValue || '';
    }

    // 更新介入请求状态
    const updatedAction = await this.actionRepo.respond(actionId, {
      responseType: params.responseType,
      responseValue,
      notes: params.notes,
    });

    if (!updatedAction) {
      throw new Error('更新介入请求失败');
    }

    logger.info('Human action responded', {
      actionId,
      responseType: params.responseType,
    });

    // 如果是 clarification 类型，更新任务描述
    let nextStep: 'continue' | 'block' | 'retry' = 'continue';
    let message = '响应已记录';

    if (params.responseType === 'clarification' && action.taskId) {
      // 获取当前任务信息
      const task = await this.taskRepo.findById(action.taskId);
      if (task) {
        // 用用户澄清内容替换原始描述（不再追加）
        // 这样可以避免原始模糊词汇再次触发澄清
        await this.taskRepo.update(action.taskId, {
          status: Status.PENDING,
          description: responseValue,
        });
      } else {
        // 仅更新状态
        await this.taskRepo.update(action.taskId, { status: Status.PENDING });
      }

      // 创建会话记录
      await this.sessionRepo.createSession({
        agentType: 'human',
        taskId: action.taskId,
        phase: 'clarification',
        message: `用户澄清: ${responseValue}`,
      });

      message = '澄清信息已记录，任务将继续执行';
      nextStep = 'continue';
    }

    return {
      success: true,
      action: updatedAction,
      nextStep,
      message,
    };
  }

  /**
   * 过期介入请求
   */
  async expire(actionId: string): Promise<HumanActionEntity | null> {
    const action = await this.actionRepo.findById(actionId);

    if (!action) {
      return null;
    }

    if (action.status !== 'pending') {
      return action;
    }

    const updatedAction = await this.actionRepo.respond(actionId, {
      responseType: 'system',
      responseValue: 'expired',
    });

    logger.info('Human action expired', { actionId });

    return updatedAction;
  }
}

/**
 * 创建服务实例
 */
export function createHumanActionService(
  actionRepo: HumanActionRepository,
  taskRepo: TaskRepository,
  sessionRepo: SessionRepository
): HumanActionService {
  return new HumanActionService(actionRepo, taskRepo, sessionRepo);
}