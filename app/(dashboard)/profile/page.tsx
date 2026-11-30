'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Chip,
  Alert,
  Card,
  CardContent,
  Button,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
} from '@mui/material';
import {
  RefreshOutlined,
  EditOutlined,
  LogoutOutlined,
  SecurityOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';

const ProfilePage: React.FC = () => {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  const handleRefresh = () => {
    // Refresh would happen via parent context
    setError(null);
  };

  const handleLogout = () => {
    localStorage.removeItem('session_token');
    router.push('/login');
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <Typography>Loading profile...</Typography>
      </Box>
    );
  }

  if (!authContext) {
    return null;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: 600 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Profile</Typography>
        <Tooltip title="Refresh">
          <IconButton onClick={handleRefresh} aria-label="Refresh">
            <RefreshOutlined />
          </IconButton>
        </Tooltip>
      </Box>

      {error && (
        <Alert severity="error" onClose={() => setError(null)} aria-live="polite" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Account Information</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box>
              <Typography variant="caption" color="text.secondary">Owner Type</Typography>
              <Chip label={authContext.owner_type} size="small" variant="outlined" />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Owner ID</Typography>
              <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                {authContext.owner_id}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Runtime</Typography>
              <Chip label={authContext.runtime} size="small" variant="outlined" color="primary" />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Session ID</Typography>
              <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                {authContext.session_id}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Permissions</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                {authContext.permissions.length > 0 ? (
                  authContext.permissions.map((perm) => (
                    <Chip key={perm} label={perm} size="small" variant="outlined" />
                  ))
                ) : (
                  <Typography variant="body2" color="text.secondary">No permissions</Typography>
                )}
              </Box>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Session Expires At</Typography>
              <Typography variant="body2">
                {formatDate(authContext.expires_at)}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Issued At</Typography>
              <Typography variant="body2">
                {formatDate(authContext.issued_at)}
              </Typography>
            </Box>
            {authContext.founder_signed !== undefined && (
              <Box>
                <Typography variant="caption" color="text.secondary">Founder Signed</Typography>
                <Chip
                  label={authContext.founder_signed ? 'Yes' : 'No'}
                  size="small"
                  variant="outlined"
                  color={authContext.founder_signed ? 'success' : 'default'}
                />
              </Box>
            )}
          </Box>
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Quick Actions</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">Session Token</Typography>
              <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'text.secondary' }}>
                {localStorage.getItem('session_token')?.substring(0, 20)}...
              </Typography>
            </Box>
            <Divider />
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="outlined"
                startIcon={<SecurityOutlined />}
                onClick={() => {/* TODO: navigate to security page */}}
              >
                Security Settings
              </Button>
              <Button
                variant="outlined"
                startIcon={<EditOutlined />}
                onClick={() => {/* TODO: navigate to edit profile */}}
              >
                Edit Profile
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>Session Actions</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<LogoutOutlined />}
              color="error"
              onClick={() => setLogoutDialogOpen(true)}
            >
              Log Out
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Logout Confirmation Dialog */}
      <Dialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Confirm Logout</DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Are you sure you want to log out? Your session will be terminated.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Owner: {authContext.owner_type} / {authContext.owner_id}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLogoutDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleLogout}>
            Log Out
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProfilePage;