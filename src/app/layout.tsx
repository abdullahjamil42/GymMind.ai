import type { Metadata, Viewport } from 'next';
import { plexSans, plexMono } from '@/fonts/fonts';
import '@/styles/globals.css';
import { AuthProvider } from '@/lib/auth/AuthProvider';
import { Analytics } from '@vercel/analytics/next';

export const metadata: Metadata = {
  title: {
    default: 'GymMind.ai - Your training plan and coach',
    template: '%s | GymMind.ai',
  },
  description:
    'Workout plans, meal logging and a training coach you can ask anything.',
  keywords: [
    'AI gym coach',
    'workout planner',
    'fitness AI',
    'exercise form checker',
    'nutrition tracker',
    'gym assistant',
  ],
  authors: [{ name: 'GymMind.ai Team' }],
  creator: 'GymMind.ai',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://gymmind.ai',
    title: 'GymMind.ai - Your training plan and coach',
    description:
      'Workout plans, meal logging and a training coach you can ask anything.',
    siteName: 'GymMind.ai',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GymMind.ai - Your training plan and coach',
    description:
      'Workout plans, meal logging and a training coach you can ask anything.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#141415',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${plexSans.variable} ${plexMono.variable} font-sans`}>
        <AuthProvider>{children}</AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}
