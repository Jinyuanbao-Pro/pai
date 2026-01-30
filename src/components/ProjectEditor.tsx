'use client';

import { useState, useEffect } from 'react';
import FlowCanvas from "@/components/canvas/FlowCanvas";
import { createProvider } from '@/lib/collaboration/client';
import * as Y from 'yjs';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Canvas {
  id: string;
  name: string;
}

interface Collaborator {
    id: string;
    name: string;
    email: string;
    avatar: string;
}

interface ProjectEditorProps {
    projectId: string;
    currentUser: any;
}

export default function ProjectEditor({ projectId, currentUser }: ProjectEditorProps) {
  const router = useRouter();

  const [canvases, setCanvases] = useState<Canvas[]>([]);
  const [currentCanvasId, setCurrentCanvasId] = useState<string | null>(null);
  const [isScriptOpen, setIsScriptOpen] = useState(false);
  const [scriptContent, setScriptContent] = useState('');
  const [doc, setDoc] = useState<Y.Doc | null>(null);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  // Fetch collaborators
  useEffect(() => {
      if (!projectId) return;
      fetch(`/api/projects/${projectId}/collaborators`)
        .then(res => res.json())
        .then(data => {
            if (data.collaborators) setCollaborators(data.collaborators);
        });
  }, [projectId]);

  useEffect(() => {
    if (!projectId || !currentUser) return;

    // Connect to project-level room
    const { doc, provider } = createProvider(projectId, currentUser)!;
    setDoc(doc);

    const yCanvases = doc.getArray<Canvas>('canvases');
    const yScript = doc.getText('script');

    // Awareness (Online status)
    const awareness = provider.awareness;
    
    if (awareness) {
        awareness.on('change', () => {
            const states = awareness.getStates();
            const onlineIds = Array.from(states.values()).map((s: any) => s.user?.id).filter(Boolean);
            // Add current user to online list for local view
            if (currentUser && !onlineIds.includes(currentUser.id)) {
                onlineIds.push(currentUser.id);
            }
            setOnlineUsers(onlineIds);
        });
    }

    // Initial load
    if (yCanvases.length > 0) {
        setCanvases(yCanvases.toArray());
        if (!currentCanvasId) {
             setCurrentCanvasId(yCanvases.get(0).id);
        }
    }
    setScriptContent(yScript.toString());

    // Observers
    yCanvases.observe(() => {
      const arr = yCanvases.toArray();
      setCanvases(arr);
      if (arr.length > 0 && !currentCanvasId) {
          setCurrentCanvasId(arr[0].id);
      }
    });

    yScript.observe(() => {
      setScriptContent(yScript.toString());
    });

    return () => {
      provider.destroy();
      doc.destroy();
    };
  }, [projectId, currentUser]); // Removed currentCanvasId from deps to avoid re-connect loops

  const handleAddCanvas = () => {
    if (!doc) return;
    const newId = `canvas-${Date.now()}`;
    const count = canvases.length;
    const newName = `画布 ${count + 1}`;
    
    const yCanvases = doc.getArray<Canvas>('canvases');
    yCanvases.push([{ id: newId, name: newName }]);
    
    setCurrentCanvasId(newId);
  };

  const handleRenameCanvas = (e: React.MouseEvent, id: string, currentName: string) => {
    e.stopPropagation();
    const newName = prompt('請輸入新畫布名稱：', currentName);
    if (!newName || newName === currentName) return;
    if (!doc) return;

    const yCanvases = doc.getArray<Canvas>('canvases');
    const index = yCanvases.toArray().findIndex(c => c.id === id);
    
    if (index > -1) {
        const old = yCanvases.get(index);
        doc.transact(() => {
            yCanvases.delete(index, 1);
            yCanvases.insert(index, [{ ...old, name: newName }]);
        });
    }
  };

  const handleDeleteCanvas = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('確定要刪除此畫布嗎？')) return;
    if (!doc) return;
    
    const yCanvases = doc.getArray<Canvas>('canvases');
    const index = yCanvases.toArray().findIndex(c => c.id === id);
    
    if (index > -1) {
        yCanvases.delete(index, 1);
        if (currentCanvasId === id) {
            const remaining = yCanvases.toArray();
            setCurrentCanvasId(remaining.length > 0 ? remaining[0].id : null);
        }
    }
  };

  const handleScriptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const val = e.target.value;
      setScriptContent(val);
      
      if (doc) {
          const yScript = doc.getText('script');
          if (yScript.toString() !== val) {
              doc.transact(() => {
                  yScript.delete(0, yScript.length);
                  yScript.insert(0, val);
              });
          }
      }
  };

  return (
    <main className="w-full h-screen bg-gray-50 flex overflow-hidden">
      {/* Sidebar for Canvases */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col shadow-sm z-10">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <Link href="/" className="text-gray-500 hover:text-gray-700">
                ← 返回
            </Link>
            <h1 className="font-bold text-lg text-gray-800">項目畫布</h1>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {canvases.map(canvas => (
                <div
                    key={canvas.id}
                    onClick={() => setCurrentCanvasId(canvas.id)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-md transition-colors cursor-pointer group ${
                        currentCanvasId === canvas.id 
                        ? 'bg-blue-50 text-blue-600 font-medium border border-blue-100' 
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                >
                    <span className="truncate">{canvas.name}</span>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                            onClick={(e) => handleRenameCanvas(e, canvas.id, canvas.name)}
                            className="p-1 hover:bg-blue-100 rounded text-xs"
                            title="重命名"
                        >
                            ✏️
                        </button>
                        <button 
                            onClick={(e) => handleDeleteCanvas(e, canvas.id)}
                            className="p-1 hover:bg-red-100 rounded text-xs"
                            title="刪除"
                        >
                            🗑️
                        </button>
                    </div>
                </div>
            ))}
        </div>
        
        <div className="p-4 border-t border-gray-100">
            <button 
                onClick={handleAddCanvas}
                className="w-full py-2 border-2 border-dashed border-gray-300 rounded-md text-gray-500 hover:border-blue-400 hover:text-blue-500 transition-colors font-medium"
            >
                + 添加新畫布
            </button>
        </div>

        {/* Collaborators List */}
        <div className="p-4 border-t border-gray-100 bg-gray-50">
            <h3 className="text-xs font-semibold text-gray-500 mb-2 uppercase">協作者</h3>
            <div className="flex flex-wrap gap-2">
                {/* Owner/Self */}
                <div className="relative group" title={`${currentUser.name} (我)`}>
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold border-2 border-green-400">
                        {currentUser.name[0]}
                    </div>
                </div>
                
                {collaborators.filter(c => c.id !== currentUser.id).map(c => {
                    const isOnline = onlineUsers.includes(c.id);
                    return (
                        <div key={c.id} className="relative group" title={`${c.name} (${isOnline ? '在線' : '離線'})`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold border-2 transition-colors ${
                                isOnline 
                                ? 'bg-blue-100 text-blue-600 border-green-400' 
                                : 'bg-gray-200 text-gray-500 border-gray-300 grayscale'
                            }`}>
                                {c.name[0]}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 relative h-full">
        {/* Flow Canvas */}
        {currentCanvasId && (
            <FlowCanvas roomId={currentCanvasId} currentUser={currentUser} projectId={projectId} />
        )}

        {/* Script Button */}
        <button
            onClick={() => setIsScriptOpen(!isScriptOpen)}
            className="absolute top-6 right-6 z-50 bg-white hover:bg-gray-50 text-gray-800 font-medium py-2 px-4 rounded-full shadow-lg border border-gray-200 flex items-center gap-2 transition-all hover:scale-105"
        >
            <span>📜</span>
            <span>劇本</span>
        </button>

        {/* Script Panel (Floating) */}
        {isScriptOpen && (
            <div className="absolute top-20 right-6 w-96 h-[600px] bg-white rounded-xl shadow-2xl border border-gray-200 flex flex-col z-50 animate-in fade-in zoom-in-95 duration-200">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-xl">
                    <h2 className="font-bold text-gray-700 flex items-center gap-2">
                        <span>📜</span> 項目劇本
                    </h2>
                    <button 
                        onClick={() => setIsScriptOpen(false)}
                        className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-200 transition-colors"
                    >
                        ✕
                    </button>
                </div>
                <div className="flex-1 p-0 relative">
                    <textarea
                        value={scriptContent}
                        onChange={handleScriptChange}
                        className="w-full h-full p-4 resize-none focus:outline-none text-gray-700 leading-relaxed"
                        placeholder="在這裡編寫劇本... (此內容在整個項目中共享)"
                    />
                </div>
                <div className="p-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-400 text-center rounded-b-xl">
                    項目級劇本 • 自動保存
                </div>
            </div>
        )}
      </div>
    </main>
  );
}
