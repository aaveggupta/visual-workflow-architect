// Type Imports
import type { FileOperationData } from './FileOperationNode';
import type { CodeBlockData } from './CodeBlockNode';
import type { TerminalCommandData } from './TerminalCommandNode';
import type { HumanReviewData } from './HumanReviewNode';

// Node Components
export { default as FileOperationNode } from './FileOperationNode';
export { default as CodeBlockNode } from './CodeBlockNode';
export { default as TerminalCommandNode } from './TerminalCommandNode';
export { default as HumanReviewNode } from './HumanReviewNode';

// Type Exports
export type { FileOperationData, CodeBlockData, TerminalCommandData, HumanReviewData };

// Node Type Definitions
export type NodeType = 'fileOperation' | 'codeBlock' | 'terminalCommand' | 'humanReview';

export const NODE_TYPES: readonly NodeType[] = [
  'fileOperation',
  'codeBlock',
  'terminalCommand',
  'humanReview',
] as const;

// Node Data Union (using types exported above)
export type NodeData = FileOperationData | CodeBlockData | TerminalCommandData | HumanReviewData;

/**
 * Returns default data for a given node type
 */
export function getDefaultNodeData(type: NodeType): NodeData {
  switch (type) {
    case 'fileOperation':
      return {
        label: 'New File Operation',
        operation: 'CREATE',
        filePath: 'path/to/file',
      };
    case 'codeBlock':
      return {
        label: 'New Code Block',
        targetFile: 'file.ts',
        code: '// Add code here',
      };
    case 'terminalCommand':
      return {
        label: 'New Command',
        command: 'npm install',
      };
    case 'humanReview':
      return {
        label: 'New Review',
        prompt: 'Review this step',
      };
    default:
      throw new Error(`Unknown node type: ${type}`);
  }
}
