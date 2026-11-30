'use client';

import { Box, Typography } from '@mui/material';
import React from 'react';
import { EmptyState } from '@/components/atoms/feedback';
import { ButtonPrimitive, type ButtonPrimitiveProps } from '@/components/atoms/buttons';

export interface EmptyStateWithActionProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  onAction?: () => void;
  actionVariant?: ButtonPrimitiveProps['variant'];
  actionColor?: ButtonPrimitiveProps['color'];
}

export function EmptyStateWithAction({
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
  actionVariant = 'primary',
  actionColor = 'primary',
}: EmptyStateWithActionProps) {
  return (
    <EmptyState
      title={title}
      description={description}
      action={
        actionLabel && onAction ? (
          <ButtonPrimitive
            variant={actionVariant}
            color={actionColor}
            startIcon={actionIcon}
            onClick={onAction}
          >
            {actionLabel}
          </ButtonPrimitive>
        ) : undefined
      }
    />
  );
}

export default EmptyStateWithAction;