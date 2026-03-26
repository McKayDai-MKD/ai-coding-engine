/**
 * useHumanAction - 人类介入管理 Hook
 *
 * 获取和管理人类介入请求
 */

import { useState, useEffect, useCallback } from 'react';

interface HumanActionOption {
  id: string;
  label: string;
  description?: string;
}

interface HumanAction {
  id: string;
  taskId: string | null;
  type: 'clarification' | 'choice' | 'input' | 'resource' | 'decision' | 'fix_failed';
  title: string;
  description?: string;
  options?: HumanActionOption[];
  status: 'pending' | 'responded' | 'expired';
  taskName?: string | null;
  taskDescription?: string | null;
}

interface UseHumanActionResult {
  actions: HumanAction[];
  pendingCount: number;
  loading: boolean;
  error: string | null;
  currentAction: HumanAction | null;
  showBanner: boolean;
  showModal: boolean;
  openModal: (action?: HumanAction) => void;
  openModalById: (actionId: string) => void;
  closeModal: () => void;
  respond: (actionId: string, response: {
    responseType: string;
    selectedOption?: string;
    inputValue?: string;
    resourceValue?: string;
    notes?: string;
  }) => Promise<boolean>;
  discard: (actionId: string) => Promise<boolean>;
  defer: (actionId: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}

export function useHumanAction(): UseHumanActionResult {
  const [actions, setActions] = useState<HumanAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [currentAction, setCurrentAction] = useState<HumanAction | null>(null);

  const pendingActions = actions.filter(a => a.status === 'pending');
  const pendingCount = pendingActions.length;
  const showBanner = pendingCount > 0;

  const fetchActions = useCallback(async () => {
    try {
      const response = await fetch('/api/human-actions');
      const data = await response.json();

      if (data.success) {
        // 转换 API 响应格式到前端格式
        const actions = (data.data.actions || []).map((a: any) => ({
          ...a,
          description: a.description ?? undefined,
          options: a.options ?? undefined,
        }));
        setActions(actions);
        setError(null);
      } else {
        setError(data.error?.message || '获取介入请求失败');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '网络错误');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActions();
    // 每30秒刷新一次
    const interval = setInterval(fetchActions, 30000);
    return () => clearInterval(interval);
  }, [fetchActions]);

  const openModal = useCallback((action?: HumanAction) => {
    if (action) {
      setCurrentAction(action);
    } else if (pendingActions.length > 0) {
      setCurrentAction(pendingActions[0]);
    }
    setShowModal(true);
  }, [pendingActions]);

  const openModalById = useCallback((actionId: string) => {
    const action = actions.find(a => a.id === actionId);
    if (action && action.status === 'pending') {
      setCurrentAction(action);
      setShowModal(true);
    } else if (pendingActions.length > 0) {
      setCurrentAction(pendingActions[0]);
      setShowModal(true);
    }
  }, [actions, pendingActions]);

  const closeModal = useCallback(() => {
    setShowModal(false);
  }, []);

  const respond = useCallback(async (actionId: string, response: {
    responseType: string;
    selectedOption?: string;
    inputValue?: string;
    resourceValue?: string;
    notes?: string;
  }) => {
    try {
      const res = await fetch(`/api/human-actions/${actionId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(response),
      });

      const data = await res.json();

      if (data.success) {
        // 刷新列表
        await fetchActions();
        closeModal();
        return true;
      } else {
        setError(data.error?.message || '响应失败');
        return false;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '网络错误');
      return false;
    }
  }, [fetchActions, closeModal]);

  const discard = useCallback(async (actionId: string) => {
    try {
      const res = await fetch(`/api/human-actions/${actionId}/discard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();

      if (data.success) {
        await fetchActions();
        closeModal();
        return true;
      } else {
        setError(data.error?.message || '废弃失败');
        return false;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '网络错误');
      return false;
    }
  }, [fetchActions, closeModal]);

  const defer = useCallback(async (actionId: string) => {
    try {
      const res = await fetch(`/api/human-actions/${actionId}/defer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();

      if (data.success) {
        await fetchActions();
        closeModal();
        return true;
      } else {
        setError(data.error?.message || '延后失败');
        return false;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '网络错误');
      return false;
    }
  }, [fetchActions, closeModal]);

  return {
    actions,
    pendingCount,
    loading,
    error,
    currentAction,
    showBanner,
    showModal,
    openModal,
    openModalById,
    closeModal,
    respond,
    discard,
    defer,
    refresh: fetchActions,
  };
}