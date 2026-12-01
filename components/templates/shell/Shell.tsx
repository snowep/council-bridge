'use client';

import { useState } from 'react';
import { Box, Toolbar, Typography, IconButton, CssBaseline } from '@mui/material';
import { MenuOpenOutlined, CloseOutlined, Brightness4, Brightness7 } from '@mui/icons-material';
import { usePathname } from 'next/navigation';
import { MainNav } from '@/components/organisms/navigation/MainNav';
import { useThemeStore } from '@/components/providers/theme-provider';

export function Shell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  const isActive = (key: string) => pathname.includes(key);

  const handleToggle = () => {
    setCollapsed(!collapsed);
  };

  const { mode, setMode } = useThemeStore();

  const toggleTheme = () => {
    setMode(mode === 'light' ? 'dark' : 'light');
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <CssBaseline />
      {/* Sidebar navigation */}
      <MainNav
        collapsed={collapsed}
        onToggle={handleToggle}
        isActive={isActive}
      />
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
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
              onClick={handleToggle}
              aria-label="Toggle navigation"
              sx={{ width: 24, height: 24 }}
            >
              {collapsed ? <CloseOutlined /> : <MenuOpenOutlined />}
            </IconButton>
            <Typography variant="h6" sx={{ flexGrow: 1 }}>
              Council Bridge
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <IconButton
              onClick={toggleTheme}
              aria-label="Toggle theme"
              sx={{ p: 1 }}
            >
              {mode === 'light' ? <Brightness4 /> : <Brightness7 />}
            </IconButton>
          </Box>
        </Toolbar>

        {/* Content area */}
        <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}