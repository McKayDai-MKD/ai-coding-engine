/**
 * Settings 组件 - 设置页面
 *
 * 显示和管理应用设置
 */

import { useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

export function Settings() {
  const [apiUrl, setApiUrl] = useLocalStorage('apiUrl', '/api');
  const [wsUrl, setWsUrl] = useLocalStorage('wsUrl', 'ws://192.168.1.231:4000');
  const [localApiUrl, setLocalApiUrl] = useState(apiUrl);
  const [localWsUrl, setLocalWsUrl] = useState(wsUrl);

  const handleSave = () => {
    setApiUrl(localApiUrl);
    setWsUrl(localWsUrl);
  };

  return (
    <div className="settings">
      <h2>Settings</h2>

      <div className="settings-form">
        <div className="form-group">
          <label htmlFor="apiUrl">API URL</label>
          <input
            id="apiUrl"
            type="text"
            value={localApiUrl}
            onChange={(e) => setLocalApiUrl(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="wsUrl">WebSocket URL</label>
          <input
            id="wsUrl"
            type="text"
            value={localWsUrl}
            onChange={(e) => setLocalWsUrl(e.target.value)}
          />
        </div>

        <button className="save-button" onClick={handleSave}>
          保存
        </button>
      </div>
    </div>
  );
}