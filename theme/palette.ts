import type { PaletteOptions } from '@mui/material/styles';

const COBALT = {
  main: '#90caf9',
  light: '#e3f2fd',
  dark: '#42a5f5',
  contrastText: '#0d1b2a',
};

const TEAL = {
  main: '#4db6ac',
  light: '#b2dfdb',
  dark: '#009688',
  contrastText: '#002121',
};

const SEMANTIC = {
  positive: { main: '#4cc38a', light: '#81e6aa', dark: '#2e8b57' },
  negative: { main: '#e5484d', light: '#ef7a7c', dark: '#b71c1c' },
  warning: { main: '#ffb300', light: '#ffe082', dark: '#ff8f00' },
};

export const lightPalette: PaletteOptions = {
  mode: 'light',
  primary: COBALT,
  secondary: TEAL,
  background: {
    default: '#f5f7fa',
    paper: '#ffffff',
  },
  text: {
    primary: '#111827',
    secondary: '#4b5563',
    disabled: '#9ca3af',
  },
  divider: 'rgba(17,24,39,0.08)',
  success: SEMANTIC.positive,
  error: SEMANTIC.negative,
  warning: SEMANTIC.warning,
  info: COBALT,
};

export const darkPalette: PaletteOptions = {
  mode: 'dark',
  primary: COBALT,
  secondary: TEAL,
  background: {
    default: '#0f1115',
    paper: '#161920',
  },
  text: {
    primary: '#eef0f5',
    secondary: '#a3a9b8',
    disabled: '#6b7487',
  },
  divider: 'rgba(238,240,245,0.08)',
  success: SEMANTIC.positive,
  error: SEMANTIC.negative,
  warning: SEMANTIC.warning,
  info: COBALT,
};