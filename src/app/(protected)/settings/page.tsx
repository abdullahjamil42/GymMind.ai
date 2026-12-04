import Link from 'next/link';

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      <div className="max-w-[720px]">
        <h1 className="page-title">Settings</h1>
        <div className="card-base mt-8">
          <p className="text-sm text-gray-100">Nothing to configure yet</p>
          <p className="mt-1 text-sm text-gray-400">
            Name, body stats and training goal live on your{' '}
            <Link
              href="/profile"
              className="text-gray-100 underline decoration-white/20 underline-offset-4 transition-colors duration-150 ease-out hover:decoration-primary-500"
            >
              profile
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
