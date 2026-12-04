import localFont from 'next/font/local';

// Self-hosted IBM Plex (latin subset) so builds never depend on fetching Google Fonts
export const plexSans = localFont({
  src: [
    { path: './files/ibm-plex-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './files/ibm-plex-sans-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './files/ibm-plex-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-sans',
  display: 'swap',
});

export const plexMono = localFont({
  src: [
    { path: './files/ibm-plex-mono-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './files/ibm-plex-mono-latin-500-normal.woff2', weight: '500', style: 'normal' },
  ],
  variable: '--font-mono',
  display: 'swap',
});
