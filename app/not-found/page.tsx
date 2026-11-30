'use client';

import React, { useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  RefreshOutlined,
  HomeOutlined,
  ArrowBackOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';

const NotFoundPage: React.FC = () => {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <Typography variant="body1">Loading...</Typography>
      </Box>
    );
  }

  if (!authContext) {
    return null;
  }

  return (
    <Box sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      textAlign: 'center',
      px: 3,
    }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h1" sx={{ fontSize: '4rem', fontWeight: 700, mb: 2, color: 'error.main' }}>
          404
        </Typography>
        <Typography variant="h5" sx={{ fontWeight: 500, mb: 2 }}>
          Page Not Found
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          The page you're looking for doesn't exist or has been moved.
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, mb: 4 }}>
        <Button
          variant="contained"
          startIcon={<HomeOutlined />}
          onClick={() => router.push('/')}
        >
          Go Home
        </Button>
        <Button
          variant="outlined"
          startIcon={<ArrowBackOutlined />}
          onClick={() => router.back()}
        >
          Go Back
        </Button>
      </Box>

      <Box>
        <Tooltip title="Refresh page">
          <IconButton aria-label="refresh">
            <RefreshOutlined />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
};

export default NotFoundPage;