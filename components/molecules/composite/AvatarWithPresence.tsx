'use client';

import { Box, Tooltip } from '@mui/material';
import React from 'react';

interface CouncilMemberAvatarProps {
  persona?: { name: string };
  seatName: string;
  isFounder: boolean;
  size?: number;
  showName?: boolean;
}

interface CouncilPresenceIndicatorProps {
  state: string;
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
  pulse?: boolean;
}

const CouncilMemberAvatar: React.FC<CouncilMemberAvatarProps> = ({
  persona,
  seatName,
  isFounder,
  size = 48,
  showName = true,
}) => {
  const initials = persona?.name
    ? persona.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : seatName.charAt(0).toUpperCase();

  const avatarBg = isFounder
    ? 'linear-gradient(135deg, #9c27b0 0%, #7b1fa2 100%)'
    : 'linear-gradient(135deg, #0288d1 0%, #0062cc 100%)';

  return (
    <Tooltip title={persona?.name || seatName}>
      <Box sx={{ textAlign: 'center' }}>
        <Box
          sx={{
            width: size,
            height: size,
            borderRadius: '50%',
            bgcolor: avatarBg,
            fontSize: size * 0.35,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            boxShadow: isFounder
              ? '0 4px 16px rgba(156, 39, 173, 0.5)'
              : '0 4px 16px rgba(2, 136, 209, 0.4)',
            border: isFounder ? '2px solid #e1bee7' : '2px solid #81d4fa',
          }}
        >
          {initials}
        </Box>
        {showName && (
          <Box
            sx={{
              mt: 0.5,
              fontWeight: 600,
              fontSize: '0.7rem',
              lineHeight: 1.2,
              px: 0.5,
              wordBreak: 'break-word',
              maxWidth: size * 2.5,
            }}
          >
            {persona?.name || seatName}
          </Box>
        )}
      </Box>
    </Tooltip>
  );
};

const PRESENCE_CONFIG: Record<string, { label: string; color: string; pulse: boolean }> = {
  idle: { label: 'Idle', color: '#9e9e9e', pulse: false },
  active: { label: 'Active', color: '#4caf50', pulse: true },
  speaking: { label: 'Speaking', color: '#0288d1', pulse: true },
  away: { label: 'Away', color: '#ff9800', pulse: false },
  vacant: { label: 'Vacant', color: '#757575', pulse: false },
  disconnected: { label: 'Disconnected', color: '#f44336', pulse: false },
  connecting: { label: 'Connecting', color: '#ff9800', pulse: true },
};

const CouncilPresenceIndicator: React.FC<CouncilPresenceIndicatorProps> = ({
  state,
  size = 'medium',
  showLabel = false,
  pulse = true,
}) => {
  const config = PRESENCE_CONFIG[state] || PRESENCE_CONFIG.idle;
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
            boxShadow: state === 'vacant'
              ? 'none'
              : shouldPulse
              ? `0 0 0 0 ${config.color}, 0 0 8px ${config.color}`
              : `0 0 4px ${config.color}`,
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
      <Box
        sx={{
          height: s.chipHeight,
          fontSize: s.fontSize,
          border: `1px solid ${config.color}`,
          color: config.color,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
          px: 1,
          borderRadius: 1,
          fontWeight: 600,
        }}
      >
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
        {config.label}
      </Box>
    </Tooltip>
  );
};

export interface AvatarWithPresenceProps {
  persona?: { name: string };
  seatName: string;
  isFounder: boolean;
  presenceState?: string;
  size?: number;
  showName?: boolean;
  presenceSize?: 'small' | 'medium' | 'large';
}

export function AvatarWithPresence({
  persona,
  seatName,
  isFounder,
  presenceState = 'idle',
  size = 48,
  showName = true,
  presenceSize = 'small',
}: AvatarWithPresenceProps) {
  return (
    <Box sx={{ position: 'relative', display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
      <CouncilMemberAvatar
        persona={persona}
        seatName={seatName}
        isFounder={isFounder}
        size={size}
        showName={showName}
      />
      <Box sx={{ position: 'absolute', bottom: 0, right: 0, transform: 'translate(25%, 25%)' }}>
        <CouncilPresenceIndicator state={presenceState} size={presenceSize} showLabel={false} />
      </Box>
    </Box>
  );
}

export default AvatarWithPresence;