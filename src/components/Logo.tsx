import Link from 'next/link';

/** Flat mark: viewfinder corners around a joint dot, the thing the form check locks onto. */
export function LogoMark({ className = 'h-5 w-5', accent = '#c6ff1a' }: { className?: string; accent?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M2 7V2h5M13 2h5v5M18 13v5h-5M7 18H2v-5" stroke={accent} strokeWidth="1.75" />
      <circle cx="10" cy="10" r="2.25" fill="#ededed" />
    </svg>
  );
}

export default function Logo({ href = '/', accent }: { href?: string; accent?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 text-gray-100">
      <LogoMark accent={accent} />
      <span className="text-[17px] font-medium tracking-[-0.01em]">GymMind.ai</span>
    </Link>
  );
}
