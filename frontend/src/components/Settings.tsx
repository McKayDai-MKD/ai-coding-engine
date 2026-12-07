/**
 * Settings 组件 - 设置页面
 *
 * 显示和管理应用设置
 */

import { useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

export function Settings() {
  const [apiUrl, setApiUrl] = useLocalStorage('apiUrl', '/api');
  const defaultWsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`;
  const [wsUrl, setWsUrl] = useLocalStorage('wsUrl', defaultWsUrl);
  const [localApiUrl, setLocalApiUrl] = useState(apiUrl);
  const [localWsUrl, setLocalWsUrl] = useState(wsUrl);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setApiUrl(localApiUrl);
    setWsUrl(localWsUrl);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    setLocalApiUrl('/api');
    setLocalWsUrl(defaultWsUrl);
  };

  return (
    <div className="settings-container">
      <div className="settings-header">
        <h2>系统设置</h2>
        <p className="settings-description">配置 API 和 WebSocket 连接地址</p>
      </div>

      <div className="settings-card">
        <h3 className="settings-card-title">连接配置</h3>

        <div className="form-group">
          <label htmlFor="apiUrl">
            <span className="label-text">API 地址</span>
            <span className="label-hint">后端 API 服务地址</span>
          </label>
          <input
            id="apiUrl"
            type="text"
            className="form-input"
            value={localApiUrl}
            onChange={(e) => setLocalApiUrl(e.target.value)}
            placeholder="/api"
          />
        </div>

        <div className="form-group">
          <label htmlFor="wsUrl">
            <span className="label-text">WebSocket 地址</span>
            <span className="label-hint">实时日志推送地址</span>
          </label>
          <input
            id="wsUrl"
            type="text"
            className="form-input"
            value={localWsUrl}
            onChange={(e) => setLocalWsUrl(e.target.value)}
            placeholder={defaultWsUrl}
          />
        </div>

        <div className="form-actions">
          <button className="btn btn-secondary" onClick={handleReset}>
            恢复默认
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            {saved ? '✓ 已保存' : '保存设置'}
          </button>
        </div>
      </div>

      <div className="settings-card">
        <h3 className="settings-card-title">关于</h3>
        <div className="about-info">
          <div className="about-row">
            <span className="about-label">版本</span>
            <span className="about-value">1.0.0</span>
          </div>
          <div className="about-row">
            <span className="about-label">项目</span>
            <span className="about-value">AI Coding Engineering System</span>
          </div>
          <div className="about-row">
            <span className="about-label">技术栈</span>
            <span className="about-value">Node.js + React + MySQL</span>
          </div>
        </div>
      </div>
    </div>
  );
}