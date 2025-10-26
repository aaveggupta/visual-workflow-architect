import React from 'react';
import { Handle, Position, NodeProps, Node } from '@xyflow/react';

export interface HumanReviewData extends Record<string, unknown> {
  prompt: string;
  label?: string;
}

const HumanReviewNode: React.FC<NodeProps<Node<HumanReviewData & { executing?: boolean; paused?: boolean }>>> = ({ data }) => {
  // Defensive defaults for missing/invalid data
  const prompt = typeof data?.prompt === 'string' ? data.prompt : 'No review prompt provided';
  const label = data?.label || 'Human Review';
  const isExecuting = data?.executing || false;
  const isPaused = data?.paused || false;

  return (
    <div 
      data-executing={isExecuting}
      data-paused={isPaused}
      className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-400 shadow-lg hover:shadow-xl transition-all duration-200 w-72 rounded-lg p-4"
      role="alert"
      aria-label="Human review node"
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-4 h-4 bg-amber-500 border-2 border-white"
      />
      
      <div className="flex flex-col space-y-3">
        {/* Header with icon and title */}
        <div className="flex items-center space-x-2">
          <span className="text-amber-600 text-xl">✋</span>
          <span className="text-amber-900 font-bold text-base">
            {label}
          </span>
        </div>
        
        {/* Review Required Badge - Improved styling */}
        <div className="bg-gradient-to-r from-red-500 to-red-600 text-white rounded-md px-3 py-2 shadow-sm">
          <div className="flex items-center justify-center space-x-1">
            <span className="text-sm">⚠️</span>
            <span className="text-sm font-bold tracking-wide">
              REVIEW REQUIRED
            </span>
          </div>
        </div>
        
        {/* Prompt content */}
        <div className="bg-white rounded-lg p-3 border border-amber-200 shadow-sm">
          <div className="text-amber-900 text-sm leading-relaxed">
            {prompt}
          </div>
        </div>
      </div>
      
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-4 h-4 bg-amber-500 border-2 border-white"
      />
    </div>
  );
};

export default HumanReviewNode;
