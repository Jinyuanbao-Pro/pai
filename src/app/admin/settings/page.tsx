
'use client';

import { useState, useEffect } from 'react';

export default function SettingsPage() {
  const [settings, setSettings] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((res) => res.json())
      .then((data) => {
        setSettings(data);
        setLoading(false);
      });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      alert('保存成功');
    } catch (error) {
      alert('保存失敗');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center">載入中...</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-8 text-gray-800">全域配置</h1>

      <div className="bg-white shadow-md rounded-lg p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4 text-gray-700 border-b pb-2">OSS 設置</h2>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <div className="font-medium text-gray-800">訪問網路設置</div>
              <div className="text-sm text-gray-500">切換 OSS 使用內網或外網 Endpoint</div>
            </div>
            <div className="flex bg-gray-200 rounded-lg p-1">
              <button
                onClick={() => setSettings({ ...settings, oss_endpoint_type: 'external' })}
                className={`px-4 py-2 rounded-md text-sm transition-all ${
                  settings.oss_endpoint_type === 'external' ? 'bg-white shadow-sm text-blue-600 font-bold' : 'text-gray-500'
                }`}
              >
                外網
              </button>
              <button
                onClick={() => setSettings({ ...settings, oss_endpoint_type: 'internal' })}
                className={`px-4 py-2 rounded-md text-sm transition-all ${
                  settings.oss_endpoint_type === 'internal' ? 'bg-white shadow-sm text-blue-600 font-bold' : 'text-gray-500'
                }`}
              >
                內網
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-blue-300 transition-colors"
        >
          {saving ? '保存中...' : '保存配置'}
        </button>
      </div>
    </div>
  );
}
