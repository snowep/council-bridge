'use client';

import { FormControl, InputLabel, Select, MenuItem, type SelectChangeEvent } from '@mui/material';
import React from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  name?: string;
  'aria-describedby'?: string;
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  disabled = false,
  required = false,
  error = false,
  helperText,
  size = 'small',
  fullWidth = true,
  name,
  'aria-describedby': ariaDescribedBy,
}: SelectFieldProps) {
  const handleChange = (e: SelectChangeEvent<string>) => {
    onChange(e.target.value);
  };

  return (
    <FormControl fullWidth={fullWidth} size={size} required={required} error={error} component="fieldset">
      <InputLabel id={`${name}-label`}>{label}</InputLabel>
      <Select
        labelId={`${name}-label`}
        value={value}
        label={label}
        name={name}
        onChange={handleChange}
        disabled={disabled}
        aria-describedby={ariaDescribedBy}
      >
        {options.map((opt) => (
          <MenuItem key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </MenuItem>
        ))}
      </Select>
      {helperText && <p id={`${name}-helper`} style={{ display: 'none' }}>{helperText}</p>}
    </FormControl>
  );
}

export default SelectField;