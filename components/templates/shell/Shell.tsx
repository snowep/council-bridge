'use client';

import { useState } from 'react';
import { Box, Toolbar, Typography, IconButton, CssBaseline, useMediaQuery, useTheme } from '@mui/material';
import { MenuOpenOutlined, CloseOutlined, Brightness4, Brightness7 } from '@mui/icons-material';
import { usePathname } from 'next/navigation';
import { MainNav } from '@/components/organisms/navigation/MainNav';
import { useThemeStore } from '@/components/providers/theme-provider';

export function Shell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = usePathname();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const isActive = (key: string) => pathname.includes(key);

  const handleToggle = () => {
    if (isMobile) {
      setMobileNavOpen(!mobileNavOpen);
    } else {
      setCollapsed(!collapsed);
    }
  };

  const { mode, setMode } = useThemeStore();

  const toggleTheme = () => {
    setMode(mode === 'light' ? 'dark' : 'light');
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <CssBaseline />

      {/* Mobile navigation drawer */}
      {isMobile && (
        <Box
          component="div"
          sx={{
            position: 'fixed',
            top: 0,
            left: mobileNavOpen ? 0 : -280,
            width: 280,
            height: '100vh',
            bgcolor: 'background.paper',
            borderRight: 1,
            borderColor: 'divider',
            zIndex: 1200,
            transition: 'left 0.3s ease',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              right: -10,
              width: 10,
              height: '100%',
              bgcolor: 'transparent',
            },
          }}
          aria-hidden={!mobileNavOpen}
        >
          <MainNav collapsed={false} onToggle={handleToggle} isActive={isActive} />
        </Box>
      )}

      {/* Desktop sidebar navigation */}
      {!isMobile && (
        <MainNav
          collapsed={collapsed}
          onToggle={handleToggle}
          isActive={isActive}
        />
      )}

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
              aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
              sx={{ width: 24, height: 24 }}
            >
              {isMobile ? (mobileNavOpen ? <CloseOutlined /> : <MenuOpenOutlined />) : (collapsed ? <CloseOutlined /> : <MenuOpenOutlined />)}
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