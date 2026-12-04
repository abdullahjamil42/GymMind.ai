'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, X } from 'lucide-react';
import Link from 'next/link';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex min-h-[400px] items-center justify-center p-8">
          <div className="card-base w-full max-w-lg">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#e5484d]" strokeWidth={1.5} />
              <h2 className="text-base font-medium text-gray-100">Something went wrong</h2>
            </div>
            <p className="mt-2 text-sm text-gray-300">
              This section hit an unexpected error. Try again.
            </p>
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="mt-4 rounded-[10px] border border-white/[0.08] bg-gray-900 p-4">
                <summary className="cursor-pointer text-sm text-gray-300">Error details</summary>
                <pre className="mt-3 overflow-auto font-mono text-xs text-[#ff9592]">
                  {this.state.error.message}
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}
            <div className="mt-6 flex gap-3">
              <button onClick={this.handleRetry} className="btn-primary">
                <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
                Try again
              </button>
              <Link href="/dashboard" className="btn-ghost h-11">
                <Home className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                Go to dashboard
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Hook-based error display component
interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorMessage({ message, onRetry, className = '' }: ErrorMessageProps) {
  return (
    <div className={`rounded-[10px] border border-[#e5484d]/30 bg-[#e5484d]/10 p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#e5484d]" strokeWidth={1.5} />
        <div className="flex-1">
          <p className="text-sm text-[#ff9592]">{message}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-2 text-sm text-gray-100 underline decoration-white/20 underline-offset-4 transition-colors duration-150 ease-out hover:decoration-gray-100"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// API error handler
export function handleApiError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'An unexpected error occurred. Please try again.';
}

// Toast notification component
interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  onClose: () => void;
}

const toastStyles = {
  success: 'bg-gray-700 border-[#46a758]/40 text-gray-100',
  error: 'bg-gray-700 border-[#e5484d]/40 text-gray-100',
  info: 'bg-gray-700 border-white/[0.08] text-gray-100',
  warning: 'bg-gray-700 border-[#f5a524]/40 text-gray-100',
};

export function Toast({ message, type, onClose }: ToastProps) {
  return (
    <div
      className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-xl border py-3 pl-4 pr-3 shadow-[0_8px_24px_rgba(0,0,0,0.4)] animate-slide-up ${toastStyles[type]}`}
    >
      <span className="text-sm">{message}</span>
      <button
        onClick={onClose}
        aria-label="Dismiss"
        className="rounded-md p-1 text-gray-400 transition-colors duration-150 ease-out hover:text-gray-100"
      >
        <X className="h-4 w-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
