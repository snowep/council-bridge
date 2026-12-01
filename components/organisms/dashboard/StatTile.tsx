'use client';

import React from 'react';
import { Box, Typography, Tooltip } from '@mui/material';
import { Refresh as RefreshIcon } from '@mui/icons-material';

export interface StatTileData {
  label: string;
  value: number;
  change?: { value: number; period: string };
  status: 'nominal' | 'warning' | 'critical';
  icon?: React.ReactNode;
  onClick?: () => void;
}

export interface StatTileProps {
  stat: StatTileData;
  onRefresh?: () => void;
}

const statusColors = {
  nominal: '#4cc38a',
  warning: '#ffb300',
  critical: '#e5484d',
};

const statusLabels = {
  nominal: 'Nominal',
  warning: 'Warning',
  critical: 'Critical',
};

export function StatTile({ stat, onRefresh }: StatTileProps) {
  const { label, value, change, status, icon, onClick } = stat;
  const statusColor = statusColors[status];
  const statusLabel = statusLabels[status];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <Box
      component="article"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 96,
        padding: '16px 20px',
        backgroundColor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 12,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'border-color 120ms cubic-bezier(0.22, 1, 0.36, 1), background-color 120ms cubic-bezier(0.22, 1, 0.36, 1)',
        '&:hover': {
          borderColor: onClick ? 'rgba(144,202,249,0.4)' : 'divider',
          backgroundColor: onClick ? 'rgba(144,202,249,0.03)' : 'background.paper',
        },
        position: 'relative',
      }}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={onClick ? 0 : -1}
      role={onClick ? 'button' : 'article'}
      aria-label={onClick ? `${label}: ${value.toLocaleString()}, ${statusLabel}` : undefined}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {icon && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: 'rgba(144,202,249,0.1)',
                color: '#90caf9',
              }}
              aria-hidden="true"
            >
              {icon}
            </Box>
          )}
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.6875rem' }}>
            {label}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box
            sx={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              backgroundColor: statusColor,
              boxShadow: `0 0 8px ${statusColor}66`,
              animation: status === 'warning' ? 'pulse 2s ease-in-out infinite' : 'none',
            }}
            aria-hidden="true"
          />
          {onRefresh && (
            <Tooltip title="Refresh" arrow>
              <Box
                component="button"
                onClick={(e) => { e.stopPropagation(); onRefresh(); }}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  color: 'text.secondary',
                  '&:hover': { backgroundColor: 'rgba(144,202,249,0.12)', color: '#90caf9' },
                  '&:focus-visible': { outline: '2px solid #90caf9', outlineOffset: 2 },
                }}
                tabIndex={0}
                role="button"
                aria-label="Refresh data"
              >
                <RefreshIcon fontSize="small" />
              </Box>
            </Tooltip>
          )}
        </Box>
      </Box>

      <Typography
        variant="h4"
        sx={{
          fontWeight: 500,
          fontFamily: 'var(--font-family-mono, "Geist Mono", monospace)',
          fontSize: '2rem',
          lineHeight: 1.1,
          mb: 0.5,
          color: 'text.primary',
          fontVariantNumeric: 'tabular-nums',
        }}
        aria-label={`${value.toLocaleString()} ${label.toLowerCase()}`}
      >
        {value.toLocaleString()}
      </Typography>

      {change && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography
            variant="caption"
            sx={{
              fontFamily: 'var(--font-family-mono, "Geist Mono", monospace)',
              fontSize: '0.75rem',
              fontWeight: 500,
              color: change.value >= 0 ? '#4cc38a' : '#e5484d',
            }}
          >
            {change.value >= 0 ? '+' : ''}{change.value.toLocaleString()} {change.period}
          </Typography>
          <Typography variant="caption" color="text.disabled" sx={{ fontSize: '0.75rem' }}>
            {statusLabel}
          </Typography>
        </Box>
      )}
    </Box>
  );
}

export default StatTile;