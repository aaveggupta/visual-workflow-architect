'use client';

import React, { useState } from 'react';
import type { NodeType } from './nodes';

interface PaletteItem {
  type: NodeType;
  label: string;
  icon: string;
  description: string;
  colorClasses: string;
}

const PALETTE_ITEMS: PaletteItem[] = [
  {
    type: 'fileOperation',
    label: 'File Operation',
    icon: '📄',
    description: 'Create, modify, or delete files',
    colorClasses: 'bg-blue-50 border-blue-300 text-blue-900 hover:bg-blue-100 dark:bg-blue-900/20 dark:border-blue-600 dark:text-blue-100 dark:hover:bg-blue-900/30',
  },
  {
    type: 'codeBlock',
    label: 'Code Block',
    icon: '💻',
    description: 'Add or modify code',
    colorClasses: 'bg-purple-50 border-purple-300 text-purple-900 hover:bg-purple-100 dark:bg-purple-900/20 dark:border-purple-600 dark:text-purple-100 dark:hover:bg-purple-900/30',
  },
  {
    type: 'terminalCommand',
    label: 'Terminal Command',
    icon: '⚡',
    description: 'Run terminal commands',
    colorClasses: 'bg-green-50 border-green-300 text-green-900 hover:bg-green-100 dark:bg-green-900/20 dark:border-green-600 dark:text-green-100 dark:hover:bg-green-900/30',
  },
  {
    type: 'humanReview',
    label: 'Human Review',
    icon: '✋',
    description: 'Require human approval',
    colorClasses: 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100 dark:bg-amber-900/20 dark:border-amber-600 dark:text-amber-100 dark:hover:bg-amber-900/30',
  },
];

const NodePalette: React.FC = () => {
  const [draggedItem, setDraggedItem] = useState<NodeType | null>(null);
  
  const onDragStart = (event: React.DragEvent, nodeType: NodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
    setDraggedItem(nodeType);
  };
  
  const onDragEnd = () => {
    setDraggedItem(null);
  };
  
  const onKeyDown = (event: React.KeyboardEvent, nodeType: NodeType) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      // For keyboard users, we could show a tooltip or modal to add the node
      // For now, we'll just focus the element
      const element = event.currentTarget as HTMLElement;
      element.blur();
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
        Node Palette
      </h2>
      <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
        Drag nodes onto the canvas
      </p>

      <div className="space-y-2">
        {PALETTE_ITEMS.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <div className="text-4xl mb-2">📭</div>
            <p>No node types available</p>
          </div>
        ) : (
          PALETTE_ITEMS.map((item) => (
            <div
              key={item.type}
              draggable={true}
              onDragStart={(e) => onDragStart(e, item.type)}
              onDragEnd={onDragEnd}
              onKeyDown={(e) => onKeyDown(e, item.type)}
              className={`cursor-grab active:cursor-grabbing rounded-lg border-2 p-3 transition-all duration-200 hover:shadow-md hover:scale-[1.02] active:scale-95 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
                draggedItem === item.type ? 'opacity-50 scale-95' : ''
              } ${item.colorClasses}`}
              role="button"
              tabIndex={0}
              aria-label={`Drag to add ${item.label} node`}
              title={`${item.label}: ${item.description}`}
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{item.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm">{item.label}</div>
                  <div className="text-xs opacity-75">{item.description}</div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NodePalette;
