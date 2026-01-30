
'use client';

import React, { useEffect, useCallback, useState } from 'react';
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  Panel,
  useReactFlow,
  addEdge,
  Connection,
  Edge,
  Node,
  ReactFlowProvider,
  NodeChange,
  EdgeChange,
  applyNodeChanges,
  applyEdgeChanges,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { createProvider } from '@/lib/collaboration/client';
import * as Y from 'yjs';
import { NodeContext, ModelSnapshot } from './NodeContext';
import { TextNode, GeneratorNode, ImageNode } from './CustomNodes';

const nodeTypes = {
  text: TextNode,
  generator: GeneratorNode,
  image: ImageNode,
};

function Toolbar({ onAddNode }: { onAddNode: (type: string, label: string) => void }) {
  return (
    <Panel position="top-left" className="bg-white p-2 rounded shadow-md flex gap-2 border">
      <button 
        className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm" 
        onClick={() => onAddNode('text', '')}
      >
        添加文字
      </button>
      <button 
        className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm" 
        onClick={() => onAddNode('image', '圖片節點')}
      >
        添加圖片
      </button>
      <button 
        className="px-3 py-1 bg-purple-500 text-white rounded hover:bg-purple-600 text-sm" 
        onClick={() => onAddNode('generator', '生成器節點')}
      >
        添加生成器
      </button>
    </Panel>
  );
}

function FlowCanvasInner({ roomId, currentUser, projectId }: { roomId: string, currentUser?: any, projectId?: string }) {
  const [nodes, setNodes] = useNodesState<Node>([]);
  const [edges, setEdges] = useEdgesState<Edge>([]);
  const [yDoc, setYDoc] = useState<Y.Doc | null>(null);
  const [imageModels, setImageModels] = useState<ModelSnapshot[]>([]);
  const { screenToFlowPosition } = useReactFlow();

  // Fetch models once at the top level
  useEffect(() => {
    fetch('/api/models/active')
      .then(res => res.json())
      .then(data => {
        if (data.models) setImageModels(data.models);
      })
      .catch(err => console.error('Failed to fetch image models:', err));
  }, []);

  // Helper to sync Yjs map to local state
  const syncMapToState = useCallback((yMap: Y.Map<any>, setState: React.Dispatch<React.SetStateAction<any[]>>) => {
    setState(Array.from(yMap.values()));
  }, []);

  const updateNodeData = useCallback((id: string, data: Record<string, any>) => {
    // Optimistic update
    setNodes((nds) => nds.map((node) => {
        if (node.id === id) {
            return { ...node, data: { ...node.data, ...data } };
        }
        return node;
    }));

    // Sync to Yjs
    if (yDoc) {
        const yNodes = yDoc.getMap('nodes');
        const node = yNodes.get(id) as Node;
        if (node) {
            yNodes.set(id, { ...node, data: { ...node.data, ...data } });
        }
    }
  }, [yDoc, setNodes]);

  useEffect(() => {
    // Reset local state initially to avoid stale data
    setNodes([]);
    setEdges([]);

    const { doc, provider } = createProvider(roomId, currentUser)!;
    setYDoc(doc);

    const yNodes = doc.getMap('nodes');
    const yEdges = doc.getMap('edges');

    // Initial sync
    syncMapToState(yNodes, setNodes);
    syncMapToState(yEdges, setEdges);

    const nodesObserver = () => {
        syncMapToState(yNodes, setNodes);
    };
    const edgesObserver = () => {
        syncMapToState(yEdges, setEdges);
    };

    yNodes.observe(nodesObserver);
    yEdges.observe(edgesObserver);

    provider.on('status', ({ status }: { status: string }) => {
      console.log(`Collaboration status for ${roomId}:`, status);
    });

    return () => {
      yNodes.unobserve(nodesObserver);
      yEdges.unobserve(edgesObserver);
      provider.destroy();
      doc.destroy();
    };
  }, [roomId, syncMapToState, setNodes, setEdges, currentUser]);

  // Handle local changes and push to Yjs
  const onNodesChange = useCallback((changes: NodeChange[]) => {
    if (!yDoc) return;
    const yNodes = yDoc.getMap('nodes');
    
    // Apply changes to Yjs
    changes.forEach((change) => {
        if (change.type === 'position' && change.position) {
            const node = yNodes.get(change.id) as Node;
            if (node) {
                 yNodes.set(change.id, { ...node, position: change.position });
            }
        } else if (change.type === 'remove') {
            yNodes.delete(change.id);
        } else if (change.type === 'dimensions' && change.dimensions) {
             const node = yNodes.get(change.id) as Node;
             if(node) {
                 yNodes.set(change.id, { 
                     ...node, 
                     measured: { ...node.measured, ...change.dimensions },
                     style: { ...node.style, width: change.dimensions.width, height: change.dimensions.height } 
                 });
             }
        }
    });
  }, [yDoc]);

  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
      if (!yDoc) return;
      const yEdges = yDoc.getMap('edges');
      changes.forEach((change) => {
          if (change.type === 'remove') {
              yEdges.delete(change.id);
          }
      });
  }, [yDoc]);

  const isValidConnection = useCallback((connection: Connection) => {
      const sourceNode = nodes.find(n => n.id === connection.source);
      const targetNode = nodes.find(n => n.id === connection.target);

      if (!sourceNode || !targetNode) return false;

      // 1. 同類型的節點不允許連線
      if (sourceNode.type === targetNode.type) return false;

      // 2. 圖片、文字節點不允許連接 (素材互斥)
      if ((sourceNode.type === 'text' && targetNode.type === 'image') || 
          (sourceNode.type === 'image' && targetNode.type === 'text')) {
          return false;
      }

      // 4. 生成器不允許互聯 (已由規則1涵蓋，但為了明確性保留)
      if (sourceNode.type === 'generator' && targetNode.type === 'generator') return false;

      return true;
  }, [nodes]);

  const onConnect = useCallback(
    (params: Connection) => {
      if (!yDoc) return;
      if (!isValidConnection(params)) return;

      const yEdges = yDoc.getMap('edges');
      const id = `e-${Date.now()}`;
      const edge = { ...params, id };
      yEdges.set(id, edge);
    },
    [yDoc, isValidConnection],
  );

  const onEdgeClick = useCallback((event: React.MouseEvent, edge: Edge) => {
      if (!yDoc) return;
      // 3. 點擊連線後立刻斷開連線
      const yEdges = yDoc.getMap('edges');
      yEdges.delete(edge.id);
  }, [yDoc]);
  
  const handleAddNode = useCallback((type: string, label: string) => {
      if (!yDoc) return;
      const yNodes = yDoc.getMap('nodes');
      const id = `${type}-${Date.now()}`;
      
      let data: any = { label };
      if (type === 'generator') {
          data = { 
            ...data, 
            prompt: '', 
            quantity: '1',
          };
          
          // Pre-populate with first available model if possible
          if (imageModels.length > 0) {
            const model = imageModels[0];
            const initialParams: Record<string, any> = {};
            model.config.forEach(p => {
              initialParams[p.label] = p.defaultValue;
            });
            data = {
              ...data,
              modelId: model.id,
              modelName: model.name,
              modelPoints: model.points,
              modelParams: model.config,
              params: initialParams
            };
          }
      }
      if (type === 'text') {
          data = { ...data, text: label } as any;
      }

      // Calculate center position
      const center = screenToFlowPosition({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
      });

      const newNode = {
        id,
        position: center,
        data,
        type, 
      };
      yNodes.set(id, newNode);
  }, [yDoc, screenToFlowPosition, imageModels]);

  const addNodes = useCallback((newNodes: Node[]) => {
      if (!yDoc) return;
      const yNodes = yDoc.getMap('nodes');
      newNodes.forEach(node => {
          yNodes.set(node.id, node);
      });
  }, [yDoc]);

  const addEdges = useCallback((newEdges: Edge[]) => {
      if (!yDoc) return;
      const yEdges = yDoc.getMap('edges');
      newEdges.forEach(edge => {
          yEdges.set(edge.id, edge);
      });
  }, [yDoc]);

  return (
    <NodeContext.Provider value={{ updateNodeData, addNodes, addEdges, projectId, imageModels }}>
        <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onEdgeClick={onEdgeClick}
        nodeTypes={nodeTypes}
        fitView
        >
        <Background />
        <Controls />
        <Toolbar onAddNode={handleAddNode} />
        </ReactFlow>
    </NodeContext.Provider>
  );
}

export default function FlowCanvas({ roomId = 'main-room', currentUser, projectId }: { roomId?: string, currentUser?: any, projectId?: string }) {
  return (
    <div style={{ width: '100%', height: '100%' }}>
      <ReactFlowProvider>
        <FlowCanvasInner roomId={roomId} currentUser={currentUser} projectId={projectId} />
      </ReactFlowProvider>
    </div>
  );
}
