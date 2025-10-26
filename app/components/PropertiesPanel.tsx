'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { Node, Edge } from '@xyflow/react'
import { useFlowStore } from '@/app/store/flowStore'
import { shallow } from 'zustand/shallow'
import { 
  FileOperationData, 
  CodeBlockData, 
  TerminalCommandData, 
  HumanReviewData 
} from './nodes'

// Type guards for node types
const isFileOperationNode = (node: Node): node is Node<FileOperationData> => 
  node.type === 'fileOperation'

const isCodeBlockNode = (node: Node): node is Node<CodeBlockData> => 
  node.type === 'codeBlock'

const isTerminalCommandNode = (node: Node): node is Node<TerminalCommandData> => 
  node.type === 'terminalCommand'

const isHumanReviewNode = (node: Node): node is Node<HumanReviewData> => 
  node.type === 'humanReview'

// Debounce utility with loading state
const useDebounce = (value: string, delay: number) => {
  const [debouncedValue, setDebouncedValue] = useState(value)
  const [isDebouncing, setIsDebouncing] = useState(false)

  useEffect(() => {
    if (value !== debouncedValue) {
      setIsDebouncing(true)
    }
    
    const handler = setTimeout(() => {
      setDebouncedValue(value)
      setIsDebouncing(false)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay, debouncedValue])

  return { debouncedValue, isDebouncing }
}

export default function PropertiesPanel() {
  // Use separate selectors with shallow comparison to reduce re-renders
  const nodes = useFlowStore(state => state.nodes, shallow)
  const edges = useFlowStore(state => state.edges, shallow)
  const updateNode = useFlowStore(state => state.updateNode)
  
  // Find selected node or edge
  const selectedNode = nodes.find(n => n.selected)
  const selectedEdge = edges.find(e => e.selected)
  
  // Debug: Log selection changes
  useEffect(() => {
    if (selectedNode) {
      console.log('Node selected:', {
        id: selectedNode.id,
        type: selectedNode.type,
        data: selectedNode.data
      });
    }
  }, [selectedNode])
  
  // Prioritize node selection over edge selection
  const selectedItem = selectedNode || selectedEdge

  // Local state for code textarea with debouncing
  const [codeValue, setCodeValue] = useState('')
  const [isInitialLoad, setIsInitialLoad] = useState(false)
  const { debouncedValue: debouncedCodeValue, isDebouncing } = useDebounce(codeValue, 400)

  // Update code value when selected node changes
  useEffect(() => {
    if (selectedNode && isCodeBlockNode(selectedNode)) {
      // More robust code extraction with debugging
      const nodeCode = selectedNode.data.code;
      console.log('PropertiesPanel: Loading code for node', {
        nodeId: selectedNode.id,
        hasCode: !!nodeCode,
        codeType: typeof nodeCode,
        codeLength: nodeCode?.length,
        codePreview: nodeCode?.substring(0, 100)
      });
      
      // Ensure we have a valid string value
      const safeCode = typeof nodeCode === 'string' && nodeCode !== 'No code provided' 
        ? nodeCode 
        : '';
      
      setIsInitialLoad(true);
      setCodeValue(safeCode);
      
      // Reset initial load flag after a short delay
      setTimeout(() => setIsInitialLoad(false), 100);
    } else if (!selectedNode) {
      // Clear code when no node is selected
      setCodeValue('');
      setIsInitialLoad(false);
    }
  }, [selectedNode])

  // Update store when debounced code value changes
  useEffect(() => {
    // TEMPORARILY DISABLED TO DEBUG CODE CLEARING ISSUE
    console.log('PropertiesPanel: Debounced update effect triggered:', {
      hasSelectedNode: !!selectedNode,
      isCodeBlock: selectedNode ? isCodeBlockNode(selectedNode) : false,
      debouncedValue: debouncedCodeValue,
      currentCode: selectedNode?.data?.code,
      isInitialLoad,
      valuesMatch: debouncedCodeValue === selectedNode?.data?.code
    });
    
    // if (selectedNode && isCodeBlockNode(selectedNode) && debouncedCodeValue !== selectedNode.data.code && !isInitialLoad) {
    //   console.log('PropertiesPanel: Updating node with code:', {
    //     nodeId: selectedNode.id,
    //     debouncedValue: debouncedCodeValue,
    //     currentCode: selectedNode.data.code,
    //     debouncedLength: debouncedCodeValue.length,
    //     currentLength: selectedNode.data.code?.length,
    //     isInitialLoad
    //   });
      
    //   updateNode(selectedNode.id, { code: debouncedCodeValue })
    // } else if (isInitialLoad) {
    //   console.log('PropertiesPanel: Skipping update during initial load');
    // }
  }, [debouncedCodeValue, selectedNode, updateNode, isInitialLoad])

  // Handle code textarea change
  const handleCodeChange = useCallback((value: string) => {
    setCodeValue(value)
  }, [])

  // Type-safe field change handlers
  const handleFileOperationFieldChange = useCallback((field: keyof FileOperationData, value: FileOperationData[typeof field]) => {
    if (selectedNode && isFileOperationNode(selectedNode)) {
      updateNode(selectedNode.id, { [field]: value })
    }
  }, [selectedNode, updateNode])

  const handleCodeBlockFieldChange = useCallback((field: keyof CodeBlockData, value: CodeBlockData[typeof field]) => {
    if (selectedNode && isCodeBlockNode(selectedNode)) {
      updateNode(selectedNode.id, { [field]: value })
    }
  }, [selectedNode, updateNode])

  const handleTerminalCommandFieldChange = useCallback((field: keyof TerminalCommandData, value: TerminalCommandData[typeof field]) => {
    if (selectedNode && isTerminalCommandNode(selectedNode)) {
      updateNode(selectedNode.id, { [field]: value })
    }
  }, [selectedNode, updateNode])

  const handleHumanReviewFieldChange = useCallback((field: keyof HumanReviewData, value: HumanReviewData[typeof field]) => {
    if (selectedNode && isHumanReviewNode(selectedNode)) {
      updateNode(selectedNode.id, { [field]: value })
    }
  }, [selectedNode, updateNode])

  // Generic handler for common fields like label
  const handleCommonFieldChange = useCallback((field: 'label', value: string) => {
    if (selectedNode) {
      updateNode(selectedNode.id, { [field]: value })
    }
  }, [selectedNode, updateNode])

  // Validation state
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  
  // Validation functions
  const validateCommand = (command: string): string | null => {
    if (!command || command.trim().length === 0) {
      return 'Command cannot be empty'
    }
    return null
  }
  
  const validateFilePath = (filePath: string): string | null => {
    if (!filePath || filePath.trim().length === 0) {
      return 'File path cannot be empty'
    }
    if (!filePath.match(/^[\w./-]+$/)) {
      return 'Invalid file path format'
    }
    return null
  }
  
  // Update validation state when field changes
  useEffect(() => {
    setFieldErrors({})
  }, [selectedNode])

  // Empty state component
  const EmptyState = () => (
    <div className="flex flex-col items-center justify-center h-full p-6 text-center animate-fade-in">
      <div className="text-6xl mb-4 animate-pulse">🎯</div>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Selection</h2>
      <div className="text-gray-600 dark:text-gray-400 text-sm space-y-1">
        <p>Click on any node to edit its properties</p>
        <p>Click on an edge to view connection details</p>
      </div>
    </div>
  )

  // Node type badge component
  const NodeTypeBadge = ({ nodeType }: { nodeType: string }) => {
    const badgeClasses = {
      fileOperation: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      codeBlock: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      terminalCommand: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      humanReview: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
    }

    const displayNames = {
      fileOperation: 'File Operation',
      codeBlock: 'Code Block',
      terminalCommand: 'Terminal Command',
      humanReview: 'Human Review'
    }

    const icons = {
      fileOperation: '📄',
      codeBlock: '💻',
      terminalCommand: '⚡',
      humanReview: '✋'
    }

    return (
      <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${badgeClasses[nodeType as keyof typeof badgeClasses]}`}>
        <span>{icons[nodeType as keyof typeof icons]}</span>
        <span>{displayNames[nodeType as keyof typeof displayNames]}</span>
      </span>
    )
  }

  // Node properties editor
  const NodeEditor = ({ node }: { node: Node }) => (
    <div className="p-4">
      <div className="mb-4">
        <NodeTypeBadge nodeType={node.type || 'default'} />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">ID: {node.id}</p>
        {/* Debug info for code blocks */}
        {isCodeBlockNode(node) && (
          <div className="mt-2 p-2 bg-gray-100 dark:bg-gray-800 rounded text-xs">
            <p className="text-gray-600 dark:text-gray-400">
              Debug: Code length: {node.data.code?.length || 0} chars
            </p>
            <p className="text-gray-600 dark:text-gray-400">
              Code type: {typeof node.data.code}
            </p>
            {node.data.code && (
              <p className="text-gray-600 dark:text-gray-400">
                Preview: {node.data.code.substring(0, 50)}...
              </p>
            )}
          </div>
        )}
      </div>

      {/* Common Label Field */}
      <div className="mb-4">
        <label htmlFor="label" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Display Name
        </label>
        <input
          id="label"
          type="text"
          value={(node.data as any).label ?? ''}
          onChange={(e) => handleCommonFieldChange('label', e.target.value)}
          placeholder="Enter node label"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 hover:border-blue-400 dark:hover:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        />
      </div>

      {/* FileOperationNode-specific fields */}
      {isFileOperationNode(node) && (
        <>
          <div className="mb-4">
            <label htmlFor="operation" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Operation Type
            </label>
            <select
              id="operation"
              value={node.data.operation}
              onChange={(e) => handleFileOperationFieldChange('operation', e.target.value as FileOperationData['operation'])}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 hover:border-blue-400 dark:hover:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="CREATE">CREATE</option>
              <option value="MODIFY">MODIFY</option>
              <option value="DELETE">DELETE</option>
            </select>
          </div>
          <div className="mb-4">
            <label htmlFor="filePath" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              File Path
            </label>
            <input
              id="filePath"
              type="text"
              value={node.data.filePath}
              onChange={(e) => {
                const value = e.target.value
                const error = validateFilePath(value)
                setFieldErrors(prev => ({ ...prev, filePath: error || '' }))
                handleFileOperationFieldChange('filePath', value)
              }}
              onBlur={() => {
                const error = validateFilePath(node.data.filePath)
                setFieldErrors(prev => ({ ...prev, filePath: error || '' }))
              }}
              placeholder="path/to/file.ts"
              aria-invalid={!!fieldErrors.filePath}
              aria-describedby={fieldErrors.filePath ? 'filePath-error' : undefined}
              className={`w-full px-3 py-2 border rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 hover:border-blue-400 dark:hover:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono ${
                fieldErrors.filePath
                  ? 'border-red-500 focus:ring-red-500'
                  : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500 dark:focus:ring-blue-400'
              }`}
            />
            {fieldErrors.filePath && (
              <p id="filePath-error" className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
                {fieldErrors.filePath}
              </p>
            )}
          </div>
        </>
      )}

      {/* CodeBlockNode-specific fields */}
      {isCodeBlockNode(node) && (
        <>
          <div className="mb-4">
            <label htmlFor="targetFile" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Target File
            </label>
            <input
              id="targetFile"
              type="text"
              value={node.data.targetFile}
              onChange={(e) => {
                const value = e.target.value
                const error = validateFilePath(value)
                setFieldErrors(prev => ({ ...prev, targetFile: error || '' }))
                handleCodeBlockFieldChange('targetFile', value)
              }}
              onBlur={() => {
                const error = validateFilePath(node.data.targetFile)
                setFieldErrors(prev => ({ ...prev, targetFile: error || '' }))
              }}
              placeholder="src/components/Example.tsx"
              aria-invalid={!!fieldErrors.targetFile}
              aria-describedby={fieldErrors.targetFile ? 'targetFile-error' : undefined}
              className={`w-full px-3 py-2 border rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 hover:border-blue-400 dark:hover:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono ${
                fieldErrors.targetFile
                  ? 'border-red-500 focus:ring-red-500'
                  : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500 dark:focus:ring-blue-400'
              }`}
            />
            {fieldErrors.targetFile && (
              <p id="targetFile-error" className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
                {fieldErrors.targetFile}
              </p>
            )}
          </div>
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="code" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Code
              </label>
              {isDebouncing && (
                <span className="text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  <div className="w-3 h-3 border border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  Saving...
                </span>
              )}
            </div>
            <textarea
              id="code"
              rows={15}
              value={codeValue}
              onChange={(e) => handleCodeChange(e.target.value)}
              placeholder={codeValue ? "// Code loaded from AI generation" : "// Enter your code here"}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 hover:border-blue-400 dark:hover:border-blue-500 bg-gray-800 text-gray-100 font-mono resize-vertical"
            />
            <div className="flex justify-between items-center mt-1">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {codeValue.split('\n').length} lines, {codeValue.length} characters
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    console.log('Manual refresh - current node data:', selectedNode?.data);
                    console.log('Manual refresh - codeValue:', codeValue);
                    if (selectedNode && isCodeBlockNode(selectedNode)) {
                      const nodeCode = selectedNode.data.code;
                      console.log('Manual refresh - node code:', nodeCode);
                      setCodeValue(nodeCode || '');
                    }
                  }}
                  className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-700 hover:bg-blue-200 dark:hover:bg-blue-600 rounded transition-colors"
                  title="Refresh code from node data"
                >
                  Refresh
                </button>
                <button
                  onClick={() => navigator.clipboard.writeText(codeValue)}
                  className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
                  title="Copy code to clipboard"
                >
                  Copy Code
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* TerminalCommandNode-specific fields */}
      {isTerminalCommandNode(node) && (
        <div className="mb-4">
          <label htmlFor="command" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Command
          </label>
          <input
            id="command"
            type="text"
            value={node.data.command}
            onChange={(e) => {
              const value = e.target.value
              const error = validateCommand(value)
              setFieldErrors(prev => ({ ...prev, command: error || '' }))
              handleTerminalCommandFieldChange('command', value)
            }}
            onBlur={() => {
              const error = validateCommand(node.data.command)
              setFieldErrors(prev => ({ ...prev, command: error || '' }))
            }}
            placeholder="npm install package-name"
            aria-invalid={!!fieldErrors.command}
            aria-describedby={fieldErrors.command ? 'command-error' : undefined}
            className={`w-full px-3 py-2 border rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 hover:border-blue-400 dark:hover:border-blue-500 bg-gray-800 text-green-100 font-mono ${
              fieldErrors.command
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500 dark:focus:ring-blue-400'
            }`}
          />
          {fieldErrors.command && (
            <p id="command-error" className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
              {fieldErrors.command}
            </p>
          )}
        </div>
      )}

      {/* HumanReviewNode-specific fields */}
      {isHumanReviewNode(node) && (
        <div className="mb-4">
          <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Review Prompt
          </label>
          <textarea
            id="prompt"
            rows={5}
            value={node.data.prompt}
            onChange={(e) => handleHumanReviewFieldChange('prompt', e.target.value)}
            placeholder="Describe what needs to be reviewed..."
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 hover:border-blue-400 dark:hover:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-vertical"
          />
        </div>
      )}
    </div>
  )

  // Edge properties editor
  const EdgeEditor = ({ edge }: { edge: Edge }) => (
    <div className="p-4">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Edge Properties</h2>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">ID: {edge.id}</p>
      
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          From
        </label>
        <p className="text-sm text-gray-600 dark:text-gray-400">{edge.source}</p>
      </div>
      
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          To
        </label>
        <p className="text-sm text-gray-600 dark:text-gray-400">{edge.target}</p>
      </div>
      
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Edge Type
        </label>
        <p className="text-sm text-gray-600 dark:text-gray-400">{edge.type || 'default'}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Edge editing coming soon</p>
      </div>
      
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Animated
        </label>
        <p className="text-sm text-gray-600 dark:text-gray-400">{edge.animated ? 'Yes' : 'No'}</p>
      </div>
    </div>
  )

  // Main render logic
  if (!selectedItem) {
    return <EmptyState />
  }

  if (selectedNode) {
    return <NodeEditor node={selectedNode} />
  }

  if (selectedEdge) {
    return <EdgeEditor edge={selectedEdge} />
  }

  return <EmptyState />
}
