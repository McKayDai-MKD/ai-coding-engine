/**
 * Loading 组件 - 加载指示器
 *
 * 显示加载状态
 */

interface LoadingProps {
  text?: string;
}

export function Loading({ text = 'Loading...' }: LoadingProps) {
  return (
    <div className="loading" role="status">
      <div className="loading-spinner"></div>
      <span className="loading-text">{text}</span>
    </div>
  );
}