// Runtime Control Component
// Phase 10: Allows Founder to see and switch between runtimes

import { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Button, Chip, Alert, Divider } from '@mui/material';
import { RefreshOutlined, PlayArrow, ArrowForward } from '@mui/icons-material';
import { apiClient } from '@shared/api/client';

const RUNTIME_TYPES = ['claude', 'hermes'] as const;

export type RuntimeInfo = {
  activeRuntime: typeof RUNTIME_TYPES[number] | null;
  connectionStatus: 'disconnected' | 'connecting' | 'connected' | 'disconnecting' | 'switching' | 'error';
  sessionId: string | null;
  connectedAt: string | null;
  lastHeartbeatAt: string | null;
  leaseExpiresAt: string | null;
  lastError: string | null;
};

export default function RuntimeControl() {
  const [runtimeState, setRuntimeState] = useState<RuntimeInfo>({
    activeRuntime: null,
    connectionStatus: 'disconnected',
    sessionId: null,
    connectedAt: null,
    lastHeartbeatAt: null,
    leaseExpiresAt: null,
    lastError: null
  });
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const fetchRuntimeState = useCallback(async () => {
    try {
      const data = await apiClient.get<{ data: RuntimeInfo }>('/api/runtime');
      setRuntimeState(data.data);
      setShowError(false);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to fetch runtime state');
      setShowError(true);
    }
  }, []);

  useEffect(() => {
    fetchRuntimeState();
    const interval = setInterval(fetchRuntimeState, 5000);
    return () => clearInterval(interval);
  }, [fetchRuntimeState]);

  const handleConnect = async (runtime: typeof RUNTIME_TYPES[number]) => {
    try {
      await apiClient.post('/api/runtime/connect', { runtime });
      fetchRuntimeState();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to connect runtime');
      setShowError(true);
    }
  };

  const handleDisconnect = async () => {
    try {
      await apiClient.post('/api/runtime/disconnect', { session_id: runtimeState.sessionId });
      fetchRuntimeState();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to disconnect');
      setShowError(true);
    }
  };

  const handleSwitch = async (newRuntime: typeof RUNTIME_TYPES[number]) => {
    try {
      await apiClient.post('/api/runtime/switch', {
        new_runtime: newRuntime,
        session_id: runtimeState.sessionId
      });
      fetchRuntimeState();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to switch runtime');
      setShowError(true);
    }
  };

  const statusLabels: Record<string, string> = {
    disconnected: 'Disconnected',
    connecting: 'Connecting',
    connected: 'Connected',
    disconnecting: 'Disconnecting',
    switching: 'Switching',
    error: 'Error'
  };

  return (
    <Box sx={{ p: 2, mb: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Chip
          label={runtimeState.activeRuntime ?? 'None'}
          color={runtimeState.activeRuntime ? 'primary' : 'default'}
          variant={runtimeState.connectionStatus === 'connected' ? 'filled' : 'outlined'}
        />
        <Typography variant="body2" color="text.secondary">
          {statusLabels[runtimeState.connectionStatus]}
        </Typography>
      </Box>

      {runtimeState.sessionId && (
        <Typography variant="caption" color="text.secondary">
          Session: {runtimeState.sessionId?.slice(0, 8)}...
        </Typography>
      )}

      <Divider sx={{ my: 1 }} />

      {runtimeState.activeRuntime ? (
        <>
          <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshOutlined />}
              onClick={handleDisconnect}
              disabled={runtimeState.connectionStatus !== 'connected'}
              aria-label="Disconnect runtime"
            >
              Disconnect
            </Button>
            {runtimeState.activeRuntime !== 'claude' && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<ArrowForward />}
                onClick={() => handleSwitch('claude')}
                aria-label="Switch to Claude runtime"
              >
                Cl. Code
              </Button>
            )}
            {runtimeState.activeRuntime !== 'hermes' && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<ArrowForward />}
                onClick={() => handleSwitch('hermes')}
                aria-label="Switch to Hermes runtime"
              >
                Hermes
              </Button>
            )}
          </Box>
        </>
      ) : (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="contained"
            size="small"
            startIcon={<PlayArrow />}
            onClick={() => handleConnect('claude')}
            aria-label="Connect Claude runtime"
          >
            Connect Claude
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<PlayArrow />}
            onClick={() => handleConnect('hermes')}
            aria-label="Connect Hermes runtime"
          >
            Connect Hermes
          </Button>
        </Box>
      )}

      {showError && (
        <Alert severity="error" sx={{ mt: 1, fontSize: '0.8rem' }} aria-live="polite">
          {errorMessage}
        </Alert>
      )}
    </Box>
  );
}