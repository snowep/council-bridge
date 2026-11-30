'use client';

import { Tooltip } from '@mui/material';
import { ButtonPrimitive, type ButtonPrimitiveProps } from '@/components/atoms/buttons';
import React from 'react';

export interface QuickActionButtonProps {
  label: string;
  icon: React.ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  variant?: ButtonPrimitiveProps['variant'];
  color?: ButtonPrimitiveProps['color'];
  tooltipTitle?: string;
}

export function QuickActionButton({
  label,
  icon,
  onClick,
  href,
  disabled = false,
  variant = 'outlined',
  color = 'primary',
  tooltipTitle,
}: QuickActionButtonProps) {
  const handleClick = () => {
    if (href && !onClick) {
      window.location.href = href;
      return;
    }
    onClick?.();
  };

  const button = (
    <ButtonPrimitive
      variant={variant}
      color={color}
      startIcon={icon}
      onClick={handleClick}
      fullWidth
      disabled={disabled}
      sx={{
        justifyContent: 'flex-start',
        textTransform: 'none',
        py: 1,
        minWidth: 120,
      }}
    >
      {label}
    </ButtonPrimitive>
  );

  if (tooltipTitle) {
    return <Tooltip title={tooltipTitle}>{button}</Tooltip>;
  }

  return button;
}

export default QuickActionButton;