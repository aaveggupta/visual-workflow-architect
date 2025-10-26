import React from 'react';
import { Handle, Position, NodeProps, Node } from '@xyflow/react';

export interface FileOperationData extends Record<string, unknown> {
  operation: 'CREATE' | 'MODIFY' | 'DELETE';
  filePath: string;
  label?: string;
}

const FileOperationNode: React.FC<NodeProps<Node<FileOperationData & { executing?: boolean; paused?: boolean }>>> = ({ data }) => {
  // Defensive defaults for missing/invalid data
  const operation = data?.operation || 'UNKNOWN';
  const filePath = data?.filePath || 'No file path specified';
  const label = data?.label || 'File Operation';
  const isExecuting = data?.executing || false;
  const isPaused = data?.paused || false;

  const getOperationColor = (operation: string) => {
    switch (operation) {
      case 'CREATE':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'MODIFY':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'DELETE':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div 
      data-executing={isExecuting}
      data-paused={isPaused}
      className="bg-blue-50 border-l-4 border-blue-500 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 w-64 p-4"
      aria-label="File operation node"
      role="group"
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 bg-blue-500 border-2 border-white"
      />
      
      <div className="flex flex-col space-y-2">
        <div className="flex items-center space-x-2">
          <span className="text-blue-600 text-lg">📄</span>
          <span className="text-blue-900 font-semibold text-sm">
            {label}
          </span>
        </div>
        
        <div className={`px-2 py-1 rounded text-xs font-medium border ${getOperationColor(operation)}`}>
          {operation}
        </div>
        
        <div className="bg-white rounded p-2 border border-blue-200">
          <div className="text-xs text-blue-700 font-mono truncate" title={filePath}>
            {filePath}
          </div>
        </div>
      </div>
      
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 bg-blue-500 border-2 border-white"
      />
    </div>
  );
};

export default FileOperationNode;
