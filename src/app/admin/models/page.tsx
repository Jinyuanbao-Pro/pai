'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface ModelParam {
  label: string;      // 參數標籤 (內部)，如 aspectRatio
  displayName: string; // 顯示名稱 (畫布)，如 比例
  type: 'select' | 'input' | 'switch'; // 類型
  options: string;    // 選項 (逗號分隔)，如 1:1, 16:9
  defaultValue: string; // 默認值
  visible: boolean;   // 是否可見
}

interface ErrorMapping {
  original: string;    // 原始錯誤代碼/信息
  mapped: string;      // 映射後信息
  refund: boolean;     // 是否自動退還積分
}

interface ErrorHandling {
  generic: string;     // 通用錯誤提示
  mappings: ErrorMapping[];
}

interface Model {
  id: string;
  name: string;
  model_id: string;
  provider: string;
  type: 'text' | 'image' | 'video';
  api_url: string;
  api_key: string;
  points: number;
  is_enabled: boolean;
  config: ModelParam[];
  error_handling: ErrorHandling;
  created_at: string;
}

export default function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModel, setEditingModel] = useState<Model | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    model_id: '',
    provider: '',
    type: 'text' as 'text' | 'image' | 'video',
    api_url: '',
    api_key: '',
    points: 0,
    is_enabled: true,
    params: [] as ModelParam[],
    error_handling: { generic: '未知錯誤，可能內容涉及敏感，請檢查後重試。', mappings: [] } as ErrorHandling,
  });

  const fetchModels = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/models?page=${page}&search=${search}`);
      const data = await res.json();
      if (data.models) {
        setModels(data.models);
        setTotalPages(data.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch models', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, [page, search]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this model?')) return;
    try {
      const res = await fetch(`/api/admin/models/${id}`, { method: 'DELETE' });
      if (res.ok) fetchModels();
    } catch (error) {
      console.error('Failed to delete model', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingModel ? `/api/admin/models/${editingModel.id}` : '/api/admin/models';
      const method = editingModel ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ...formData, 
          config: formData.params,
          error_handling: formData.error_handling 
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setEditingModel(null);
        setFormData({ 
          name: '', 
          model_id: '', 
          provider: '', 
          type: 'text', 
          api_url: '', 
          api_key: '', 
          points: 0,
          is_enabled: true,
          params: [],
          error_handling: { generic: '未知錯誤，可能內容涉及敏感，請檢查後重試。', mappings: [] } 
        });
        fetchModels();
      } else {
        const error = await res.json();
        alert(error.error || 'Operation failed');
      }
    } catch (error) {
      console.error('Failed to save model', error);
    }
  };

  const openEditModal = (model: Model) => {
    setEditingModel(model);
    setFormData({
      name: model.name,
      model_id: model.model_id,
      provider: model.provider || '',
      type: model.type || 'text',
      api_url: model.api_url || '',
      api_key: model.api_key || '',
      points: model.points || 0,
      is_enabled: !!model.is_enabled,
      params: Array.isArray(model.config) ? model.config : [],
      error_handling: model.error_handling || { generic: '未知錯誤，可能內容涉及敏感，請檢查後重試。', mappings: [] },
    });
    setIsModalOpen(true);
  };

  const openCreateModal = () => {
    setEditingModel(null);
    setFormData({ 
      name: '', 
      model_id: '', 
      provider: '', 
      type: 'text', 
      api_url: '', 
      api_key: '', 
      points: 0,
      is_enabled: true,
      params: [],
      error_handling: { generic: '未知錯誤，可能內容涉及敏感，請檢查後重試。', mappings: [] }
    });
    setIsModalOpen(true);
  };

  const addParam = () => {
    setFormData({
      ...formData,
      params: [...formData.params, { label: '', displayName: '', type: 'select', options: '', defaultValue: '', visible: true }]
    });
  };

  const updateParam = (index: number, field: keyof ModelParam, value: any) => {
    const newParams = [...formData.params];
    newParams[index] = { ...newParams[index], [field]: value };
    setFormData({ ...formData, params: newParams });
  };

  const removeParam = (index: number) => {
    setFormData({
      ...formData,
      params: formData.params.filter((_, i) => i !== index)
    });
  };

  const addErrorMapping = () => {
    setFormData({
      ...formData,
      error_handling: {
        ...formData.error_handling,
        mappings: [...formData.error_handling.mappings, { original: '', mapped: '', refund: true }]
      }
    });
  };

  const updateErrorMapping = (index: number, field: keyof ErrorMapping, value: any) => {
    const newMappings = [...formData.error_handling.mappings];
    newMappings[index] = { ...newMappings[index], [field]: value };
    setFormData({
      ...formData,
      error_handling: { ...formData.error_handling, mappings: newMappings }
    });
  };

  const removeErrorMapping = (index: number) => {
    setFormData({
      ...formData,
      error_handling: {
        ...formData.error_handling,
        mappings: formData.error_handling.mappings.filter((_, i) => i !== index)
      }
    });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Model Management</h2>
        <button
          onClick={openCreateModal}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Add Model
        </button>
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Search models..."
          className="w-full p-2 border rounded"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Model ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Points</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Provider</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={7} className="text-center py-4">Loading...</td></tr>
            ) : models.map((model) => (
              <tr key={model.id}>
                <td className="px-6 py-4 whitespace-nowrap">{model.name}</td>
                <td className="px-6 py-4 whitespace-nowrap">{model.model_id}</td>
                <td className="px-6 py-4 whitespace-nowrap uppercase text-xs">{model.type}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-orange-600">{model.points}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${model.is_enabled ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {model.is_enabled ? 'ENABLED' : 'DISABLED'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{model.provider}</td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <Link href={`/admin/models/test/${model.id}`} className="text-green-600 hover:text-green-900 mr-4">Test</Link>
                  <button onClick={() => openEditModal(model)} className="text-indigo-600 hover:text-indigo-900 mr-4">Edit</button>
                  <button onClick={() => handleDelete(model.id)} className="text-red-600 hover:text-red-900">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-center items-center gap-2">
        <button
          disabled={page === 1}
          onClick={() => setPage(p => p - 1)}
          className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100"
        >
          Previous
        </button>
        
        {Array.from({ length: Math.min(10, totalPages) }, (_, i) => {
          const p = i + 1;
          return (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`px-3 py-1 border rounded ${page === p ? 'bg-blue-600 text-white' : 'hover:bg-gray-100'}`}
            >
              {p}
            </button>
          );
        })}

        <button
          disabled={page === totalPages}
          onClick={() => setPage(p => p + 1)}
          className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100"
        >
          Next
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-white p-6 rounded-lg w-[800px] my-8">
            <h3 className="text-lg font-bold mb-4">{editingModel ? 'Edit Model' : 'Add Model'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">Name</label>
                  <input
                    type="text"
                    required
                    className="w-full p-2 border rounded"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">Model ID (型號)</label>
                  <input
                    type="text"
                    required
                    className="w-full p-2 border rounded"
                    value={formData.model_id}
                    onChange={e => setFormData({...formData, model_id: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">Type</label>
                  <select
                    className="w-full p-2 border rounded"
                    value={formData.type}
                    onChange={e => setFormData({...formData, type: e.target.value as any})}
                  >
                    <option value="text">Text</option>
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">Provider</label>
                  <input
                    type="text"
                    className="w-full p-2 border rounded"
                    value={formData.provider}
                    onChange={e => setFormData({...formData, provider: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="mb-4 col-span-2">
                  <label className="block text-sm font-medium mb-1">API URL (Prefix)</label>
                  <input
                    type="text"
                    placeholder="https://value.apiqik.online"
                    className="w-full p-2 border rounded"
                    value={formData.api_url}
                    onChange={e => setFormData({...formData, api_url: e.target.value})}
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1 text-orange-600 font-bold">Points (單次積分)</label>
                  <input
                    type="number"
                    className="w-full p-2 border rounded border-orange-200 bg-orange-50 font-bold"
                    value={formData.points}
                    onChange={e => setFormData({...formData, points: parseInt(e.target.value) || 0})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">API Key</label>
                  <input
                    type="password"
                    className="w-full p-2 border rounded"
                    value={formData.api_key}
                    onChange={e => setFormData({...formData, api_key: e.target.value})}
                  />
                </div>
                <div className="mb-4 flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="is_enabled"
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    checked={formData.is_enabled}
                    onChange={e => setFormData({...formData, is_enabled: e.target.checked})}
                  />
                  <label htmlFor="is_enabled" className="text-sm font-medium text-gray-700">啟用此模型 (Enabled)</label>
                </div>
              </div>
              
              <div className="mb-4">
                <div className="flex justify-between items-center mb-2 border-b pb-1">
                  <label className="text-sm font-bold">自定義參數 (Custom Params)</label>
                  <button type="button" onClick={addParam} className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded hover:bg-blue-100">+ 新增參數</button>
                </div>
                <div className="space-y-4 max-h-60 overflow-y-auto p-1">
                  {formData.params.map((param, index) => (
                    <div key={index} className="p-3 bg-gray-50 rounded relative border border-gray-100">
                      <button type="button" onClick={() => removeParam(index)} className="absolute top-1 right-1 text-gray-400 hover:text-red-500">✕</button>
                      <div className="grid grid-cols-2 gap-2 mb-2">
                        <div>
                          <label className="block text-[10px] uppercase text-gray-500">參數標籤 (內部)</label>
                          <input 
                            type="text" 
                            className="w-full p-1 border rounded text-sm bg-white" 
                            placeholder="如 aspectRatio"
                            value={param.label}
                            onChange={e => updateParam(index, 'label', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase text-gray-500">顯示名稱 (畫布)</label>
                          <input 
                            type="text" 
                            className="w-full p-1 border rounded text-sm bg-white" 
                            placeholder="如 比例"
                            value={param.displayName}
                            onChange={e => updateParam(index, 'displayName', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 mb-2">
                        <div>
                          <label className="block text-[10px] uppercase text-gray-500">類型</label>
                          <select 
                            className="w-full p-1 border rounded text-sm bg-white"
                            value={param.type}
                            onChange={e => updateParam(index, 'type', e.target.value as any)}
                          >
                            <option value="select">Select</option>
                            <option value="input">Input</option>
                            <option value="switch">Switch</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase text-gray-500">選項 (逗號分隔)</label>
                          <input 
                            type="text" 
                            className="w-full p-1 border rounded text-sm bg-white" 
                            placeholder="1:1, 16:9"
                            value={param.options}
                            onChange={e => updateParam(index, 'options', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase text-gray-500">默認值</label>
                          <input 
                            type="text" 
                            className="w-full p-1 border rounded text-sm bg-white" 
                            placeholder="如 1:1"
                            value={param.defaultValue}
                            onChange={e => updateParam(index, 'defaultValue', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input 
                          type="checkbox" 
                          checked={param.visible}
                          onChange={e => updateParam(index, 'visible', e.target.checked)}
                        />
                        <label className="text-xs">是否可見</label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Error Handling Section */}
              <div className="mb-4 border-t pt-4">
                <div className="flex justify-between items-center mb-2 border-b pb-1">
                  <label className="text-sm font-bold flex items-center gap-1 text-orange-600">
                    <span>⚙️ 錯誤處理 & 映射 (Error Handling)</span>
                  </label>
                  <button type="button" onClick={addErrorMapping} className="text-xs bg-orange-50 text-orange-600 px-2 py-1 rounded hover:bg-orange-100">+ 添加映射 Add</button>
                </div>
                
                <div className="mb-4">
                  <label className="block text-[10px] uppercase text-gray-500 mb-1">通用錯誤提示 GENERIC ERROR MESSAGE</label>
                  <input 
                    type="text" 
                    className="w-full p-2 border rounded text-sm bg-gray-50"
                    value={formData.error_handling.generic}
                    onChange={e => setFormData({
                      ...formData,
                      error_handling: { ...formData.error_handling, generic: e.target.value }
                    })}
                  />
                </div>

                <div className="space-y-3 max-h-40 overflow-y-auto">
                  {formData.error_handling.mappings.map((mapping, index) => (
                    <div key={index} className="p-3 border rounded relative bg-gray-50 border-gray-100">
                      <button type="button" onClick={() => removeErrorMapping(index)} className="absolute top-1 right-1 text-gray-400 hover:text-red-500">✕</button>
                      <div className="grid grid-cols-2 gap-4 mb-2">
                        <div>
                          <label className="block text-[10px] uppercase text-gray-500">原始錯誤 ORIGINAL ERROR</label>
                          <input 
                            type="text" 
                            className="w-full p-1 border rounded text-sm bg-white" 
                            placeholder="如 503 或 No available channels"
                            value={mapping.original}
                            onChange={e => updateErrorMapping(index, 'original', e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase text-gray-500">映射後信息 MAPPED MESSAGE</label>
                          <input 
                            type="text" 
                            className="w-full p-1 border rounded text-sm bg-white" 
                            placeholder="如 服務器繁忙，積分已退還"
                            value={mapping.mapped}
                            onChange={e => updateErrorMapping(index, 'mapped', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input 
                          type="checkbox" 
                          checked={mapping.refund}
                          onChange={e => updateErrorMapping(index, 'refund', e.target.checked)}
                        />
                        <label className="text-xs">自動退還積分 Refund Points</label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-6 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
