'use client';

import { TextField, FormHelperText, Box } from '@mui/material';
import React from 'react';
import { ErrorState } from '@/components/atoms/feedback';

export interface FormFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: string;
  fullWidth?: boolean;
  multiline?: boolean;
  rows?: number;
  maxRows?: number;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';
  name?: string;
  'aria-describedby'?: string;
  autoComplete?: string;
}

export function FormField({
  label,
  value,
  onChange,
  placeholder,
  disabled = false,
  required = false,
  error = false,
  helperText,
  fullWidth = true,
  multiline = false,
  rows,
  maxRows,
  type = 'text',
  name,
  'aria-describedby': ariaDescribedBy,
  autoComplete,
}: FormFieldProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange(e.target.value);
  };

  return (
    <Box sx={{ width: fullWidth ? '100%' : 'auto' }}>
      <TextField
        label={label}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        error={error}
        fullWidth={fullWidth}
        multiline={multiline}
        rows={rows}
        maxRows={maxRows}
        type={type}
        name={name}
        aria-describedby={ariaDescribedBy}
        autoComplete={autoComplete}
        variant="outlined"
        size="small"
      />
      {error && helperText && (
        <FormHelperText sx={{ mt: 0.5 }}>{helperText}</FormHelperText>
      )}
      {!error && helperText && (
        <FormHelperText sx={{ mt: 0.5 }}>{helperText}</FormHelperText>
      )}
    </Box>
  );
}

export default FormField;