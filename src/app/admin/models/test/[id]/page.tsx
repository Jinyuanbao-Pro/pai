'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';

interface ModelParam {
  label: string;
  displayName: string;
  type: 'select' | 'input' | 'switch';
  options: string;
  visible: boolean;
}

interface Model {
  id: string;
  name: string;
  model_id: string;
  type: 'text' | 'image' | 'video';
  config: ModelParam[];
}

export default function ModelTestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [model, setModel] = useState<Model | null>(null);
  const [prompt, setPrompt] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [files, setFiles] = useState<{ name: string, mimeType: string, data: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<{ time: string, msg: string, type: 'info' | 'error' | 'success' }[]>([]);
  const [customArgs, setCustomArgs] = useState<Record<string, any>>({});

  const addLog = (msg: string, type: 'info' | 'error' | 'success' = 'info') => {
    setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg, type }]);
  };

  useEffect(() => {
    const fetchModel = async () => {
      try {
        const res = await fetch(`/api/admin/models`);
        const data = await res.json();
        const found = data.models.find((m: any) => m.id === id);
        if (found) {
          setModel(found);
          if (found.config && Array.isArray(found.config)) {
            const initialArgs: Record<string, any> = {};
            found.config.forEach((p: ModelParam) => {
              if (p.type === 'select' && p.options) {
                initialArgs[p.label] = p.options.split(',')[0].trim();
              } else if (p.type === 'switch') {
                initialArgs[p.label] = false;
              } else {
                initialArgs[p.label] = '';
              }
            });
            setCustomArgs(initialArgs);
          }
        }
      } catch (err) {
        console.error('Failed to fetch model', err);
      }
    };
    fetchModel();
  }, [id]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files;
    if (!uploadedFiles) return;

    Array.from(uploadedFiles).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        if (model?.type === 'image') {
          setImages(prev => [...prev, base64]);
        } else {
          setFiles(prev => [...prev, {
            name: file.name,
            mimeType: file.type,
            data: base64
          }]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeFile = (index: number) => {
    if (model?.type === 'image') {
      setImages(prev => prev.filter((_, i) => i !== index));
    } else {
      setFiles(prev => prev.filter((_, i) => i !== index));
    }
  };

  const handleTest = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setLogs([]);

    const isImageModel = model?.type === 'image';
    addLog(`開始測試模型: ${model?.name} (${model?.type} 類型)`, 'info');

    try {
      const endpoint = isImageModel ? '/api/admin/models/test' : '/api/admin/models/test-text';
      const payload = isImageModel ? {
        modelId: id,
        prompt,
        images,
        customArgs
      } : {
        modelId: id,
        prompt,
        files
      };

      addLog(`發送請求到 ${endpoint}...`, 'info');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        addLog(`請求失敗: ${data.error || '未知錯誤'}`, 'error');
        setError(data.error || JSON.stringify(data));
      } else {
        addLog(`請求成功！正在解析結果...`, 'success');
        setResult(data);
      }
    } catch (err: any) {
      addLog(`請求異常: ${err.message}`, 'error');
      setError(err.message || '測試請求失敗');
    } finally {
      setLoading(false);
    }
  };

  if (!model) return <div className="p-6">Loading model...</div>;

  const isImageModel = model.type === 'image';

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/models" className="text-blue-600 hover:underline">← 返回列表</Link>
        <h2 className="text-2xl font-bold">測試模型: {model.name} ({model.model_id})</h2>
        <span className="px-2 py-1 bg-gray-100 rounded text-xs font-mono uppercase text-gray-500">{model.type}</span>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border mb-6">
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">提示詞 (Prompt)</label>
          <textarea
            className="w-full p-2 border rounded h-24"
            placeholder="輸入提示詞..."
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
          />
        </div>

        {/* Dynamic Custom Params (Only for Image Models in this context) */}
        {isImageModel && model.config && Array.isArray(model.config) && model.config.length > 0 && (
          <div className="mb-4 grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg border border-gray-100">
            <div className="col-span-2 text-sm font-bold border-b pb-1 mb-1">模型參數配置</div>
            {model.config.map((param, index) => (
              <div key={index}>
                <label className="block text-xs font-medium text-gray-500 mb-1">{param.displayName}</label>
                {param.type === 'select' ? (
                  <select
                    className="w-full p-2 border rounded text-sm bg-white"
                    value={customArgs[param.label] || ''}
                    onChange={e => setCustomArgs({...customArgs, [param.label]: e.target.value})}
                  >
                    {param.options.split(',').map((opt, i) => (
                      <option key={i} value={opt.trim()}>{opt.trim()}</option>
                    ))}
                  </select>
                ) : param.type === 'switch' ? (
                  <div className="flex items-center h-10">
                    <input
                      type="checkbox"
                      className="w-4 h-4"
                      checked={customArgs[param.label] || false}
                      onChange={e => setCustomArgs({...customArgs, [param.label]: e.target.checked})}
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    className="w-full p-2 border rounded text-sm bg-white"
                    value={customArgs[param.label] || ''}
                    onChange={e => setCustomArgs({...customArgs, [param.label]: e.target.value})}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mb-6">
          <label className="block text-sm font-medium mb-1">
            附件資料 ({isImageModel ? '最多14張圖片，支持文生圖/圖生圖' : '可選上傳圖片、視頻或文件'})
          </label>
          <div className="flex flex-wrap gap-2 mb-2">
            {/* Image Model Display */}
            {isImageModel && images.map((img, index) => (
              <div key={index} className="relative w-24 h-24 border rounded overflow-hidden group">
                <img src={img} alt="upload" className="w-full h-full object-cover" />
                <button
                  onClick={() => removeFile(index)}
                  className="absolute top-0 right-0 bg-red-500 text-white p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                >✕</button>
              </div>
            ))}
            {/* Text Model File Display */}
            {!isImageModel && files.map((file, index) => (
              <div key={index} className="relative w-32 h-24 border rounded p-2 bg-gray-50 flex flex-col justify-center items-center group">
                <div className="text-[10px] text-gray-500 break-all text-center leading-tight mb-1">{file.name}</div>
                <div className="text-[8px] bg-blue-100 text-blue-600 px-1 rounded uppercase">{file.mimeType.split('/')[1]}</div>
                <button
                  onClick={() => removeFile(index)}
                  className="absolute top-0 right-0 bg-red-500 text-white p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                >✕</button>
              </div>
            ))}
            
            <label className="w-24 h-24 border-2 border-dashed rounded flex items-center justify-center cursor-pointer hover:bg-gray-50">
              <span className="text-2xl text-gray-400">+</span>
              <input type="file" multiple accept={isImageModel ? "image/*" : "*/*"} className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
        </div>

        <button
          onClick={handleTest}
          disabled={loading || (!prompt && (isImageModel ? images.length === 0 : files.length === 0))}
          className={`w-full py-2 rounded text-white font-bold ${loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
        >
          {loading ? '請求中...' : '開始測試'}
        </button>
      </div>

      {logs.length > 0 && (
        <div className="bg-gray-900 rounded-lg p-4 mb-6 font-mono text-sm overflow-hidden border border-gray-700 shadow-inner">
          <div className="flex justify-between items-center mb-2 border-b border-gray-800 pb-1">
            <span className="text-gray-400 text-xs uppercase font-bold text-opacity-50">實時監控日誌 (Monitor Logs)</span>
            <div className="flex gap-1">
              <div className="w-2 h-2 rounded-full bg-red-500/50"></div>
              <div className="w-2 h-2 rounded-full bg-yellow-500/50"></div>
              <div className="w-2 h-2 rounded-full bg-green-500/50"></div>
            </div>
          </div>
          <div className="max-h-40 overflow-y-auto space-y-1 scrollbar-thin scrollbar-thumb-gray-700 text-[12px]">
            {logs.map((log, i) => (
              <div key={i} className="flex gap-2">
                <span className="text-gray-600 shrink-0">[{log.time}]</span>
                <span className={log.type === 'error' ? 'text-red-400' : log.type === 'success' ? 'text-green-400' : 'text-blue-400'}>
                  {log.type === 'error' ? '✖ ' : log.type === 'success' ? '✔ ' : 'ℹ '}
                  {log.msg}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded border border-red-200 mb-6 whitespace-pre-wrap">
          <strong>錯誤提示:</strong> {error}
        </div>
      )}

      {result && (
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-bold mb-4">生成結果</h3>
          <div className="grid grid-cols-1 gap-4">
            {/* Image Model Results */}
            {isImageModel ? result.candidates?.[0]?.content?.parts?.map((part: any, i: number) => {
              if (part.inlineData) {
                return (
                  <div key={i} className="border rounded p-2 bg-gray-50">
                    <img src={`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`} alt="Generated" className="max-w-full h-auto mx-auto" />
                  </div>
                );
              }
              return null;
            }) : (
              /* Text Model Results */
              result.candidates?.[0]?.content?.parts?.map((part: any, i: number) => (
                <div key={i} className="p-4 bg-gray-50 rounded whitespace-pre-wrap text-gray-800 leading-relaxed border border-gray-100">
                  {part.text}
                </div>
              ))
            )}
          </div>
          <details className="mt-4">
            <summary className="text-sm text-gray-500 cursor-pointer hover:text-gray-700">查看原始響應 (RAW Response)</summary>
            <pre className="text-xs bg-gray-900 text-green-400 p-4 rounded mt-2 overflow-auto max-h-60 shadow-inner">
              {JSON.stringify(result, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </div>
  );
}
