'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  type Node,
  type Edge,
  type Connection,
  type NodeTypes,
  type NodeProps,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  FileOperationNode,
  CodeBlockNode,
  TerminalCommandNode,
  HumanReviewNode,
  NodeType,
  NODE_TYPES,
  getDefaultNodeData,
  type CodeBlockData,
} from './components/nodes';
import { useFlowStore, type NodeData } from './store/flowStore';
import NodePalette from './components/NodePalette';
import PropertiesPanel from './components/PropertiesPanel';
import ExecutionConsole from './components/ExecutionConsole';


// Define custom node types with proper typing
const nodeTypes: NodeTypes = {
  fileOperation: FileOperationNode,
  codeBlock: CodeBlockNode,
  terminalCommand: TerminalCommandNode,
  humanReview: HumanReviewNode,
};

// Screen states
type ScreenState = 'prompt' | 'loading' | 'planner';

function PromptScreen({ onGenerate }: { onGenerate: (task: string) => void }) {
  const [taskDescription, setTaskDescription] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!taskDescription.trim()) {
      setError('Please enter a task description');
      return;
    }
    onGenerate(taskDescription.trim());
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-2xl w-full bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
            Visual Workflow Architect
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Transform your coding tasks into visual workflow diagrams
          </p>
        </div>

        <div className="space-y-4">
          <label htmlFor="task-description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Describe your coding task
          </label>
          <textarea
            id="task-description"
            placeholder="e.g., Create a React app with authentication and API integration"
            value={taskDescription}
            onChange={(e) => {
              setTaskDescription(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                handleSubmit();
              }
            }}
            className="w-full h-48 p-4 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-colors"
          />
          
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}
        </div>

        <button
          onClick={handleSubmit}
          className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
        >
          Generate Workflow
        </button>

        <p className="text-xs text-center text-gray-500 dark:text-gray-400">
          Press Cmd/Ctrl + Enter to submit
        </p>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="text-center space-y-6">
        <div className="animate-spin w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
            Generating Workflow
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Creating your visual workflow from the task description...
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
      </div>
    </div>
  );
}

function WorkflowArchitectInner() {
  // Screen state management
  const [screen, setScreen] = useState<ScreenState>('prompt');
  
  const nodes = useFlowStore((s) => s.nodes);
  const edges = useFlowStore((s) => s.edges);
  const { setNodes, setEdges, onNodesChange, onEdgesChange, onConnect, addNode, autoLayout } = useFlowStore((s) => ({ 
    setNodes: s.setNodes, 
    setEdges: s.setEdges, 
    onNodesChange: s.onNodesChange, 
    onEdgesChange: s.onEdgesChange, 
    onConnect: s.onConnect,
    addNode: s.addNode,
    autoLayout: s.autoLayout,
  }));
  
  // Execution state
  const executionStatus = useFlowStore((s) => s.executionStatus);
  const currentExecutingNodeId = useFlowStore((s) => s.currentExecutingNodeId);
  const isPausedForReview = useFlowStore((s) => s.isPausedForReview);
  const pendingReviewNodeId = useFlowStore((s) => s.pendingReviewNodeId);
  const executionQueue = useFlowStore((s) => s.executionQueue);
  const executionIndex = useFlowStore((s) => s.executionIndex);
  const startExecution = useFlowStore((s) => s.startExecution);
  const pauseExecution = useFlowStore((s) => s.pauseExecution);
  const resumeExecution = useFlowStore((s) => s.resumeExecution);
  const stopExecution = useFlowStore((s) => s.stopExecution);
  const addExecutionLog = useFlowStore((s) => s.addExecutionLog);
  const setCurrentExecutingNode = useFlowStore((s) => s.setCurrentExecutingNode);
  const consoleHeight = useFlowStore((s) => s.consoleHeight);
  const setConsoleHeight = useFlowStore((s) => s.setConsoleHeight);
  
  // Reactive temporal state using subscription
  const [undo, setUndo] = useState(() => useFlowStore.temporal.getState().undo);
  const [redo, setRedo] = useState(() => useFlowStore.temporal.getState().redo);
  const [canUndo, setCanUndo] = useState(() => useFlowStore.temporal.getState().pastStates.length > 0);
  const [canRedo, setCanRedo] = useState(() => useFlowStore.temporal.getState().futureStates.length > 0);
  
  // Subscribe to temporal state changes for reactive updates
  useEffect(() => {
    const unsubscribe = useFlowStore.temporal.subscribe((state) => {
      setUndo(() => state.undo);
      setRedo(() => state.redo);
      setCanUndo(state.pastStates.length > 0);
      setCanRedo(state.futureStates.length > 0);
    });
    
    return unsubscribe;
  }, []);

  // Console height persistence - restore from localStorage on mount
  useEffect(() => {
    const savedHeight = localStorage.getItem('consoleHeight');
    if (savedHeight) {
      const parsedHeight = Number(savedHeight);
      // Validate within bounds before setting
      if (!isNaN(parsedHeight) && parsedHeight >= 128 && parsedHeight <= 640) {
        setConsoleHeight(parsedHeight);
      }
    } else {
      // No persisted height - apply responsive defaults
      const viewportWidth = window.innerWidth;
      let defaultHeight = 192; // Default for large screens
      
      if (viewportWidth < 640) {
        defaultHeight = 128; // Small screens
      } else if (viewportWidth < 1024) {
        defaultHeight = 160; // Medium screens
      }
      
      setConsoleHeight(defaultHeight);
    }
  }, [setConsoleHeight]);

  // Console height persistence - save to localStorage when height changes
  useEffect(() => {
    localStorage.setItem('consoleHeight', String(consoleHeight));
  }, [consoleHeight]);
  
  const [isResizing, setIsResizing] = useState<boolean>(false);

  // Get React Flow utilities
  const { screenToFlowPosition } = useReactFlow();

  // Resize handler for console
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    
    const startY = e.clientY;
    const startHeight = consoleHeight;
    
    const handleMouseMove = (moveEvent: MouseEvent) => {
      const diffY = startY - moveEvent.clientY;
      const newHeight = startHeight + diffY;
      setConsoleHeight(newHeight);
    };
    
    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [consoleHeight, setConsoleHeight]);
  
  // API call handler - called from PromptScreen
  const handleGeneratePlan = useCallback(async (taskDescription: string) => {
    // Show loading screen
    setScreen('loading');
    
    try {
      const response = await fetch('/api/generate-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ taskDescription }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate plan');
      }
      
      const data = await response.json();
      
      // Validate response structure
      if (!data.nodes || !data.edges) {
        throw new Error('Invalid response format from server');
      }
      
      // Debug: Log the generated nodes to see their structure
      console.log('Generated nodes:', data.nodes);
      data.nodes.forEach((node: Node<NodeData>) => {
        if (node.type === 'codeBlock') {
          const codeData = node.data as CodeBlockData;
          console.log('CodeBlock node:', {
            id: node.id,
            hasCode: !!codeData.code,
            codeLength: codeData.code?.length,
            codePreview: codeData.code?.substring(0, 100)
          });
        }
      });
      
      // Update the canvas with new nodes and edges
      setNodes(data.nodes);
      setEdges(data.edges);
      
      // Clear temporal history after generating a new plan to avoid cross-plan undo
      useFlowStore.temporal.getState().clear();
      
      // Show planner screen
      setScreen('planner');
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      console.error('Error generating plan:', err);
      // Show error and return to prompt screen
      alert(`Error: ${errorMessage}`);
      setScreen('prompt');
    }
  }, [setNodes, setEdges]);

  // Drag and drop handlers
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();

    const nodeType = event.dataTransfer.getData('application/reactflow') as NodeType;
    
    // Validate node type using centralized NODE_TYPES
    if (!nodeType || !NODE_TYPES.includes(nodeType)) {
      return;
    }

    // Convert screen coordinates to flow coordinates
    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    // Generate unique node ID using crypto.randomUUID()
    const id = crypto.randomUUID();

    // Get default data using centralized helper
    const defaultData = getDefaultNodeData(nodeType);

    // Create new node
    const newNode: Node<NodeData> = {
      id,
      type: nodeType,
      position,
      data: defaultData,
    };

    // Add node to the store
    addNode(newNode);
  }, [screenToFlowPosition, addNode]);

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Check for Ctrl (Windows/Linux) or Cmd (Mac)
      const isCtrlOrCmd = event.ctrlKey || event.metaKey;
      
      // Get latest values inside handler to prevent stale closures
      const temporalState = useFlowStore.temporal.getState();
      const currentCanUndo = temporalState.pastStates.length > 0;
      const currentCanRedo = temporalState.futureStates.length > 0;
      
      // Undo: Ctrl/Cmd + Z (without Shift)
      if (isCtrlOrCmd && event.key === 'z' && !event.shiftKey) {
        event.preventDefault();
        if (currentCanUndo) {
          temporalState.undo();
        }
      }
      
      // Redo: Ctrl/Cmd + Shift + Z (Windows/Linux/Mac)
      // Also support Ctrl + Y (Windows alternative)
      if (
        (isCtrlOrCmd && event.key === 'z' && event.shiftKey) ||
        (event.ctrlKey && event.key === 'y' && !event.metaKey)
      ) {
        event.preventDefault();
        if (currentCanRedo) {
          temporalState.redo();
        }
      }
    };
    
    // Add event listener to document
    document.addEventListener('keydown', handleKeyDown);
    
    // Cleanup on unmount
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
  
  // Execution loop
  useEffect(() => {
    if (executionStatus !== 'running' || isPausedForReview) return;
    
    const executeNodes = async () => {
      try {
        // Capture base index at start of execution loop
        const baseIndex = useFlowStore.getState().executionIndex;
        const remainingQueue = executionQueue.slice(baseIndex);
        
        for (let i = 0; i < remainingQueue.length; i++) {
          const nodeId = remainingQueue[i];
          
          // Compute absolute position in execution queue
          const absoluteIndex = baseIndex + i;
          
          // Check if execution was stopped (Comment 3)
          const currentStatus = useFlowStore.getState().executionStatus;
          if (currentStatus !== 'running') {
            break;
          }
          
          const node = nodes.find(n => n.id === nodeId);
          if (!node) continue;
          
          // Set current executing node
          setCurrentExecutingNode(nodeId);
          
          // Generate log message based on node type
          let logMessage = '';
          let logLevel: 'info' | 'success' | 'warning' | 'error' = 'info';
          
          switch (node.type) {
            case 'fileOperation': {
              const data = node.data as any;
              const operation = data.operation || 'OPERATION';
              const filePath = data.filePath || '';
              const operationText = operation === 'CREATE' ? 'created' : 
                                   operation === 'MODIFY' ? 'modified' : 
                                   operation === 'DELETE' ? 'deleted' : 'processed';
              logMessage = `SUCCESS: File '${filePath}' ${operationText}`;
              logLevel = 'success';
              break;
            }
            case 'codeBlock': {
              const data = node.data as any;
              const targetFile = data.targetFile || '';
              const code = data.code || '';
              const lines = code.split('\n').length;
              logMessage = `SUCCESS: Code written to '${targetFile}' (${lines} lines)`;
              logLevel = 'success';
              break;
            }
            case 'terminalCommand': {
              const data = node.data as any;
              const command = data.command || '';
              logMessage = `RUNNING: ${command}`;
              logLevel = 'info';
              addExecutionLog({ nodeId, nodeType: node.type, level: logLevel, message: logMessage });
              await new Promise(resolve => setTimeout(resolve, 500));
              
              // Check again after delay (Comment 3)
              const statusAfterDelay = useFlowStore.getState().executionStatus;
              if (statusAfterDelay !== 'running') {
                break;
              }
              
              logMessage = `SUCCESS: Command completed`;
              logLevel = 'success';
              break;
            }
            case 'humanReview': {
              const data = node.data as any;
              const prompt = data.prompt || '';
              logMessage = `PAUSED: Waiting for human review - ${prompt}`;
              logLevel = 'warning';
              break;
            }
          }
          
          // Add log entry
          addExecutionLog({ nodeId, nodeType: node.type as 'fileOperation' | 'codeBlock' | 'terminalCommand' | 'humanReview', level: logLevel, message: logMessage });
          
          // Check if Human Review node - pause and advance index to avoid re-processing on resume
          if (node.type === 'humanReview') {
            // Advance index before pausing to skip this node on resume
            useFlowStore.setState({ executionIndex: absoluteIndex + 1 });
            pauseExecution();
            return;
          }
          
          // Increment executionIndex for completed nodes
          useFlowStore.setState({ executionIndex: absoluteIndex + 1 });
          
          // Visual delay between nodes
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Check again after delay (Comment 3)
          const statusAfterDelay = useFlowStore.getState().executionStatus;
          if (statusAfterDelay !== 'running') {
            break;
          }
        }
        
        // All nodes executed - Check if execution is still running before completing
        const finalStatus = useFlowStore.getState().executionStatus;
        if (finalStatus === 'running') {
          setCurrentExecutingNode(null);
          addExecutionLog({ 
            nodeId: '', 
            nodeType: 'system', 
            level: 'success', 
            message: 'COMPLETED: Execution finished successfully' 
          });
          
          // Update status to completed and reset index
          useFlowStore.setState({ executionStatus: 'completed', executionIndex: 0 });
        }
      } catch (err) {
        console.error('Execution error:', err);
        setCurrentExecutingNode(null);
        addExecutionLog({ 
          nodeId: '', 
          nodeType: 'system', 
          level: 'error', 
          message: `ERROR: ${err instanceof Error ? err.message : 'Unknown error occurred'}` 
        });
        useFlowStore.setState({ executionStatus: 'error', executionIndex: 0 });
      }
    };
    
    executeNodes();
  }, [executionStatus, isPausedForReview, executionQueue, nodes, pauseExecution, addExecutionLog, setCurrentExecutingNode]);

  // Handle different screen states
  if (screen === 'prompt') {
    return <PromptScreen onGenerate={handleGeneratePlan} />;
  }

  if (screen === 'loading') {
    return <LoadingScreen />;
  }

  // Planner screen - full screen with header
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header Section */}
      <header className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex-shrink-0">
        <div className="max-w-full px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Visual Workflow Architect
            </h1>
            <button
              onClick={() => setScreen('prompt')}
              className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              title="Start a new workflow"
            >
              New Workflow
            </button>
          </div>
          
          <div className="flex gap-2 flex-wrap">
            {/* Undo/Redo Controls */}
            <button
              onClick={() => undo()}
              disabled={!canUndo || executionStatus !== 'idle'}
              className="px-4 py-3 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              title="Undo (Ctrl/Cmd+Z)"
              aria-label="Undo last action"
            >
              <span aria-hidden="true">↶</span>
              <span>Undo</span>
            </button>
            
            <button
              onClick={() => redo()}
              disabled={!canRedo || executionStatus !== 'idle'}
              className="px-4 py-3 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              title="Redo (Ctrl/Cmd+Shift+Z)"
              aria-label="Redo last undone action"
            >
              <span aria-hidden="true">↷</span>
              <span>Redo</span>
            </button>
            
            {/* Auto Layout Button */}
            <button
              onClick={autoLayout}
              disabled={nodes.length === 0}
              className="px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              title="Automatically arrange nodes to prevent overlapping"
              aria-label="Auto layout nodes"
            >
              <span aria-hidden="true">📐</span>
              <span>Auto Layout</span>
            </button>
            
            {/* Simulate Execution Button */}
            <button
              onClick={startExecution}
              disabled={executionStatus === 'running' || executionStatus === 'paused' || nodes.length === 0}
              className="px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              title="Run execution simulation"
              aria-label="Simulate execution"
            >
              {executionStatus === 'running' ? (
                <>
                  <span aria-hidden="true" className="animate-pulse">▶</span>
                  <span>Running ({executionIndex + 1}/{executionQueue.length} nodes)</span>
                </>
              ) : (
                <>
                  <span aria-hidden="true">▶</span>
                  <span>Simulate Execution</span>
                </>
              )}
            </button>
            
            {/* Stop Execution Button */}
            {(executionStatus === 'running' || executionStatus === 'paused') && (
              <button
                onClick={stopExecution}
                className="px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 flex items-center gap-2"
                title="Stop execution"
                aria-label="Stop execution"
              >
                <span aria-hidden="true">■</span>
                <span>Stop</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area - Three Column Layout */}
      <main className="flex-1 flex min-h-0">
        {/* Node Palette - Left Sidebar */}
        <aside className="w-56 md:w-64 lg:w-72 transition-all duration-200 overflow-y-auto panel-container border-r border-gray-200 dark:border-gray-700">
          <NodePalette />
        </aside>

        {/* Canvas Area - Center */}
        <section className="flex-1 bg-white dark:bg-gray-900 p-6 min-w-0 relative">
          {/* Empty State Overlay */}
          {nodes.length === 0 && (
            <div className="absolute inset-6 flex items-center justify-center pointer-events-none z-10">
              <div className="text-center space-y-4 animate-fade-in">
                <div className="text-6xl">🎨</div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    No Workflow Yet
                  </h2>
                  <div className="text-gray-600 dark:text-gray-400 space-y-1">
                    <p>Drag nodes from the palette to build your workflow</p>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div className="h-full w-full" style={{ height: '100%' }}>
            <ReactFlow
              nodes={nodes.map(node => {
                const isExecuting = currentExecutingNodeId === node.id;
                const isPaused = isPausedForReview && pendingReviewNodeId === node.id;
                
                // Build className for React Flow wrapper
                let className = '';
                if (isExecuting) className = 'rf-executing';
                else if (isPaused) className = 'rf-paused';
                
                const nodeData = {
                  ...node.data,
                  executing: isExecuting,
                  paused: isPaused,
                };
                
                // Debug logging for codeBlock nodes
                if (node.type === 'codeBlock') {
                  const codeData = nodeData as CodeBlockData;
                  console.log('Processing codeBlock node:', {
                    nodeId: node.id,
                    originalData: node.data,
                    processedData: nodeData,
                    hasCode: !!codeData.code,
                    codeLength: codeData.code?.length
                  });
                }
                
                return {
                  ...node,
                  className,
                  data: nodeData,
                };
              })}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onDragOver={onDragOver}
              onDrop={onDrop}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              minZoom={0.1}
              maxZoom={4}
              defaultEdgeOptions={{ type: 'smoothstep', animated: false }}
              multiSelectionKeyCode="Shift"
              deleteKeyCode={['Backspace', 'Delete']}
              zoomOnScroll={false}
              selectionOnDrag
              className="bg-gray-50 dark:bg-gray-900"
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={16}
                size={1}
                color="#6b7280"
              />
              <Controls
                position="top-left"
                showZoom={true}
                showFitView={true}
                showInteractive={true}
              />
              <MiniMap
                position="bottom-right"
                zoomable
                pannable
                nodeColor="#3b82f6"
                maskColor="rgba(0, 0, 0, 0.1)"
                style={{ height: 120, width: 200 }}
              />
            </ReactFlow>
          </div>
        </section>

        {/* Properties Panel - Right Sidebar */}
        <aside className="w-56 md:w-64 lg:w-72 transition-all duration-200 overflow-y-auto panel-container border-l border-gray-200 dark:border-gray-700">
          <PropertiesPanel key={`properties-${nodes.length}-${nodes.map(n => n.id).join('-')}`} />
        </aside>
      </main>

      {/* Console Panel - Bottom */}
      <section className="border-t border-gray-700 flex-shrink-0 relative min-h-[128px] max-h-[640px]" style={{ height: `${consoleHeight}px` }}>
        <div 
          className="absolute top-0 left-0 right-0 h-1 bg-gray-600 hover:bg-blue-500 cursor-ns-resize transition-colors z-10"
          onMouseDown={handleResizeStart}
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize console"
        >
          <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 w-12 h-0.5 bg-gray-400 rounded"></div>
        </div>
        <ExecutionConsole />
      </section>
    </div>
  );
}

export default function WorkflowArchitect() {
  return (
    <ReactFlowProvider>
      <WorkflowArchitectInner />
    </ReactFlowProvider>
  );
}