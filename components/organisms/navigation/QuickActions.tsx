'use client';

import { Card, CardContent, Typography, Box } from '@mui/material';
import React from 'react';
import { QuickActionButton } from '@/components/molecules/navigation';

export interface QuickAction {
  label: string;
  icon: React.ReactNode;
  color?: 'primary' | 'secondary' | 'warning' | 'error' | 'info' | 'success';
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
}

export interface QuickActionsProps {
  title?: string;
  actions: QuickAction[];
  onAction?: (label: string) => void;
}

export function QuickActions({
  title,
  actions,
  onAction,
}: QuickActionsProps) {
  const handleClick = (action: QuickAction, label: string) => {
    if (action.onClick) {
      action.onClick();
    } else if (action.href) {
      window.location.href = action.href;
    }
    if (onAction) {
      onAction(label);
    }
  };

  return (
    <Card elevation={1}>
      <CardContent>
        {title && (
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>{title}</Typography>
        )}
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
          gap: 1,
        }}>
          {actions.map((action, idx) => (
            <QuickActionButton
              key={idx}
              label={action.label}
              icon={action.icon}
              onClick={() => handleClick(action, action.label)}
              href={action.href}
              disabled={action.disabled}
              color={action.color}
            />
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}

export default QuickActions;