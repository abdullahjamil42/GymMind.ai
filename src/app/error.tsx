'use client';

import { useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import Link from 'next/link';
import Logo from '@/components/Logo';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-gray-900 px-6 lg:px-8">
      <header className="flex h-16 items-center">
        <Logo href="/" />
      </header>

      <main className="flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-[440px] animate-fade-in">
          <p className="font-mono text-xs text-[#ff9592]">Error</p>
          <h1 className="mt-3 text-2xl font-medium text-gray-100">Something went wrong</h1>
          <p className="mt-2 text-sm text-gray-300">
            This page hit an unexpected error. Try again, or head back to the dashboard.
          </p>

          {process.env.NODE_ENV === 'development' && (
            <details className="mt-6 rounded-xl border border-white/[0.08] bg-gray-800 p-4">
              <summary className="cursor-pointer text-sm text-gray-300">Error details</summary>
              <pre className="mt-3 overflow-auto whitespace-pre-wrap font-mono text-xs text-[#ff9592]">
                {error.message}
              </pre>
            </details>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={reset} className="btn-primary">
              <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
              Try again
            </button>
            <Link href="/dashboard" className="btn-ghost h-11">
              Go to dashboard
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
