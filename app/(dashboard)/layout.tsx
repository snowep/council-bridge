import type { Metadata } from 'next';
import { Shell } from '@/components/templates/shell/Shell';

export const metadata: Metadata = {
  title: 'Council Bridge',
  description: 'Governance platform for AI agent coordination',
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}