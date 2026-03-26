/**
 * HumanActionBanner - 人类介入提示横幅
 *
 * 在页面顶部显示待处理的人类介入请求
 */

interface HumanActionBannerProps {
  count: number;
  onClick: () => void;
}

export function HumanActionBanner({ count, onClick }: HumanActionBannerProps) {
  if (count === 0) return null;

  return (
    <div className="human-action-banner" onClick={onClick}>
      <span className="banner-icon">⚠️</span>
      <span className="banner-text">
        有 {count} 个任务需要您的介入
      </span>
      <button className="banner-action">查看详情</button>
    </div>
  );
}