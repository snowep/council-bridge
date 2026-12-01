import type { Metadata } from 'next';
import '../globals.css';
import { AppProviders } from '@/components/providers/app-providers';
import { Shell } from '@/components/templates/shell';

export const metadata: Metadata = {
  title: 'Council Bridge',
  description: 'Governance platform for AI agent coordination',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AppProviders>
          <Shell>
            {children}
          </Shell>
        </AppProviders>
      </body>
    </html>
  );
}