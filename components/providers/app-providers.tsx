'use client';

import type { ReactNode } from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';
import { ThemeProvider } from './theme-provider';
import { AppAuthProvider } from './auth-context';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AppRouterCacheProvider>
      <AppAuthProvider>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </AppAuthProvider>
    </AppRouterCacheProvider>
  );
}

export { AppAuthProvider } from './auth-context';
export { useAuth } from './auth-context';