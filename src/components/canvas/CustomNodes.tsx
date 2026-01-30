import React, { useRef, useState, useEffect } from 'react';
import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { useNodeContext, ModelParam, ModelSnapshot } from './NodeContext';
import { uploadImage } from '@/app/actions/upload';

export const TextNode = ({ id, data }: NodeProps) => {
  const { updateNodeData } = useNodeContext();

  const handleChange = (evt: React.ChangeEvent<HTMLTextAreaElement>) => {
     updateNodeData(id, { text: evt.target.value, label: evt.target.value });
  };

  return (
    <div className="bg-white border-2 border-blue-500 rounded p-2 shadow-md min-w-[200px]">
      <Handle type="target" position={Position.Left} className="w-3 h-3 bg-blue-500" />
      <div className="flex flex-col">
        <label className="text-xs font-bold text-gray-500 mb-2">文字节点</label>
        <textarea 
            className="border border-gray-200 p-2 text-sm rounded resize-y focus:outline-none focus:ring-2 ring-blue-500 min-h-[80px]"
            value={data.text as string || ''}
            onChange={handleChange}
            placeholder="输入文字..."
        />
      </div>
      <Handle type="source" position={Position.Right} className="w-3 h-3 bg-blue-500" />
    </div>
  );
};

export const ImageNode = ({ id, data }: NodeProps) => {
  const { updateNodeData, projectId } = useNodeContext();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const getProxiedUrl = (url: string | undefined) => {
    if (!url) return '';
    if (url.startsWith('http')) {
      return `/api/proxy/image?url=${encodeURIComponent(url)}`;
    }
    return url;
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !projectId) return;

    if (file.size > 20 * 1024 * 1024) {
      alert('文件大小不能超過 20MB');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const result = await uploadImage(formData, projectId);
      if (result.success) {
        updateNodeData(id, { src: result.thumbUrl, originalSrc: result.originalUrl });
      }
    } catch (error) {
      console.error('Upload failed:', error);
      alert('上傳失敗');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-white border-2 border-green-500 rounded p-2 shadow-md min-w-[200px]">
      <Handle type="target" position={Position.Left} className="w-3 h-3 bg-green-500" />
      <div className="flex flex-col items-center gap-2">
        <label className="text-xs font-bold text-gray-500">图片节点</label>
        <div className="w-full h-32 bg-gray-100 flex items-center justify-center rounded border border-gray-200 overflow-hidden relative group">
          {data.src ? (
            <img src={getProxiedUrl(data.src as string)} alt="Uploaded" className="max-w-full max-h-full object-contain" />
          ) : (
            <span className="text-gray-400 text-xs">{uploading ? '上傳中...' : '暂无图片'}</span>
          )}
          
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
             <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="bg-white text-gray-800 text-xs px-2 py-1 rounded shadow hover:bg-gray-100 disabled:opacity-50"
             >
               {data.src ? '更換圖片' : '點擊上傳'}
             </button>
          </div>
        </div>
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleUpload} 
          className="hidden" 
          accept="image/*" 
        />
      </div>
      <Handle type="source" position={Position.Right} className="w-3 h-3 bg-green-500" />
    </div>
  );
};

export const GeneratorNode = ({ id, data }: NodeProps) => {
  const { updateNodeData, imageModels, addNodes, addEdges } = useNodeContext();
  const { getNode } = useReactFlow();

  const selectModel = (model: ModelSnapshot) => {
    const initialParams: Record<string, any> = {};
    model.config.forEach(p => {
      initialParams[p.label] = p.defaultValue;
    });

    updateNodeData(id, { 
      modelId: model.id,
      modelName: model.name,
      modelPoints: model.points,
      modelParams: model.config, // Snapshot the params definition
      params: initialParams // Initial values
    });
  };

  const handlePromptChange = (evt: React.ChangeEvent<HTMLTextAreaElement>) => {
      updateNodeData(id, { prompt: evt.target.value });
  };
  
  const handleParamChange = (label: string, value: any) => {
      const currentParams = (data.params as Record<string, any>) || {};
      updateNodeData(id, { params: { ...currentParams, [label]: value } });
  };

  const handleQuantityChange = (val: string) => {
      updateNodeData(id, { quantity: val });
  };

  const handleGenerate = () => {
      const count = parseInt(data.quantity as string || '1');
      const currentNode = getNode(id);
      if (!currentNode) return;

      const startX = currentNode.position.x + 600;
      const startY = currentNode.position.y;

      for (let i = 0; i < count; i++) {
          const newId = `image-${Date.now()}-${i}`;
          const newNode = {
              id: newId,
              type: 'image',
              position: { x: startX, y: startY + (i * 150) },
              data: { label: `Generated Image ${i+1}` }
          } as any;
          
          const newEdge = {
              id: `e-${id}-${newId}`,
              source: id,
              target: newId,
          };

          addNodes([newNode]);
          addEdges([newEdge]);
      }
  };

  const currentModelId = data.modelId as string;
  const currentParams = (data.params as Record<string, any>) || {};
  const modelSnapshotParams = (data.modelParams as ModelParam[]) || [];
  const modelPoints = (data.modelPoints as number) || 0;
  const quantity = parseInt(data.quantity as string || '1');
  const totalPoints = modelPoints * quantity;

  return (
    <div className="bg-white border-2 border-purple-500 rounded p-3 shadow-md min-w-[300px]">
      <Handle type="target" position={Position.Left} className="w-3 h-3 bg-purple-500" />
      <div className="flex flex-col gap-3">
        <label className="text-xs font-bold text-gray-500 flex justify-between items-center">
            <span>生成器</span>
            <span className="bg-purple-100 text-purple-600 px-2 py-0.5 rounded text-[10px]">AI</span>
        </label>

        {/* Model Selection Tags */}
        <div className="space-y-1">
          <div className="text-[10px] font-bold text-gray-400 uppercase">选择模型 Model</div>
          <div className="flex flex-wrap gap-1">
            {imageModels.map(m => (
              <button
                key={m.id}
                onClick={() => selectModel(m)}
                className={`px-2 py-1 text-[10px] rounded border transition-colors ${
                  currentModelId === m.id 
                  ? 'bg-purple-500 text-white border-purple-500 font-bold' 
                  : 'bg-white text-gray-600 border-gray-200 hover:border-purple-300'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>
        
        <textarea 
            className="border border-gray-200 p-2 text-sm rounded resize-y h-24 focus:outline-none focus:ring-2 ring-purple-500"
            value={data.prompt as string || ''}
            onChange={handlePromptChange}
            placeholder="输入提示词..."
        />
        
        <div className="text-xs space-y-3 bg-gray-50 p-2 rounded border border-gray-100">
            {/* Dynamic Params from Snapshot */}
            {modelSnapshotParams.filter(p => p.visible).map(p => (
              <div key={p.label}>
                <div className="font-semibold mb-1 text-gray-600 text-[11px]">{p.displayName} <span className="text-gray-400 font-normal uppercase text-[9px]">{p.label}</span></div>
                {p.type === 'select' && (
                  <div className="flex gap-1.5 flex-wrap">
                    {p.options.split(',').map(opt => {
                      const val = opt.trim();
                      return (
                        <label key={val} className={`flex items-center gap-1 cursor-pointer px-2 py-1 rounded border text-[10px] transition-all ${
                          currentParams[p.label] === val 
                          ? 'bg-white border-purple-400 text-purple-600 ring-1 ring-purple-400' 
                          : 'bg-white text-gray-500 border-gray-200 hover:border-purple-200'
                        }`}>
                            <input 
                                type="radio" 
                                name={`${p.label}-${id}`}
                                checked={currentParams[p.label] === val}
                                onChange={() => handleParamChange(p.label, val)}
                                className="hidden"
                            />
                            {val}
                        </label>
                      );
                    })}
                  </div>
                )}
                {p.type === 'input' && (
                  <input 
                    type="text" 
                    className="w-full p-1.5 border rounded text-[11px] bg-white"
                    value={currentParams[p.label] || ''}
                    onChange={(e) => handleParamChange(p.label, e.target.value)}
                  />
                )}
                {p.type === 'switch' && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="accent-purple-500"
                      checked={!!currentParams[p.label]}
                      onChange={(e) => handleParamChange(p.label, e.target.checked)}
                    />
                    <span className="text-[10px] text-gray-500">啟用</span>
                  </label>
                )}
              </div>
            ))}

            <div>
                <div className="font-semibold mb-1 text-gray-600 text-[11px]">数量 Quantity</div>
                <div className="flex gap-1.5 flex-wrap">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                        <label key={n} className={`flex items-center gap-1 cursor-pointer px-3 py-1 rounded border text-[10px] transition-all ${
                          (data.quantity || '1') === n.toString()
                          ? 'bg-white border-purple-400 text-purple-600 ring-1 ring-purple-400' 
                          : 'bg-white text-gray-500 border-gray-200 hover:border-purple-200'
                        }`}>
                            <input 
                                type="radio" 
                                name={`quantity-${id}`}
                                checked={(data.quantity || '1') === n.toString()}
                                onChange={() => handleQuantityChange(n.toString())}
                                className="hidden"
                            />
                            {n}
                        </label>
                    ))}
                </div>
            </div>
        </div>

        <div className="flex items-center justify-between px-1">
          <div className="text-[11px] text-gray-500">
            單次消耗：<span className="font-bold text-orange-600">{totalPoints}</span> 積分
          </div>
          <div className="text-[9px] text-gray-400 italic">
            {modelPoints} Pts × {quantity}
          </div>
        </div>

        <button 
            onClick={handleGenerate}
            disabled={!currentModelId}
            className="w-full bg-purple-500 text-white py-2 rounded hover:bg-purple-600 transition-all font-bold text-sm shadow-sm disabled:opacity-50 disabled:grayscale"
        >
            生成 Generate
        </button>
      </div>
      <Handle type="source" position={Position.Right} className="w-3 h-3 bg-purple-500" />
    </div>
  );
};
