'use client';

import { clearFetchCache } from '@/lib/client/fetch-cache';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import {
  LayoutGrid,
  CalendarDays,
  Dumbbell,
  ScanLine,
  Utensils,
  LineChart,
  ListChecks,
  MessageSquare,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Logo from '@/components/Logo';

const NAV = [
  {
    label: 'Train',
    items: [
      { href: '/dashboard', label: 'Overview', icon: LayoutGrid },
      { href: '/workout-plan', label: 'Plan', icon: CalendarDays },
      { href: '/workout-session', label: 'Workout', icon: Dumbbell },
      { href: '/form-check', label: 'Form check', icon: ScanLine },
    ],
  },
  {
    label: 'Track',
    items: [
      { href: '/nutrition', label: 'Nutrition', icon: Utensils },
      { href: '/progress', label: 'Progress', icon: LineChart },
      { href: '/routine-analyzer', label: 'Routine analyzer', icon: ListChecks },
    ],
  },
  {
    label: 'Coach',
    items: [{ href: '/chat', label: 'Chat', icon: MessageSquare }],
  },
];

// Full-screen flows that should not sit inside the sidebar shell
const BARE_ROUTES = ['/onboarding'];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (BARE_ROUTES.some((r) => pathname?.startsWith(r))) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/[0.08] bg-gray-950 px-4 lg:hidden">
        <Logo href="/dashboard" />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="btn-ghost h-9 w-9 px-0"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X className="h-[18px] w-[18px]" strokeWidth={1.5} /> : <Menu className="h-[18px] w-[18px]" strokeWidth={1.5} />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-white/[0.08] bg-gray-950 transition-[transform,visibility] duration-300 ease-out lg:visible lg:translate-x-0',
          open ? 'visible translate-x-0' : 'invisible -translate-x-full'
        )}
      >
        <div className="flex h-16 items-center px-5">
          <Logo href="/dashboard" />
        </div>
        <SidebarNav pathname={pathname ?? ''} onNavigate={() => setOpen(false)} />
        <AccountRow />
      </aside>

      {/* Mobile scrim */}
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 animate-fade-in lg:hidden"
        />
      )}

      <div className="lg:pl-60">
        <div key={pathname} className="rise">
          {children}
        </div>
      </div>
    </div>
  );
}

function SidebarNav({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <nav className="flex-1 overflow-y-auto px-3 pb-4">
      {NAV.map((group, gi) => (
        <div key={group.label} className={gi === 0 ? 'mt-2' : 'mt-6'}>
          <p className="mb-2 px-2 text-xs text-gray-500">{group.label}</p>
          <ul className="space-y-0.5">
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + '/');
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    className={cn(
                      'flex h-9 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors duration-150 ease-out',
                      active
                        ? 'relative bg-gray-800 text-gray-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] before:absolute before:-left-3 before:top-2 before:h-5 before:w-[3px] before:rounded-r before:bg-primary-500'
                        : 'text-gray-300 hover:bg-gray-800/60 hover:text-gray-100'
                    )}
                  >
                    <Icon
                      className={cn('h-4 w-4 shrink-0', active ? 'text-primary-500' : 'text-gray-400')}
                      strokeWidth={1.5}
                    />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function AccountRow() {
  const { data: session } = useSession();
  const name = session?.user?.name || 'Account';
  const initial = name.charAt(0).toUpperCase();

  return (
    <div className="border-t border-white/[0.08] p-3">
      <div className="flex items-center gap-1">
        <Link
          href="/profile"
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-2 transition-colors duration-150 ease-out hover:bg-gray-800/60"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-700 text-xs font-medium text-gray-200">
            {initial}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm text-gray-100">{name}</span>
            <span className="block text-xs text-gray-500">Profile</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => {
            clearFetchCache();
            signOut({ callbackUrl: '/login' });
          }}
          className="btn-ghost h-9 w-9 px-0"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
