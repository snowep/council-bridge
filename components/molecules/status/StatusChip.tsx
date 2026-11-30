'use client';

import { Chip } from '@mui/material';
import { StatusIndicator, type StatusIndicatorProps } from '@/components/atoms/badges';

export interface StatusChipProps extends Omit<StatusIndicatorProps, 'variant'> {
  label: string;
  variant?: 'filled' | 'outlined';
  size?: 'small' | 'medium';
  showIcon?: boolean;
  customColor?: string;
  color?: string; // alias for customColor for convenience
}

const STATUS_COLOR_MAP: Record<string, StatusIndicatorProps['status']> = {
  pending: 'warning',
  approved: 'success',
  completed: 'success',
  rejected: 'error',
  failed: 'error',
  active: 'success',
  idle: 'info',
  speaking: 'primary',
  vacant: 'default',
  connected: 'success',
  disconnected: 'error',
  connecting: 'warning',
  error: 'error',
  warning: 'warning',
  info: 'info',
  success: 'success',
} as const;

type MuiChipColor = 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success' | 'default';

export function StatusChip({
  label,
  status = 'info',
  variant = 'outlined',
  size = 'small',
  showIcon = false,
  customColor,
}: StatusChipProps) {
  const mappedStatus = STATUS_COLOR_MAP[status.toLowerCase()] ?? 'info';
  const chipColor = customColor ? undefined : (mappedStatus as MuiChipColor);

  return (
    <Chip
      label={label}
      size={size}
      variant={variant}
      color={chipColor}
      sx={{
        fontWeight: 600,
        fontSize: size === 'small' ? '0.65rem' : '0.75rem',
        height: size === 'small' ? 20 : 24,
        borderRadius: 1,
        ...(customColor && {
          borderColor: customColor,
          color: customColor,
          '& .MuiChip-icon': { color: customColor },
        }),
      }}
      icon={showIcon ? <StatusIndicator status={mappedStatus} size={size} /> : undefined}
    />
  );
}

export default StatusChip;