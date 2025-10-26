import React from 'react';
import { Handle, Position, NodeProps, Node } from '@xyflow/react';

export interface TerminalCommandData extends Record<string, unknown> {
  command: string;
  label?: string;
}

const TerminalCommandNode: React.FC<NodeProps<Node<TerminalCommandData & { executing?: boolean; paused?: boolean }>>> = ({ data }) => {
  // Defensive defaults for missing/invalid data
  const command = typeof data?.command === 'string' ? data.command : 'No command specified';
  const label = data?.label || 'Terminal Command';
  const isExecuting = data?.executing || false;
  const isPaused = data?.paused || false;

  return (
    <div 
      data-executing={isExecuting}
      data-paused={isPaused}
      className="bg-green-50 border-2 border-dashed border-green-500 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 w-64 p-4"
      aria-label="Terminal command node"
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 bg-green-500 border-2 border-white"
      />
      
      <div className="flex flex-col space-y-3">
        <div className="flex items-center space-x-2">
          <span className="text-green-600 text-lg">⚡</span>
          <span className="text-green-900 font-semibold text-sm">
            {label}
          </span>
        </div>
        
        <div className="bg-gray-900 rounded p-3 border border-gray-700">
          <div className="text-green-400 font-mono text-sm break-words">
            <span className="text-green-300">$ </span>
            {command}
          </div>
        </div>
      </div>
      
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 bg-green-500 border-2 border-white"
      />
    </div>
  );
};

export default TerminalCommandNode;
