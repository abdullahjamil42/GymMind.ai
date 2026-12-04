'use client';

import { useEffect } from 'react';
import { SessionProvider } from 'next-auth/react';
import { installFetchCache } from '@/lib/client/fetch-cache';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => installFetchCache(), []);
  return <SessionProvider>{children}</SessionProvider>;
}
