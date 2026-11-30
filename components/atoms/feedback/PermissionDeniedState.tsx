'use client';

import { Box, Button, Alert } from '@mui/material';

export interface PermissionDeniedStateProps {
  message?: string;
  onGrantAccess?: () => void;
}

export function PermissionDeniedState({
  message = 'You do not have permission to access this resource.',
  onGrantAccess,
}: PermissionDeniedStateProps) {
  return (
    <Box sx={{ p: 3, textAlign: 'center' }}>
      <Alert severity="warning" sx={{ mb: 2 }}>
        {message}
        {onGrantAccess && (
          <Button
            onClick={onGrantAccess}
            size="small"
            sx={{ mt: 2 }}
          >
            Request Access
          </Button>
        )}
      </Alert>
    </Box>
  );
}