import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Logo from '@/components/Logo';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-900 px-6 lg:px-8">
      <header className="flex h-16 items-center">
        <Logo href="/" />
      </header>

      <main className="flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-[400px]">
          <p className="text-meta">404</p>
          <h1 className="mt-3 text-2xl font-medium text-gray-100">Page not found</h1>
          <p className="mt-2 text-sm text-gray-300">
            This address doesn&apos;t match anything. It may have moved, or the link is wrong.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard" className="btn-primary">
              Go to dashboard
            </Link>
            <Link href="/" className="btn-ghost h-11">
              <ArrowLeft className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
              Back to home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
