'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error details to console for debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    // Log component stack trace
    console.error('Component stack:', errorInfo.componentStack);
    
    // Future: Integrate with error reporting service
    // errorReportingService.captureException(error, { extra: errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReportIssue = () => {
    const errorDetails = {
      message: this.state.error?.message,
      stack: this.state.error?.stack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };
    
    // Copy error details to clipboard
    navigator.clipboard.writeText(JSON.stringify(errorDetails, null, 2))
      .then(() => {
        alert('Error details copied to clipboard. Please paste them when reporting the issue.');
      })
      .catch(() => {
        // Fallback: show error details in alert
        alert(`Error details:\n\n${JSON.stringify(errorDetails, null, 2)}`);
      });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div 
          className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-4"
          role="alert"
        >
          <div className="max-w-md w-full text-center space-y-6 animate-fade-in">
            {/* Error Icon */}
            <div className="text-6xl">⚠️</div>
            
            {/* Error Heading */}
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Something went wrong
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                We encountered an unexpected error. Don&apos;t worry, your work is safe.
              </p>
            </div>

            {/* Error Details */}
            {this.state.error && (
              <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 text-left">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                  Error Details:
                </h3>
                <pre className="text-xs text-gray-700 dark:text-gray-300 font-mono whitespace-pre-wrap break-words">
                  {this.state.error.message}
                </pre>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={this.handleReload}
                className="primary-button flex-1 sm:flex-none"
              >
                Reload Page
              </button>
              <button
                onClick={this.handleReportIssue}
                className="secondary-button flex-1 sm:flex-none"
              >
                Report Issue
              </button>
            </div>

            {/* Help Text */}
            <p className="text-xs text-gray-500 dark:text-gray-400">
              If this problem persists, please contact support with the error details above.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
