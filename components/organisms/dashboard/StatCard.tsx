'use client';

import {
  Card, CardContent, Typography, Button, Box
} from '@mui/material';
import { Add } from '@mui/icons-material';
import React from 'react';
import { LoadingSkeleton } from '@/components/molecules/feedback';
import { ErrorStateWithRetry } from '@/components/molecules/feedback';
import { StatusChip } from '@/components/molecules/status';

export interface StatData {
  label: string;
  value: number;
  secondary: string;
  icon: React.ReactNode;
  color: 'primary' | 'secondary' | 'warning' | 'error' | 'info' | 'success';
  loading: boolean;
  error: string | null;
  onClick: () => void;
  emptyAction?: { label: string; onClick: () => void } | null;
}

export interface StatCardProps {
  stat: StatData;
  onRetry?: () => void;
}

const getPendingCount = (secondaryStr: string): number => {
  const match = secondaryStr.match(/(\d+) of/);
  return match ? parseInt(match[1], 10) : 0;
};

const getStatusText = (count: number, total: number) => {
  if (total === 0) return 'None';
  if (count === 0) return `0 of ${total} pending`;
  return `${count} of ${total} pending`;
};

export function StatCard({ stat, onRetry }: StatCardProps) {
  const { label, value, secondary, icon, color, loading, error, emptyAction, onClick } = stat;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  if (loading) {
    return (
      <Card
        elevation={2}
        sx={{
          height: '100%',
          minHeight: 160,
          border: '1px solid',
          borderColor: 'divider',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
          cursor: 'pointer',
          position: 'relative',
        }}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="button"
        aria-label={`${label} card: loading`}
      >
        <CardContent sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>{label}</Typography>
          <LoadingSkeleton variant="text" width="40%" height={40} sx={{ mb: 1 }} />
          <LoadingSkeleton variant="text" width="80%" height={16} />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card
        elevation={2}
        sx={{
          height: '100%',
          minHeight: 160,
          border: '1px solid',
          borderColor: 'divider',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
          cursor: 'pointer',
        }}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="button"
        aria-label={`${label} card: error - ${error}`}
      >
        <CardContent sx={{ display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'center', textAlign: 'center', p: 2 }}>
          <ErrorStateWithRetry
            title={label}
            message={error}
            onRetry={onRetry}
            retryLabel="Retry"
          />
        </CardContent>
      </Card>
    );
  }

  const pendingCount = getPendingCount(secondary);
  const statusText = getStatusText(pendingCount, pendingCount || value);

  return (
    <Card
      elevation={2}
      sx={{
        height: '100%',
        minHeight: 160,
        border: '1px solid',
        borderColor: 'divider',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
        cursor: 'pointer',
      }}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`${label}: ${value} ${label.toLowerCase()}, ${statusText}`}
    >
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
          <Box
            sx={{
              p: 1.5,
              borderRadius: 1.5,
              bgcolor: `${color}.100`,
              color: `${color}.main`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            aria-hidden="true"
          >
            {icon}
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>{label}</Typography>
            <Typography
              variant="h4"
              sx={{ fontWeight: 700, mb: 0.5 }}
              aria-label={`${value} ${label.toLowerCase()}`}
            >
              {value}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <StatusChip
                label={getStatusText(pendingCount, pendingCount || 1)}
                status={value > 0 ? 'success' : 'default'}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.75rem', height: 20 }}
                icon={
                  <Box
                    sx={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      bgcolor: value > 0
                        ? color === 'warning'
                          ? '#ff6b00'
                          : color === 'info'
                          ? '#0288d1'
                          : '#4caf50'
                        : '#9e9e9e',
                    }}
                  />
                }
              />
              {secondary && (
                <Typography variant="caption" color="text.secondary">{secondary}</Typography>
              )}
            </Box>
          </Box>
        </Box>
        {emptyAction && (
          <Box sx={{ mt: 1, pt: 1, borderTop: 1, borderColor: 'divider' }}>
            <Button
              size="small"
              variant="outlined"
              fullWidth
              startIcon={<Add fontSize="small" />}
              onClick={(e) => { e.stopPropagation(); emptyAction.onClick(); }}
            >
              {emptyAction.label}
            </Button>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

export default StatCard;