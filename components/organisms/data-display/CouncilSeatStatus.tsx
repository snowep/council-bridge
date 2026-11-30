'use client';

import { Box, Chip, Typography, Stack, Divider } from '@mui/material';
import React from 'react';

export interface CouncilSeatStatusProps {
  activeSpeakerId?: string | null;
  founderCount?: number;
  activeCount?: number;
  vacantCount?: number;
  replaceableCount?: number;
}

const PRESENCE_CONFIG: Record<string, { label: string; color: string; pulse: boolean }> = {
  idle: { label: 'Idle', color: '#9e9e9e', pulse: false },
  active: { label: 'Active', color: '#4caf50', pulse: true },
  speaking: { label: 'Speaking', color: '#0288d1', pulse: true },
  away: { label: 'Away', color: '#ff9800', pulse: false },
  vacant: { label: 'Vacant', color: '#757575', pulse: false },
  disconnected: { label: 'Disconnected', color: '#f44336', pulse: false },
  connecting: { label: 'Connecting', color: '#ff9800', pulse: true },
};

const presenceStates = ['speaking', 'listening', 'waiting', 'idle', 'vacant'];

export function CouncilSeatStatus({
  activeSpeakerId,
  founderCount = 0,
  activeCount = 0,
  vacantCount = 0,
  replaceableCount = 0,
}: CouncilSeatStatusProps) {
  const statusItems = [
    { label: 'Founder', count: founderCount, color: '#ce93d8', bg: 'rgba(156, 39, 173, 0.15)' },
    { label: 'Active', count: activeCount, color: '#81d4fa', bg: 'rgba(2, 136, 209, 0.15)' },
    { label: 'Replaceable', count: replaceableCount, color: '#a5d6a7', bg: 'rgba(76, 175, 80, 0.15)' },
    { label: 'Vacant', count: vacantCount, color: '#9e9e9e', bg: 'rgba(158, 158, 158, 0.15)' },
  ];

  return (
    <Box sx={{ mt: 2, p: 1.5 }}>
      <Typography variant="caption" color="text.secondary" sx={{ mb: 1, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Seat Status
      </Typography>
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', justifyContent: 'center', mb: 1.5 }}>
        {statusItems.map(item => (
          <Chip
            key={item.label}
            label={`${item.label} (${item.count})`}
            size="small"
            variant="outlined"
            sx={{
              borderColor: item.color,
              color: item.color,
              backgroundColor: item.bg,
              fontWeight: 600,
              '& .MuiChip-label': { padding: '0 8px' },
            }}
          />
        ))}
      </Stack>

      <Divider sx={{ mb: 1, opacity: 0.3 }} />

      <Typography variant="caption" color="text.secondary" sx={{ mb: 1, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Presence States
      </Typography>
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
        {presenceStates.map(state => {
          const config = PRESENCE_CONFIG[state];
          const isActive = state === 'speaking' && activeSpeakerId;
          return (
            <Chip
              key={state}
              label={config.label}
              size="small"
              variant="outlined"
              sx={{
                borderColor: config.color,
                color: config.color,
                backgroundColor: isActive ? `${config.color}20` : 'transparent',
                fontWeight: isActive ? 700 : 500,
                '& .MuiChip-label': { padding: '0 8px' },
              }}
              icon={
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: config.color,
                    animation: config.pulse && isActive ? 'pulse-ring 1.5s ease-out infinite' : 'none',
                  }}
                />
              }
            />
          );
        })}
      </Stack>

      {activeSpeakerId && (
        <Box sx={{ mt: 1.5, p: 1, textAlign: 'center', backgroundColor: 'rgba(255, 107, 0, 0.15)', borderRadius: 1, border: '1px solid rgba(255, 107, 0, 0.4)' }}>
          <Typography variant="caption" sx={{ color: '#ff6b00', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
            🎙️ Active Speaker: Seat {activeSpeakerId}
          </Typography>
        </Box>
      )}
    </Box>
  );
}

export default CouncilSeatStatus;