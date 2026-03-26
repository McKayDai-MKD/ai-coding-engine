/**
 * NewRequest 组件 - 新建需求页面
 *
 * 用户输入开发需求，创建任务
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './NewRequest.css';

type Priority = 'high' | 'medium' | 'low';
type TaskType = 'domain' | 'fix' | 'techdebt' | 'review';

interface NewRequestProps {
  onSuccess?: (taskId: string) => void;
}

export function NewRequest({ onSuccess }: NewRequestProps) {
  const navigate = useNavigate();
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [type, setType] = useState<TaskType>('domain');
  const [tags, setTags] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isValid = description.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isValid || loading) return;

    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: description.slice(0, 50) + (description.length > 50 ? '...' : ''),
          description,
          priority: priority === 'high' ? 1 : priority === 'medium' ? 2 : 3,
          type,
          tags: tags.split(',').map(t => t.trim()).filter(Boolean),
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setMessage({ type: 'success', text: `任务创建成功！ID: ${data.data.id}` });
        setDescription('');
        setTags('');

        if (onSuccess) {
          onSuccess(data.data.id);
        } else {
          // 导航到任务详情页
          setTimeout(() => navigate(`/tasks/${data.data.id}`), 1500);
        }
      } else {
        setMessage({ type: 'error', text: data.error?.message || '创建失败，请重试' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: '网络错误，请检查连接' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setDescription('');
    setPriority('medium');
    setType('domain');
    setTags('');
    setMessage(null);
  };

  return (
    <div className="new-request">
      <h2 className="new-request__title">新建开发需求</h2>

      <form onSubmit={handleSubmit} className="new-request__form">
        <div className="form-group">
          <label htmlFor="description" className="form-label">
            需求描述 <span className="required">*</span>
          </label>
          <textarea
            id="description"
            className="form-textarea"
            placeholder="请描述您想要实现的功能、修复的问题或改进的内容..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={6}
          />
          <span className="form-hint">{description.length} 字符</span>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="priority" className="form-label">
              优先级
            </label>
            <select
              id="priority"
              className="form-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              <option value="high">高</option>
              <option value="medium">中</option>
              <option value="low">低</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="type" className="form-label">
              类型
            </label>
            <select
              id="type"
              className="form-select"
              value={type}
              onChange={(e) => setType(e.target.value as TaskType)}
            >
              <option value="domain">功能开发</option>
              <option value="fix">问题修复</option>
              <option value="techdebt">技术债务</option>
              <option value="review">代码审查</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="tags" className="form-label">
            标签 <span className="optional">(可选)</span>
          </label>
          <input
            id="tags"
            type="text"
            className="form-input"
            placeholder="前端, 后端, API (用逗号分隔)"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </div>

        {message && (
          <div className={`form-message form-message--${message.type}`}>
            {message.text}
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={handleCancel}
          >
            取消
          </button>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={!isValid || loading}
          >
            {loading ? '创建中...' : '创建任务'}
          </button>
        </div>
      </form>
    </div>
  );
}