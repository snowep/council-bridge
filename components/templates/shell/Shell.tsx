'use client';

import { Box, Toolbar, Typography, IconButton } from '@mui/material';
import { MenuOpenOutlined, CloseOutlined } from '@mui/icons-material';

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Top bar with navigation toggle */}
      <Toolbar
        sx={{
          px: 2,
          bgcolor: 'background.paper',
          borderBottom: 1,
          borderColor: 'divider',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton
            onClick={() => {}}
            aria-label="Toggle navigation"
            sx={{ width: 24, height: 24 }}
          >
            <MenuOpenOutlined />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Council Bridge
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton
            onClick={() => {}}
            aria-label="Toggle theme"
            sx={{ p: 1 }}
          >
            {'theme-icon'}
          </IconButton>
        </Box>
      </Toolbar>

      {/* Content area */}
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {children}
      </Box>
    </Box>
  );
}