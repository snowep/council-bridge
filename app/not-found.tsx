'use client';

import { notFound } from 'next/navigation';
import { Box, Typography, Button, Container, Paper } from '@mui/material';
import { RefreshOutlined, HomeOutlined } from '@mui/icons-material';

export default function NotFoundPage() {
  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          py: 4,
        }}
      >
        <Paper
          elevation={3}
          sx={{
            p: 4,
            borderRadius: 2,
            textAlign: 'center',
            width: '100%',
          }}
        >
          <Box sx={{ mb: 3 }}>
            <Typography
              variant="h1"
              sx={{
                fontSize: '4rem',
                fontWeight: 700,
                color: 'text.primary',
                mb: 1,
              }}
            >
              404
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 500, mb: 2 }}>
              Page Not Found
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              The page you're looking for doesn't exist or has been moved.
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              startIcon={<HomeOutlined />}
              href="/"
              sx={{ minWidth: 120 }}
            >
              Go Home
            </Button>
            <Button
              variant="outlined"
              startIcon={<RefreshOutlined />}
              onClick={() => window.history.back()}
              sx={{ minWidth: 120 }}
            >
              Go Back
            </Button>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}