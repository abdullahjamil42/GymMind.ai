import AppShell from '@/components/AppShell';

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // TODO: Add authentication check and redirect
  return <AppShell>{children}</AppShell>;
}
