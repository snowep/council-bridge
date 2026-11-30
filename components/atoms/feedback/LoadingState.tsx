'use client';

import { Box, Typography, CircularProgress } from '@mui/material';

export interface LoadingStateProps {
  message?: string;
  fullHeight?: boolean;
}

export function LoadingState({ message = 'Loading...', fullHeight = false }: LoadingStateProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: fullHeight ? '60vh' : '200px',
      }}
    >
      <CircularProgress />
      <Typography variant="body2" sx={{ ml: 2 }}>{message}</Typography>
    </Box>
  );
}