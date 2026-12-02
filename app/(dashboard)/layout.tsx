import type { Metadata } from 'next';
import { DashboardShell } from '@/components/templates/shell';

export const metadata: Metadata = {
  title: 'Council Bridge',
  description: 'Governance platform for AI agent coordination',
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}