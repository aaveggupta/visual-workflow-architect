'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFlowStore } from '../store/flowStore';

export default function ExecutionConsole() {
  const logsContainerRef = useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLevel, setFilterLevel] = useState<string>('all');
  
  // Extract execution state from store
  const executionLogs = useFlowStore((s) => s.executionLogs);
  const executionStatus = useFlowStore((s) => s.executionStatus);
  const isPausedForReview = useFlowStore((s) => s.isPausedForReview);
  const pendingReviewNodeId = useFlowStore((s) => s.pendingReviewNodeId);
  const nodes = useFlowStore((s) => s.nodes);
  const executionQueue = useFlowStore((s) => s.executionQueue);
  const executionIndex = useFlowStore((s) => s.executionIndex);
  const resumeExecution = useFlowStore((s) => s.resumeExecution);
  const stopExecution = useFlowStore((s) => s.stopExecution);
  const clearExecutionLogs = useFlowStore((s) => s.clearExecutionLogs);
  
  // Filter logs based on search term and level
  const filteredLogs = executionLogs.filter(log => {
    const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = filterLevel === 'all' || log.level === filterLevel;
    return matchesSearch && matchesLevel;
  });
  
  // Clear logs function using store action
  const clearLogs = useCallback(() => {
    clearExecutionLogs();
  }, [clearExecutionLogs]);
  
  // Export logs function
  const exportLogs = (format: 'json' | 'txt') => {
    if (format === 'json') {
      const dataStr = JSON.stringify(executionLogs, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `execution-logs-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } else {
      const textStr = executionLogs.map(log => 
        `[${log.timestamp.toISOString()}] ${log.level.toUpperCase()}: ${log.message} (${log.nodeType})`
      ).join('\n');
      const dataBlob = new Blob([textStr], { type: 'text/plain' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `execution-logs-${new Date().toISOString().split('T')[0]}.txt`;
      link.click();
      URL.revokeObjectURL(url);
    }
  };
  // Auto-scroll to bottom when new logs are added
  useEffect(() => {
    if (logsContainerRef.current) {
      logsContainerRef.current.scrollTo({
        top: logsContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [executionLogs]);
  
  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isCtrlOrCmd = event.ctrlKey || event.metaKey;
      
      if (isCtrlOrCmd && event.key === 'l') {
        event.preventDefault();
        clearLogs();
      }
      
      if (isCtrlOrCmd && event.key === 'f') {
        event.preventDefault();
        const searchInput = document.getElementById('log-search') as HTMLInputElement;
        searchInput?.focus();
      }
      
      if (event.key === 'Escape') {
        setSearchTerm('');
        setFilterLevel('all');
      }
      
      if (event.key === ' ' && isPausedForReview) {
        event.preventDefault();
        resumeExecution();
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isPausedForReview, resumeExecution, clearLogs]);
  
  // Get the Human Review prompt if paused
  const reviewPrompt = isPausedForReview && pendingReviewNodeId
    ? (nodes.find(n => n.id === pendingReviewNodeId)?.data as { prompt?: string })?.prompt
    : null;
  
  // Status badge configuration
  const getStatusBadge = () => {
    const statusConfig = {
      idle: { text: 'Ready', color: 'bg-gray-500', icon: '○', pulse: false },
      running: { text: 'Running...', color: 'bg-blue-500', icon: '▶', pulse: true },
      paused: { text: 'Paused', color: 'bg-amber-500', icon: '⏸', pulse: false },
      completed: { text: 'Completed', color: 'bg-green-500', icon: '✓', pulse: false },
      error: { text: 'Error', color: 'bg-red-500', icon: '✗', pulse: false },
    };
    
    const config = statusConfig[executionStatus];
    const progressText = executionStatus === 'running' && executionQueue.length > 0 
      ? ` (${executionIndex + 1}/${executionQueue.length})` 
      : '';
    
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium text-white ${config.color} ${config.pulse ? 'animate-pulse' : ''}`} title={`${config.text}${progressText}`}>
        <span className='mr-1'>{config.icon}</span>
        {config.text}{progressText}
      </span>
    );
  };
  
  // Get log level icon and color
  const getLogLevelStyle = (level: string) => {
    switch (level) {
      case 'info':
        return { icon: 'ℹ️', color: 'text-blue-400' };
      case 'success':
        return { icon: '✓', color: 'text-green-400' };
      case 'warning':
        return { icon: '⚠️', color: 'text-amber-400' };
      case 'error':
        return { icon: '✗', color: 'text-red-400' };
      default:
        return { icon: '•', color: 'text-gray-400' };
    }
  };
  
  // Get node type badge color
  const getNodeTypeBadgeColor = (nodeType: string) => {
    switch (nodeType) {
      case 'fileOperation':
        return 'bg-blue-600 text-blue-100';
      case 'codeBlock':
        return 'bg-purple-600 text-purple-100';
      case 'terminalCommand':
        return 'bg-green-600 text-green-100';
      case 'humanReview':
        return 'bg-amber-600 text-amber-100';
      case 'system':
        return 'bg-gray-600 text-gray-100';
      default:
        return 'bg-gray-700 text-gray-300';
    }
  };
  
  // Calculate progress percentage
  const progressPercentage = executionQueue.length > 0 && executionStatus === 'running'
    ? ((executionIndex + 1) / executionQueue.length) * 100
    : 0;

  return (
    <section className="h-full flex flex-col bg-gray-900 text-gray-100">
      {/* Progress Bar - Only visible when running */}
      {executionStatus === 'running' && executionQueue.length > 0 && (
        <div className="h-1 bg-gray-800 relative overflow-hidden">
          <div 
            className="h-full bg-blue-500 transition-all duration-300 ease-out"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      )}
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-sm font-semibold">Execution Console</h2>
          {executionLogs.length > 0 && (
            <span className="text-xs text-gray-400">
              Showing {filteredLogs.length} of {executionLogs.length} logs
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {executionLogs.length > 0 && (
            <>
              <button
                onClick={() => exportLogs('txt')}
                className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
                title="Export logs as text (Ctrl+E)"
              >
                Export
              </button>
              <button
                onClick={clearLogs}
                className="text-xs px-2 py-1 bg-red-700 hover:bg-red-600 rounded transition-colors"
                title="Clear logs (Ctrl+L)"
              >
                Clear
              </button>
            </>
          )}
          {getStatusBadge()}
        </div>
      </div>
      
      {/* Search and Filter Controls */}
      {executionLogs.length > 0 && (
        <div className="px-4 py-2 border-b border-gray-700 flex items-center gap-2">
          <input
            id="log-search"
            type="text"
            placeholder="Search logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-2 py-1 text-sm bg-gray-800 border border-gray-600 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
            className="px-2 py-1 text-sm bg-gray-800 border border-gray-600 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All Levels</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
          </select>
        </div>
      )}
      
      {/* Logs Container */}
      <div 
        ref={logsContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-1 font-mono text-sm"
        role="log"
        aria-live="polite"
      >
        {executionLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in">
            <div className="text-4xl mb-4">🖥️</div>
            <h3 className="text-lg font-semibold text-gray-300 mb-2">No Execution Logs</h3>
            <div className="text-gray-500 text-sm space-y-1">
              <p>Build a workflow using the palette or generate one with AI</p>
              <p>Then click &apos;Simulate Execution&apos; to see it in action</p>
            </div>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No logs match your search criteria</p>
            <p className="text-xs mt-1">Try adjusting your search or filter</p>
          </div>
        ) : (
          filteredLogs.map((log, index) => {
            const levelStyle = getLogLevelStyle(log.level);
            const badgeColor = getNodeTypeBadgeColor(log.nodeType);
            const timeStr = log.timestamp.toLocaleTimeString('en-US', { hour12: false });
            
            return (
              <div
                key={log.id}
                className={`flex items-start gap-2 py-1 px-2 rounded transition-colors group ${index % 2 === 0 ? 'bg-gray-800/20' : ''} hover:bg-gray-800/50`}
              >
                <span className="flex-shrink-0 font-semibold text-gray-500">{timeStr}</span>
                <span className={`flex-shrink-0 ${levelStyle.color}`}>{levelStyle.icon}</span>
                <span className="flex-1">{log.message}</span>
                <span className={`flex-shrink-0 text-xs ${badgeColor} px-2 py-0.5 rounded`}>
                  {log.nodeType}
                </span>
                <button
                  onClick={() => navigator.clipboard.writeText(log.message)}
                  className="flex-shrink-0 text-gray-500 hover:text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Copy log message"
                >
                  📋
                </button>
              </div>
            );
          })
        )}
      </div>
      
      {/* Human Review Pause UI */}
      {isPausedForReview && (
        <div className="border-t border-amber-500 bg-amber-900/30 p-4 animate-slide-up">
          <div className="flex items-start gap-3">
            <span className="text-2xl animate-pulse">✋</span>
            <div className="flex-1">
              <h3 className="font-semibold text-amber-200 mb-2">
                Execution Paused - Human Review Required
              </h3>
              {reviewPrompt && typeof reviewPrompt === 'string' && (
                <div className="bg-amber-800/30 rounded-lg p-3 mb-3">
                  <p className="text-sm text-amber-100 whitespace-pre-wrap">
                    {reviewPrompt}
                  </p>
                </div>
              )}
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={resumeExecution}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                  aria-label="Continue execution"
                >
                  Continue
                </button>
                <button
                  onClick={stopExecution}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
                  aria-label="Stop execution"
                >
                  Stop Execution
                </button>
                <div className="text-xs text-gray-400 flex items-center">
                  Press Space to continue
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
