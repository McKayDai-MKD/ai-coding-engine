/**
 * Error 组件 - 错误显示
 *
 * 显示错误信息
 */

interface ErrorProps {
  message: string;
  onRetry?: () => void;
}

export function Error({ message, onRetry }: ErrorProps) {
  return (
    <div className="error" role="alert">
      <div className="error-icon">⚠️</div>
      <div className="error-message">{message}</div>
      {onRetry && (
        <button className="error-retry" onClick={onRetry}>
          重试
        </button>
      )}
    </div>
  );
}