'use client';

import { TextField, InputAdornment, IconButton } from '@mui/material';
import { SearchOutlined, ClearOutlined } from '@mui/icons-material';
import React from 'react';

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  onClear?: () => void;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  'aria-label'?: string;
}

export function SearchField({
  value,
  onChange,
  placeholder = 'Search...',
  disabled = false,
  onClear,
  size = 'small',
  fullWidth = true,
  'aria-label': ariaLabel = 'Search',
}: SearchFieldProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  const handleClear = () => {
    onChange('');
    onClear?.();
  };

  return (
    <TextField
      placeholder={placeholder}
      size={size}
      fullWidth={fullWidth}
      value={value}
      onChange={handleChange}
      disabled={disabled}
      aria-label={ariaLabel}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchOutlined color="action" sx={{ mr: 1 }} />
            </InputAdornment>
          ),
          endAdornment: value
            ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  onClick={handleClear}
                  aria-label="Clear search"
                  disabled={disabled}
                  sx={{ p: 0 }}
                >
                  <ClearOutlined fontSize="small" />
                </IconButton>
              </InputAdornment>
            )
            : undefined,
        },
      }}
    />
  );
}

export default SearchField;