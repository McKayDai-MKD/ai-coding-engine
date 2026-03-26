/**
 * HumanActionModal - 人类介入响应弹窗
 *
 * 用于响应对话请求
 */

import { useState } from 'react';

interface HumanActionOption {
  id: string;
  label: string;
  description?: string;
  pros?: string[];
  cons?: string[];
}

interface HumanAction {
  id: string;
  type: 'clarification' | 'choice' | 'input' | 'resource' | 'decision' | 'fix_failed';
  title: string;
  description?: string;
  options?: HumanActionOption[];
  status: string;
  taskName?: string | null;
  taskDescription?: string | null;
}

interface HumanActionModalProps {
  action: HumanAction;
  onSubmit: (response: {
    responseType: string;
    selectedOption?: string;
    inputValue?: string;
    resourceValue?: string;
    notes?: string;
  }) => void;
  onCancel: () => void;
  onDiscard: (actionId: string) => void;
  onDefer: (actionId: string) => void;
}

export function HumanActionModal({ action, onSubmit, onCancel, onDiscard, onDefer }: HumanActionModalProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');

  const handleSubmit = () => {
    if (action.type === 'choice' && selectedOption) {
      onSubmit({ responseType: 'choice', selectedOption });
    } else if ((action.type === 'input' || action.type === 'clarification') && inputValue) {
      onSubmit({ responseType: action.type, inputValue });
    } else if (action.type === 'resource' && inputValue) {
      onSubmit({ responseType: 'resource', resourceValue: inputValue });
    }
  };

  const isSubmitDisabled = () => {
    if (action.type === 'choice') return !selectedOption;
    if (['input', 'clarification', 'resource'].includes(action.type)) return !inputValue;
    return false;
  };

  const renderContent = () => {
    switch (action.type) {
      case 'choice':
        return (
          <div className="choice-options">
            {action.options?.map((option) => (
              <div
                key={option.id}
                className={`choice-option ${selectedOption === option.id ? 'selected' : ''}`}
                onClick={() => setSelectedOption(option.id)}
              >
                <div className="option-label">{option.label}</div>
                {option.description && (
                  <div className="option-description">{option.description}</div>
                )}
                {(option.pros || option.cons) && (
                  <div className="option-pros-cons">
                    {option.pros && option.pros.length > 0 && (
                      <div className="option-pros">
                        <span className="pros-label">优点:</span>
                        <ul>
                          {option.pros.map((pro, index) => (
                            <li key={index}>{pro}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {option.cons && option.cons.length > 0 && (
                      <div className="option-cons">
                        <span className="cons-label">缺点:</span>
                        <ul>
                          {option.cons.map((con, index) => (
                            <li key={index}>{con}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        );

      case 'input':
      case 'clarification':
      case 'resource':
        return (
          <textarea
            className="input-field"
            placeholder="请输入..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            rows={4}
          />
        );

      case 'fix_failed':
        return (
          <div className="error-details">
            <p>{action.description}</p>
            <textarea
              className="input-field"
              placeholder="请输入您的处理建议（可选）..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              rows={3}
            />
          </div>
        );

      default:
        return <p>{action.description}</p>;
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2 className="modal-title">{action.title}</h2>

        {/* 显示原始需求 */}
        {action.taskName && (
          <div className="task-info">
            <div className="task-info-label">关联任务：</div>
            <div className="task-info-name">{action.taskName}</div>
          </div>
        )}
        {action.taskDescription && (
          <div className="task-info">
            <div className="task-info-label">原始需求：</div>
            <div className="task-info-description">{action.taskDescription}</div>
          </div>
        )}

        {action.description && action.type !== 'fix_failed' && (
          <p className="modal-description">{action.description}</p>
        )}
        <div className="modal-body">
          {renderContent()}
        </div>
        <div className="modal-actions">
          <button className="btn btn-danger" onClick={() => onDiscard(action.id)}>
            废弃任务
          </button>
          <button className="btn btn-warning" onClick={() => onDefer(action.id)}>
            延后处理
          </button>
          <button className="btn btn-secondary" onClick={onCancel}>
            取消
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={isSubmitDisabled()}
          >
            提交
          </button>
        </div>
      </div>
    </div>
  );
}