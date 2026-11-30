'use client';

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { ThemeProvider as MuiThemeProvider, type Theme } from '@mui/material/styles';
import { lightTheme, darkTheme } from '../../theme/index';

type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  theme: Theme;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useThemeStore() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useThemeStore must be used within ThemeProvider');
  }
  return context;
}

// Singleton for cross-component state
let themeState: {
  mode: ThemeMode;
  listeners: Set<() => void>;
} | null = null;

function getThemeState() {
  if (!themeState) {
    themeState = {
      mode: 'light',
      listeners: new Set(),
    };
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme_mode') as ThemeMode | null;
      if (saved === 'light' || saved === 'dark') {
        themeState.mode = saved;
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        themeState.mode = 'dark';
      }
    }
  }
  return themeState;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    const state = getThemeState();
    const listener = () => forceUpdate((n) => n + 1);
    state.listeners.add(listener);
    return () => {
      state.listeners.delete(listener);
    };
  }, []);

  const setMode = useCallback((mode: ThemeMode) => {
    const state = getThemeState();
    state.mode = mode;
    try {
      localStorage.setItem('theme_mode', mode);
    } catch {}
    state.listeners.forEach((listener) => listener());
  }, []);

  const currentMode = getThemeState().mode;
  const theme = currentMode === 'dark' ? darkTheme : lightTheme;

  const value: ThemeContextValue = { mode: currentMode, setMode, theme };

  return (
    <MuiThemeProvider theme={theme}>
      <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    </MuiThemeProvider>
  );
}