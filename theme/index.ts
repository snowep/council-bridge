import { createTheme, type Theme } from '@mui/material/styles';
import { lightPalette, darkPalette } from './palette';
import { typography } from './typography';
import { components } from './components';

const baseTheme = {
  typography,
  shape: { borderRadius: 8 },
  spacing: 8,
  components,
};

export const lightTheme = createTheme({
  ...baseTheme,
  palette: lightPalette,
});

export const darkTheme = createTheme({
  ...baseTheme,
  palette: darkPalette,
});

export type { Theme } from '@mui/material/styles';
export { lightPalette, darkPalette } from './palette';
export { typography } from './typography';
export { components } from './components';