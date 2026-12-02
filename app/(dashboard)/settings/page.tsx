'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  IconButton,
  Tooltip,
  Divider,
  Alert,
  Switch,
  Chip,
} from '@mui/material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';
import { useThemeStore } from '@/components/providers/theme-provider';
import { RefreshOutlined, SaveOutlined } from '@mui/icons-material';

const SettingsPage: React.FC = () => {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const { mode: themeMode, setMode } = useThemeStore();
  const [error, setError] = useState<string | null>(null);
  const [showSavedToast, setShowSavedToast] = useState(false);
  // Use local state for controls, sync to theme store
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [sessionTimeout, setSessionTimeout] = useState(30);

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  // Load settings from localStorage on auth
  useEffect(() => {
    if (!authLoading && authContext) {
      try {
        const savedNotifications = localStorage.getItem('settings-notifications');
        if (savedNotifications !== null) setNotificationsEnabled(savedNotifications === 'true');
        const savedTimeout = localStorage.getItem('settings-session-timeout');
        if (savedTimeout) setSessionTimeout(parseInt(savedTimeout, 10));
      } catch { }
    }
  }, [authLoading, authContext]);

  // Save settings with consistent key
  const saveSettings = useCallback(async (mode?: 'light' | 'dark', notifications?: boolean, timeout?: number) => {
    try {
      const effectiveMode = mode ?? themeMode;
      const effectiveNotifications = notifications ?? notificationsEnabled;
      const effectiveTimeout = timeout ?? sessionTimeout;
      // Use single authoritative key for theme (theme_mode) - the global theme provider already uses this
      localStorage.setItem('theme_mode', effectiveMode);
      localStorage.setItem('settings-notifications', String(effectiveNotifications));
      localStorage.setItem('settings-session-timeout', String(effectiveTimeout));
      setShowSavedToast(true);
      setTimeout(() => setShowSavedToast(false), 3000);
    } catch {
      setError('Failed to save settings');
    }
  }, [themeMode, notificationsEnabled, sessionTimeout]);

  // Refresh settings from storage (reload all settings)
  const handleRefresh = useCallback(() => {
    setError(null);
    try {
      const savedTheme = localStorage.getItem('theme_mode') || localStorage.getItem('settings-light-mode');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setMode(savedTheme);
      }
      const savedNotifications = localStorage.getItem('settings-notifications');
      if (savedNotifications !== null) setNotificationsEnabled(savedNotifications === 'true');
      const savedTimeout = localStorage.getItem('settings-session-timeout');
      if (savedTimeout) setSessionTimeout(parseInt(savedTimeout, 10));
    } catch { }
  }, [setMode]);

  if (authLoading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}><Typography variant="body1">Loading settings...</Typography></Box>;
  }

  if (!authContext) return null;

  return (
    <Box sx={{ width: '100%', maxWidth: 700 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Settings</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Save"><IconButton onClick={() => saveSettings()} aria-label="Save"><SaveOutlined /></IconButton></Tooltip>
          <Tooltip title="Refresh"><IconButton onClick={handleRefresh} aria-label="Refresh"><RefreshOutlined /></IconButton></Tooltip>
        </Box>
      </Box>

      {error && <Alert severity="error" onClose={() => setError(null)} aria-live="polite" sx={{ mb: 2 }}>{error}</Alert>}
      {showSavedToast && <Alert severity="success" sx={{ mb: 2 }}>Settings saved successfully</Alert>}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6">Theme</Typography>
          <Divider />
          <Tooltip title="Toggle theme">
            <Chip
              label={themeMode === 'dark' ? 'Dark' : 'Light'}
              size="small"
              color={themeMode === 'dark' ? 'primary' : 'secondary'}
              variant="outlined"
              sx={{ cursor: 'pointer' }}
              onClick={() => {
                const newMode = themeMode === 'dark' ? 'light' : 'dark';
                setMode(newMode);
                saveSettings(newMode);
              }}
            />
          </Tooltip>
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6">Notifications</Typography>
          <Divider />
          <Switch
            checked={notificationsEnabled}
            onChange={(e) => {
              const t = e.target as HTMLInputElement;
              const newValue = t.checked;
              setNotificationsEnabled(newValue);
              // Save immediately with the new value (fixes race condition)
              saveSettings(undefined, newValue, undefined);
            }}
          />
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6">Session Timeout</Typography>
          <Divider />
          <div>{sessionTimeout} minutes</div>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6">Session</Typography>
          <Typography variant="body2" color="text.secondary">Token loaded</Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default SettingsPage;