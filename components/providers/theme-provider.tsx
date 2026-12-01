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

// Default mode for SSR - light is safe default that matches most server renders
let themeState: {
  mode: ThemeMode;
  listeners: Set<() => void>;
} | null = null;

function getThemeState() {
  if (!themeState) {
    themeState = {
      mode: 'light', // Default safe value for SSR
      listeners: new Set(),
    };
  }
  return themeState;
}

function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';

  // Try localStorage first
  try {
    const saved = localStorage.getItem('theme_mode') as ThemeMode | null;
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {}

  // Fallback to system preference
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }

  return 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>('light');

  // On mount, read from localStorage (client-only) to match hydrated state
  useEffect(() => {
    const state = getThemeState();
    const clientTheme = getStoredTheme();

    // Update state if different from SSR default
    if (clientTheme !== 'light') {
      state.mode = clientTheme;
    }

    setTheme(clientTheme);

    const listener = () => {
      setTheme(state.mode);
    };
    state.listeners.add(listener);

    return () => {
      state.listeners.delete(listener);
    };
  }, []);

  const setMode = useCallback((mode: ThemeMode) => {
    const state = getThemeState();
    state.mode = mode;

    // Persist to localStorage
    try {
      localStorage.setItem('theme_mode', mode);
    } catch {}

    state.listeners.forEach((listener) => listener());
  }, []);

  const themeObj = theme === 'dark' ? darkTheme : lightTheme;

  const value: ThemeContextValue = { mode: theme, setMode, theme: themeObj };

  return (
    <MuiThemeProvider theme={themeObj}>
      <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    </MuiThemeProvider>
  );
}