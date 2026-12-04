'use client';

import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  text?: string;
  fullScreen?: boolean;
}

const sizeClasses = {
  sm: 'h-4 w-4 border-[1.5px]',
  md: 'h-6 w-6 border-2',
  lg: 'h-8 w-8 border-2',
  xl: 'h-10 w-10 border-2',
};

export default function LoadingSpinner({
  size = 'md',
  className,
  text,
  fullScreen = false,
}: LoadingSpinnerProps) {
  const spinner = (
    <div className={cn('flex flex-col items-center justify-center gap-3', className)}>
      <div
        className={cn(
          'rounded-full border-gray-600 border-t-primary-500 animate-spin',
          sizeClasses[size]
        )}
      />
      {text && <p className="text-meta">{text}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-900">
        {spinner}
      </div>
    );
  }

  return spinner;
}

// Page loading skeleton
export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-900">
      <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
        {/* Header skeleton */}
        <div className="skeleton mb-3 h-8 w-1/3" />
        <div className="skeleton mb-8 h-4 w-1/2" />

        {/* Cards skeleton */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl border border-white/[0.08] bg-gray-800" />
          ))}
        </div>

        {/* Content skeleton */}
        <div className="h-96 animate-pulse rounded-2xl border border-white/[0.08] bg-gray-800" />
      </div>
    </div>
  );
}

// Button loading state
export function ButtonSpinner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent',
        className
      )}
    />
  );
}
