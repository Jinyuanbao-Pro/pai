import React, { createContext, useContext } from 'react';
import { Node, Edge } from '@xyflow/react';

export interface ModelParam {
  label: string;
  displayName: string;
  type: 'select' | 'input' | 'switch';
  options: string;
  defaultValue: string;
  visible: boolean;
}

export interface ModelSnapshot {
  id: string;
  name: string;
  model_id: string;
  points: number;
  config: ModelParam[];
}

type NodeContextType = {
    updateNodeData: (id: string, data: Record<string, any>) => void;
    addNodes: (nodes: Node[]) => void;
    addEdges: (edges: Edge[]) => void;
    projectId?: string;
    imageModels: ModelSnapshot[];
};

export const NodeContext = createContext<NodeContextType>({
    updateNodeData: () => {},
    addNodes: () => {},
    addEdges: () => {},
    imageModels: [],
});

export const useNodeContext = () => useContext(NodeContext);

export const useNodeUpdater = () => {
    const { updateNodeData } = useContext(NodeContext);
    return updateNodeData;
};
