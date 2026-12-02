'use client';

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { AuthContext } from '@/types/api';
import { apiGet, apiPost, apiDelete } from '@/lib/api-client';

const LOCAL_SINGLE_USER_MODE = process.env.NEXT_PUBLIC_LOCAL_SINGLE_USER_MODE === 'true';

export interface AppAuthContextValue {
  authContext: AuthContext | null;
  isLoading: boolean;
  login: (ownerType: string, ownerId: string, runtime: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  loginError?: string;
  clearLoginError: () => void;
}

const AppAuthContext = createContext<AppAuthContextValue | null>(null);

const localFounderContext: AuthContext = {
  owner_type: 'founder',
  owner_id: 'founder',
  runtime: 'claude',
  session_id: 'dev-fallback',
  permissions: [],
  expires_at: Infinity,
  issued_at: Date.now(),
  founder_signed: true,
};

export function AppAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authContext, setAuthContext] = useState<AuthContext | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loginError, setLoginError] = useState<string | undefined>(undefined);

  const getToken = () => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('session_token');
  };

  const setToken = (token: string | null) => {
    if (typeof window === 'undefined') return;
    if (token) {
      localStorage.setItem('session_token', token);
    } else {
      localStorage.removeItem('session_token');
    }
  };

  const refreshAuth = useCallback(async () => {
    try {
      if (LOCAL_SINGLE_USER_MODE) {
        setAuthContext(localFounderContext);
      } else {
        const token = getToken();
        if (token) {
          try {
            const data = await apiGet<{ session: AuthContext }>('/api/auth/status');
            setAuthContext(data.session);
          } catch {
            setAuthContext(null);
          }
        } else {
          setAuthContext(null);
        }
      }
    } catch (error) {
      console.error('Failed to refresh auth:', error);
      if (LOCAL_SINGLE_USER_MODE) {
        setAuthContext(localFounderContext);
      } else {
        setAuthContext(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Redirect root path after auth check (fixes C-02: cookie vs localStorage mismatch)
  useEffect(() => {
    if (!isLoading) {
      if (pathname === '/') {
        if (authContext) {
          router.replace('/dashboard');
        } else {
          router.replace('/login');
        }
      }
    }
  }, [isLoading, authContext, pathname, router]);

  const login = useCallback(async (ownerType: string, ownerId: string, runtime: string) => {
    // Clear any previous error
    setLoginError(undefined);

    try {
      const data = await apiPost<{ session_token: string }>('/api/auth/session', { owner_type: ownerType, owner_id: ownerId, runtime });
      setToken(data.session_token);
      await refreshAuth();
    } catch (err: any) {
      const errorData = err?.data || {};
      setLoginError((errorData as any).message || `Login failed`);
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiDelete('/api/auth/session');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setToken(null);
      setAuthContext(null);
    }
  }, [refreshAuth]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  return (
    <AppAuthContext.Provider value={{ authContext, isLoading, login, logout, refreshAuth, loginError, clearLoginError: () => setLoginError(undefined) }}>
      {children}
    </AppAuthContext.Provider>
  );
}

export { AppAuthContext };

export function useAuth() {
  const context = useContext(AppAuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AppAuthProvider');
  }
  return context;
}