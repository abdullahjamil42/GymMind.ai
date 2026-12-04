'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';

interface Props {
  className?: string;
  /** Shown to visitors */
  guest: { href: string; children: React.ReactNode };
  /** Shown to signed-in users */
  member: { href: string; children: React.ReactNode };
}

/** A link that follows the session: sign-up copy for visitors, a way back in for members. */
export default function AuthLink({ className, guest, member }: Props) {
  const { status } = useSession();
  // Until the session is known, render nothing visible but keep the space to avoid a jump
  if (status === 'loading') return <span className={`${className ?? ''} invisible`} aria-hidden>{guest.children}</span>;
  const t = status === 'authenticated' ? member : guest;
  return (
    <Link href={t.href} className={className}>
      {t.children}
    </Link>
  );
}
