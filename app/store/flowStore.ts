import { create } from 'zustand';
import { temporal } from 'zundo';
import {
  type Node,
  type Edge,
  type NodeChange,
  type EdgeChange,
  type Connection,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
} from '@xyflow/react';
import {
  type FileOperationData,
  type CodeBlockData,
  type TerminalCommandData,
  type HumanReviewData,
} from '@/app/components/nodes';

// Define union type for node data
type NodeData = FileOperationData | CodeBlockData | TerminalCommandData | HumanReviewData;

// Execution state types
export type ExecutionStatus = 'idle' | 'running' | 'paused' | 'completed' | 'error';

export interface LogEntry {
  id: string;
  timestamp: Date;
  nodeId: string;
  nodeType: 'fileOperation' | 'codeBlock' | 'terminalCommand' | 'humanReview' | 'system';
  level: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

// Layout constants for proper node spacing
const NODE_WIDTH = 320; // Approximate width of nodes
const NODE_HEIGHT = 200; // Approximate height of nodes
const HORIZONTAL_SPACING = 400; // Horizontal spacing between nodes
const VERTICAL_SPACING = 250; // Vertical spacing between nodes
const START_X = 100; // Starting X position
const START_Y = 100; // Starting Y position

// Helper function to calculate node positions for a workflow
const calculateNodePositions = (nodes: Node[], edges: Edge[]): { [nodeId: string]: { x: number; y: number } } => {
  const positions: { [nodeId: string]: { x: number; y: number } } = {};
  
  // For now, let's use a simple horizontal layout for all nodes
  // This ensures no overlapping and clear spacing
  nodes.forEach((node, index) => {
    positions[node.id] = {
      x: START_X + (index * HORIZONTAL_SPACING),
      y: START_Y
    };
  });
  
  return positions;
};

// Initial nodes demonstrating different workflow steps
const initialNodes: Node<NodeData>[] = [
  {
    id: '1',
    type: 'fileOperation',
    position: { x: 100, y: 100 },
    data: {
      label: 'Create Component File',
      operation: 'CREATE',
      filePath: 'src/components/Button.tsx',
    },
  },
  {
    id: '2',
    type: 'codeBlock',
    position: { x: 500, y: 100 },
    data: {
      label: 'Add Button Component',
      targetFile: 'src/components/Button.tsx',
      code: `import React from 'react';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
}

export const Button: React.FC<ButtonProps> = ({ children, onClick }) => {
  return (
    <button 
      className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
      onClick={onClick}
    >
      {children}
    </button>
  );
};`,
    },
  },
  {
    id: '3',
    type: 'terminalCommand',
    position: { x: 900, y: 100 },
    data: {
      label: 'Install Dependencies',
      command: 'npm install react-icons',
    },
  },
  {
    id: '4',
    type: 'humanReview',
    position: { x: 1300, y: 100 },
    data: {
      label: 'Review Implementation',
      prompt: 'Please review the component implementation before proceeding',
    },
  },
  {
    id: '5',
    type: 'fileOperation',
    position: { x: 1700, y: 100 },
    data: {
      label: 'Update Package.json',
      operation: 'MODIFY',
      filePath: 'package.json',
    },
  },
];

// Initial edges connecting the nodes
const initialEdges: Edge[] = [
  {
    id: 'e1-2',
    source: '1',
    target: '2',
    type: 'smoothstep',
    animated: false,
  },
  {
    id: 'e2-3',
    source: '2',
    target: '3',
    type: 'smoothstep',
    animated: true,
  },
  {
    id: 'e3-4',
    source: '3',
    target: '4',
    type: 'smoothstep',
    animated: false,
  },
  {
    id: 'e4-5',
    source: '4',
    target: '5',
    type: 'smoothstep',
    animated: false,
  },
];

// Store state interface with overloaded updateNode
interface FlowState {
  nodes: Node<NodeData>[];
  edges: Edge[];
  setNodes: (nodes: Node<NodeData>[]) => void;
  setEdges: (edges: Edge[]) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  addNode: (node: Node<NodeData>) => void;
  updateNode: {
    (id: string, data: Partial<FileOperationData>): void;
    (id: string, data: Partial<CodeBlockData>): void;
    (id: string, data: Partial<TerminalCommandData>): void;
    (id: string, data: Partial<HumanReviewData>): void;
  };
  deleteNode: (id: string) => void;
  deleteEdge: (id: string) => void;
  resetFlow: () => void;
  autoLayout: () => void;
  // Execution state
  executionStatus: ExecutionStatus;
  currentExecutingNodeId: string | null;
  executionLogs: LogEntry[];
  executionQueue: string[];
  isPausedForReview: boolean;
  pendingReviewNodeId: string | null;
  executionIndex: number;
  // Execution actions
  startExecution: () => void;
  pauseExecution: () => void;
  resumeExecution: () => void;
  stopExecution: () => void;
  addExecutionLog: (log: Omit<LogEntry, 'id' | 'timestamp'>) => void;
  clearExecutionLogs: () => void;
  setCurrentExecutingNode: (nodeId: string | null) => void;
  // Additional actions
  updateEdge: (id: string, updates: Partial<Edge>) => void;
  exportLogs: (format?: 'json' | 'txt') => string;
  // Dev-only helpers (conditionally added in store creation)
  exportState?: () => string;
  resetToInitialState?: () => void;
  // Console height management
  consoleHeight: number;
  setConsoleHeight: (height: number) => void;
}

// Create the Zustand store with temporal middleware for undo/redo
export const useFlowStore = create<FlowState>()(
  temporal<FlowState>(
    (set, get) => ({
      // Initial state
      nodes: initialNodes,
      edges: initialEdges,
      
      // Execution state initial values
      executionStatus: 'idle',
      currentExecutingNodeId: null,
      executionLogs: [],
      executionQueue: [],
      isPausedForReview: false,
      pendingReviewNodeId: null,
      executionIndex: 0,
      // Console height state
      consoleHeight: 192, // Default 12rem (192px), which is h-48 in Tailwind
      setConsoleHeight: (height) => set({ consoleHeight: Math.max(128, Math.min(640, height)) }), // Min 128px (h-32), Max 640px (h-80)

      // Actions
      setNodes: (nodes) => {
        console.log('Store: Setting nodes:', nodes);
        nodes.forEach(node => {
          if (node.type === 'codeBlock') {
            const codeData = node.data as CodeBlockData;
            console.log('Store: CodeBlock node data:', {
              id: node.id,
              code: codeData.code,
              codeLength: codeData.code?.length,
              codeType: typeof codeData.code
            });
          }
        });
        set({ nodes });
      },
      
      setEdges: (edges) => set({ edges }),
      
      onNodesChange: (changes) => {
        // Debug logging for selection changes
        const selectionChanges = changes.filter(c => c.type === 'select');
        if (selectionChanges.length > 0) {
          console.log('Selection changes detected:', selectionChanges);
        }
        
        // Detect dragging changes to avoid flooding undo history
        const isDragging = changes.some(c => c.type === 'position' && c.dragging);
        const wasDragging = changes.some(c => c.type === 'position' && c.dragging === false);
        
        // Pause temporal recording when dragging starts
        if (isDragging) {
          useFlowStore.temporal.getState().pause();
        }
        
        // Resume temporal recording when dragging ends
        if (wasDragging) {
          useFlowStore.temporal.getState().resume();
        }
        
        set((state) => {
          const updatedNodes = applyNodeChanges(changes, state.nodes) as Node<NodeData>[];
          
          // Debug logging for codeBlock nodes after changes
          updatedNodes.forEach(node => {
            if (node.type === 'codeBlock') {
              const codeData = node.data as CodeBlockData;
              console.log('CodeBlock node after change:', {
                nodeId: node.id,
                hasCode: !!codeData.code,
                codeLength: codeData.code?.length,
                data: node.data
              });
            }
          });
          
          return { nodes: updatedNodes };
        });
        
        // Ensure snapshot is recorded at the end by resuming before final set
        if (wasDragging) {
          useFlowStore.temporal.getState().resume();
        }
      },
      
      onEdgesChange: (changes) => {
        set((state) => ({
          edges: applyEdgeChanges(changes, state.edges),
        }));
      },
      
      onConnect: (connection) => {
        set((state) => ({
          edges: addEdge(connection, state.edges),
        }));
      },
      
      addNode: (node) => {
        set((state) => {
          // Check if the new node would overlap with existing nodes
          const overlappingNode = state.nodes.find(existingNode => {
            const dx = Math.abs(existingNode.position.x - node.position.x);
            const dy = Math.abs(existingNode.position.y - node.position.y);
            return dx < NODE_WIDTH && dy < NODE_HEIGHT;
          });
          
          // If overlapping, adjust position
          let adjustedPosition = node.position;
          if (overlappingNode) {
            // Find a non-overlapping position
            let attempts = 0;
            const maxAttempts = 10;
            
            while (attempts < maxAttempts) {
              const testX = START_X + (attempts * HORIZONTAL_SPACING);
              const testY = START_Y + Math.floor(attempts / 3) * VERTICAL_SPACING;
              
              const hasOverlap = state.nodes.some(existingNode => {
                const dx = Math.abs(existingNode.position.x - testX);
                const dy = Math.abs(existingNode.position.y - testY);
                return dx < NODE_WIDTH && dy < NODE_HEIGHT;
              });
              
              if (!hasOverlap) {
                adjustedPosition = { x: testX, y: testY };
                break;
              }
              
              attempts++;
            }
          }
          
          return {
            nodes: [...state.nodes, { ...node, position: adjustedPosition }],
          };
        });
      },
      
      updateNode: (id, data) => {
        console.log('Store: updateNode called:', { id, data });
        set((state) => ({
          nodes: state.nodes.map((node) => {
            if (node.id === id) {
              // Narrow the data type based on the current node's type
              const currentNode = node;
              let mergedData: NodeData;
              
              switch (currentNode.type) {
                case 'fileOperation':
                  mergedData = { ...currentNode.data, ...data } as FileOperationData;
                  break;
                case 'codeBlock':
                  mergedData = { ...currentNode.data, ...data } as CodeBlockData;
                  console.log('Store: CodeBlock update:', {
                    nodeId: id,
                    originalCode: currentNode.data.code,
                    newData: data,
                    mergedCode: mergedData.code,
                    codeLength: mergedData.code?.length
                  });
                  break;
                case 'terminalCommand':
                  mergedData = { ...currentNode.data, ...data } as TerminalCommandData;
                  break;
                case 'humanReview':
                  mergedData = { ...currentNode.data, ...data } as HumanReviewData;
                  break;
                default:
                  mergedData = currentNode.data;
              }
              
              return { ...node, data: mergedData };
            }
            return node;
          }),
        }));
      },
      
      updateEdge: (id, updates) => {
        set((state) => ({
          edges: state.edges.map((edge) => {
            if (edge.id === id) {
              return { ...edge, ...updates };
            }
            return edge;
          }),
        }));
      },
      
      deleteNode: (id) => {
        set((state) => ({
          nodes: state.nodes.filter((node) => node.id !== id),
          edges: state.edges.filter(
            (edge) => edge.source !== id && edge.target !== id
          ),
        }));
      },
      
      deleteEdge: (id) => {
        set((state) => ({
          edges: state.edges.filter((edge) => edge.id !== id),
        }));
      },
      
      resetFlow: () => {
        set({
          nodes: [...initialNodes.map(node => ({ ...node, data: { ...node.data } }))],
          edges: [...initialEdges],
        });
      },
      
      autoLayout: () => {
        set((state) => {
          const calculatedPositions = calculateNodePositions(state.nodes, state.edges);
          
          const updatedNodes = state.nodes.map(node => ({
            ...node,
            position: calculatedPositions[node.id] || node.position
          }));
          
          return { nodes: updatedNodes };
        });
      },
      
      // Execution actions
      startExecution: () => {
        const state = get();
        const { nodes, edges } = state;
        
        // Topological sort to determine execution order
        const inDegree = new Map<string, number>();
        const adjList = new Map<string, string[]>();
        
        // Initialize all nodes
        nodes.forEach(node => {
          inDegree.set(node.id, 0);
          adjList.set(node.id, []);
        });
        
        // Build adjacency list and in-degree map
        edges.forEach(edge => {
          const target = edge.target;
          inDegree.set(target, (inDegree.get(target) || 0) + 1);
          
          const sourceList = adjList.get(edge.source) || [];
          sourceList.push(target);
          adjList.set(edge.source, sourceList);
        });
        
        // Kahn's algorithm for topological sort
        const queue: string[] = [];
        const sorted: string[] = [];
        
        // Find all nodes with in-degree 0
        inDegree.forEach((degree, nodeId) => {
          if (degree === 0) {
            queue.push(nodeId);
          }
        });
        
        while (queue.length > 0) {
          const nodeId = queue.shift()!;
          sorted.push(nodeId);
          
          // Process neighbors
          const neighbors = adjList.get(nodeId) || [];
          neighbors.forEach(neighborId => {
            const degree = (inDegree.get(neighborId) || 0) - 1;
            inDegree.set(neighborId, degree);
            
            if (degree === 0) {
              queue.push(neighborId);
            }
          });
        }
        
        // Validate no cycles - check immediately after Kahn loop
        if (sorted.length !== nodes.length) {
          console.error('Cycle detected in workflow graph');
          set({ 
            executionStatus: 'error',
            executionLogs: [{
              id: crypto.randomUUID(),
              timestamp: new Date(),
              nodeId: '',
              nodeType: 'system',
              level: 'error',
              message: 'ERROR: Cycle detected in workflow graph. Cannot execute.',
            }],
          });
          return;
        }
        
        // Set execution state
        set({
          executionStatus: 'running',
          executionQueue: sorted,
          executionLogs: [],
          currentExecutingNodeId: null,
          isPausedForReview: false,
          pendingReviewNodeId: null,
          executionIndex: 0,
        });
      },
      
      pauseExecution: () => {
        const state = get();
        set({
          executionStatus: 'paused',
          isPausedForReview: true,
          pendingReviewNodeId: state.currentExecutingNodeId,
        });
      },
      
      resumeExecution: () => {
        set({
          executionStatus: 'running',
          isPausedForReview: false,
          pendingReviewNodeId: null,
        });
      },
      
      stopExecution: () => {
        set({
          executionStatus: 'idle',
          currentExecutingNodeId: null,
          isPausedForReview: false,
          pendingReviewNodeId: null,
          executionQueue: [],
          executionIndex: 0,
        });
      },
      
      addExecutionLog: (log) => {
        const newLog: LogEntry = {
          ...log,
          id: crypto.randomUUID(),
          timestamp: new Date(),
        };
        
        set((state) => ({
          executionLogs: [...state.executionLogs, newLog],
        }));
      },
      
      clearExecutionLogs: () => {
        set({ executionLogs: [] });
      },
      
      setCurrentExecutingNode: (nodeId) => {
        set({ currentExecutingNodeId: nodeId });
      },
      
      // Additional utility functions
      exportLogs: (format: 'json' | 'txt' = 'txt') => {
        const state = get();
        const logs = state.executionLogs;
        
        if (format === 'json') {
          return JSON.stringify(logs, null, 2);
        } else {
          return logs.map(log => 
            `[${log.timestamp.toISOString()}] ${log.level.toUpperCase()}: ${log.message} (${log.nodeType})`
          ).join('\n');
        }
      },
      
      // Debug helpers (only in development)
      ...(process.env.NODE_ENV === 'development' && {
        exportState: () => {
          const state = get();
          return JSON.stringify(state, null, 2);
        },
        
        resetToInitialState: () => {
          set({
            nodes: [...initialNodes.map(node => ({ ...node, data: { ...node.data } }))],
            edges: [...initialEdges],
            executionStatus: 'idle',
            executionQueue: [],
            executionIndex: 0,
            currentExecutingNodeId: null,
            isPausedForReview: false,
            pendingReviewNodeId: null,
            executionLogs: [],
            consoleHeight: 192,
          });
        },
      }),
    }),
    {
      // Temporal middleware options
      limit: 50,  // Keep last 50 history states
      partialize: (state) => ({ 
        nodes: state.nodes, 
        edges: state.edges,
        consoleHeight: state.consoleHeight,
      } as FlowState),
    }
  )
);

// Export types for use in other files
export type { NodeData, FlowState };
