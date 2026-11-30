'use client';

import { Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import type { ButtonProps as MuiButtonProps } from '@mui/material';

const StyledButton = styled(Button)(({ theme }) => ({
  textTransform: 'none',
  fontWeight: 500,
  borderRadius: theme.shape.borderRadius,
  minHeight: '36px',
  padding: '8px 16px',
  fontFamily: theme.typography.fontFamily,
  transition: 'background-color 150ms ease, box-shadow 150ms ease',
  '&:hover': {
    boxShadow: 'none',
  },
}));

type ButtonVariant = 'primary' | 'secondary' | 'outlined' | 'ghost';

export interface ButtonPrimitiveProps extends Omit<MuiButtonProps, 'variant' | 'color' | 'size'> {
  variant?: ButtonVariant;
  color?: 'primary' | 'secondary' | 'inherit' | 'error' | 'info' | 'success' | 'warning';
  size?: 'small' | 'medium' | 'large';
}

export function ButtonPrimitive({
  variant = 'primary',
  color = 'primary',
  size = 'small',
  ...props
}: ButtonPrimitiveProps) {
  const muiVariant = variant === 'primary' ? 'contained' :
                     variant === 'secondary' ? 'contained' :
                     variant === 'outlined' ? 'outlined' : 'text';

  const customSx = {
    ...(variant === 'outlined' && { borderColor: 'primary.main', color: 'primary.main' }),
    ...(variant === 'ghost' && { color: 'primary.main' }),
  };

  return (
    <StyledButton
      variant={muiVariant}
      color={variant === 'secondary' ? 'secondary' : color}
      size={size}
      sx={customSx}
      {...props}
    />
  );
}