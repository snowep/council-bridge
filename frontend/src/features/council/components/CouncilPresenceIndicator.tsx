import React from 'react';
import { Box, Tooltip, Chip } from '@mui/material';
import type { CouncilPresenceState } from './CouncilPresenceTypes';
import { PRESENCE_CONFIG } from './CouncilPresenceTypes';

interface CouncilPresenceIndicatorProps {
  state: CouncilPresenceState;
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
  pulse?: boolean;
}

// Inject keyframes once globally
if (typeof window !== 'undefined' && !document.getElementById('presence-indicator-keyframes')) {
  const style = document.createElement('style');
  style.id = 'presence-indicator-keyframes';
  style.textContent = `
    @keyframes pulse-ring {
      0% { box-shadow: 0 0 0 0 var(--pulse-color), 0 0 8px var(--pulse-color); }
      70% { box-shadow: 0 0 0 10px transparent, 0 0 8px var(--pulse-color); }
      100% { box-shadow: 0 0 0 0 transparent, 0 0 8px var(--pulse-color); }
    }
  `;
  document.head.appendChild(style);
}

export const CouncilPresenceIndicator: React.FC<CouncilPresenceIndicatorProps> = ({
  state,
  size = 'medium',
  showLabel = false,
  pulse = true,
}) => {
  const config = PRESENCE_CONFIG[state];
  const shouldPulse = pulse && config.pulse;

  const sizeMap = {
    small: { dot: 8, chipHeight: 20, fontSize: '0.6rem' },
    medium: { dot: 12, chipHeight: 24, fontSize: '0.7rem' },
    large: { dot: 16, chipHeight: 28, fontSize: '0.75rem' },
  };

  const s = sizeMap[size];

  if (!showLabel) {
    return (
      <Tooltip title={config.label} enterDelay={300}>
        <Box
          sx={{
            width: s.dot,
            height: s.dot,
            borderRadius: '50%',
            backgroundColor: state === 'vacant' ? 'transparent' : config.color,
            boxShadow: state === 'vacant' ? 'none' : (shouldPulse ? `0 0 0 0 ${config.color}, 0 0 8px ${config.color}` : `0 0 4px ${config.color}`),
            animation: shouldPulse ? 'pulse-ring 1.5s ease-out infinite' : 'none',
            flexShrink: 0,
            border: state === 'vacant' ? '2px solid rgba(255,255,255,0.3)' : 'none',
            backgroundImage: state === 'vacant'
              ? 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.1) 4px, rgba(255,255,255,0.1) 8px)'
              : 'none',
            '--pulse-color': config.color,
          }}
        />
      </Tooltip>
    );
  }

  return (
    <Tooltip title={config.label} enterDelay={300}>
      <Chip
        label={config.label}
        size="small"
        variant="outlined"
        sx={{
          height: s.chipHeight,
          fontSize: s.fontSize,
          borderColor: config.color,
          color: config.color,
          '& .MuiChip-label': { fontWeight: 600 },
          '& .MuiChip-icon': { color: config.color },
        }}
        icon={
          <Box
            sx={{
              width: s.dot,
              height: s.dot,
              borderRadius: '50%',
              backgroundColor: config.color,
              animation: shouldPulse ? 'pulse-ring 1.5s ease-out infinite' : 'none',
              '--pulse-color': config.color,
            }}
          />
        }
      />
    </Tooltip>
  );
};

export default CouncilPresenceIndicator;