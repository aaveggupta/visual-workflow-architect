import React, { memo } from 'react';
import { Handle, Position, NodeProps, Node } from '@xyflow/react';

export interface CodeBlockData extends Record<string, unknown> {
  targetFile: string;
  code: string;
  label?: string;
}

const CodeBlockNode: React.FC<NodeProps<Node<CodeBlockData & { executing?: boolean; paused?: boolean }>>> = ({ data, selected }) => {
  // Store original data as fallback
  const originalData = React.useRef<CodeBlockData | null>(null);
  
  // Debug logging to track data changes
  console.log('CodeBlockNode render:', { 
    data, 
    selected, 
    codeLength: data?.code?.length,
    hasOriginalData: !!originalData.current,
    originalCodeLength: originalData.current?.code?.length
  });
  
  // Update ref when we have valid data
  if (data?.code && typeof data.code === 'string' && data.code !== 'No code provided') {
    originalData.current = data as CodeBlockData;
  }
  
  // Use current data or fallback to original
  const safeData = data?.code && data.code !== 'No code provided' ? data : originalData.current;
  
  // More robust data extraction with fallbacks
  const code = safeData?.code || 'No code provided';
  const targetFile = safeData?.targetFile || 'No target file specified';
  const label = safeData?.label || 'Code Block';
  const isExecuting = Boolean(data?.executing);
  const isPaused = Boolean(data?.paused);
  
  // Ensure code is always a string
  const safeCode = typeof code === 'string' ? code : String(code);

  const codeLines = safeCode.split('\n').length;
  const maxLines = 8; // Show up to 8 lines
  const codeLinesArray = safeCode.split('\n');
  const shouldTruncate = codeLinesArray.length > maxLines;
  const displayCode = shouldTruncate 
    ? codeLinesArray.slice(0, maxLines).join('\n') 
    : safeCode;

  return (
    <div 
      data-executing={isExecuting}
      data-paused={isPaused}
      className={`bg-purple-50 border-2 border-purple-500 shadow-md hover:shadow-lg transition-all duration-200 w-80 p-4 rounded-lg ${
        selected ? 'ring-2 ring-purple-500 ring-offset-1' : ''
      }`}
      aria-label="Code block node"
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 bg-purple-500 border-2 border-white"
      />
      
      <div className="flex flex-col space-y-3">
        <div className="flex items-center space-x-2">
          <span className="text-purple-600 text-lg">💻</span>
          <span className="text-purple-900 font-semibold text-sm">
            {label}
          </span>
        </div>
        
        <div className="bg-purple-100 rounded px-2 py-1 border border-purple-200">
          <div className="text-xs text-purple-700 font-mono truncate" title={targetFile}>
            📁 {targetFile}
          </div>
        </div>
        
        <div className="bg-gray-900 rounded-lg p-3 border border-gray-700 shadow-inner">
          <pre className="text-gray-100 font-mono text-xs leading-relaxed whitespace-pre-wrap">
            <code>{displayCode || 'No code content available'}</code>
          </pre>
          {shouldTruncate && (
            <div className="text-xs text-gray-400 mt-2 text-center border-t border-gray-700 pt-2">
              Showing {maxLines} of {codeLines} lines
            </div>
          )}
        </div>
      </div>
      
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 bg-purple-500 border-2 border-white"
      />
    </div>
  );
};

export default memo(CodeBlockNode);
