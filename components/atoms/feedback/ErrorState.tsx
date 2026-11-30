'use client';

import { Box, Typography, Button, Alert } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title = 'Error',
  message,
  onRetry,
  retryLabel = 'Retry',
}: ErrorStateProps) {
  return (
    <Box sx={{ p: 3, textAlign: 'center' }}>
      <Alert severity="error" onClose={() => {}} sx={{ mb: 2 }}>
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
            {title}
          </Typography>
          <Typography variant="body2">{message}</Typography>
          {onRetry && (
            <Button
              onClick={onRetry}
              startIcon={<RefreshIcon />}
              size="small"
              sx={{ mt: 2 }}
            >
              {retryLabel}
            </Button>
          )}
        </Box>
      </Alert>
    </Box>
  );
}