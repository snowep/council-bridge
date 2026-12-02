'use client';

import { Box, Tooltip, Chip, Typography } from '@mui/material';
import React from 'react';
import { AvatarWithPresence } from '@/components/molecules/composite';
import { StatusChip } from '@/components/molecules/status';

interface Persona {
  name: string;
  role?: string;
  description?: string; // API returns description, use as role fallback
}

interface CouncilSeat {
  seat_id: string;
  name: string;
  is_founder: boolean;
  status: 'permanent' | 'replaceable' | 'vacant' | 'candidate' | 'approved';
}

interface RuntimePersonaAssignment {
  runtime?: string;
}

export interface CouncilSeatProps {
  seat: CouncilSeat;
  persona?: Persona;
  runtimeAssignment?: RuntimePersonaAssignment | null;
  presence?: string;
  activeSeatId?: string | null;
  onClick?: () => void;
  onFocus?: () => void;
}

const getSeatGradient = (seat: CouncilSeat, isActiveSpeaker: boolean) => {
  if (seat.is_founder) {
    return isActiveSpeaker
      ? 'linear-gradient(135deg, #ce93d8 0%, #ab47bc 50%, #9c27b0 100%)'
      : 'linear-gradient(135deg, #9c27b0 0%, #7b1fa2 100%)';
  }
  if (seat.status === 'vacant') {
    return 'linear-gradient(135deg, #757575 0%, #616161 100%)';
  }
  if (seat.status === 'replaceable') {
    return isActiveSpeaker
      ? 'linear-gradient(135deg, #81d4fa 0%, #29b6f6 50%, #0288d1 100%)'
      : 'linear-gradient(135deg, #0288d1 0%, #0062cc 100%)';
  }
  return isActiveSpeaker
    ? 'linear-gradient(135deg, #a5d6a7 0%, #66bb6a 50%, #4caf50 100%)'
    : 'linear-gradient(135deg, #4caf50 0%, #388e3c 100%)';
};

const getSeatShadow = (seat: CouncilSeat, isActiveSpeaker: boolean) => {
  if (isActiveSpeaker) {
    return seat.is_founder
      ? '0 0 30px rgba(156, 39, 173, 0.8), 0 8px 32px rgba(156, 39, 173, 0.5)'
      : '0 0 30px rgba(2, 136, 209, 0.8), 0 8px 32px rgba(2, 136, 209, 0.5)';
  }
  return seat.is_founder
    ? '0 8px 32px rgba(156, 39, 173, 0.4)'
    : seat.status === 'vacant'
    ? '0 4px 16px rgba(96, 96, 96, 0.3)'
    : '0 4px 16px rgba(2, 136, 209, 0.3)';
};

const getSeatBorder = (seat: CouncilSeat, isActiveSpeaker: boolean) => {
  if (isActiveSpeaker) {
    return `3px solid ${seat.is_founder ? '#ce93d8' : '#81d4fa'}`;
  }
  return seat.is_founder ? '2px solid #e1bee7' : seat.status === 'vacant' ? '2px solid #757575' : '2px solid #81d4fa';
};

export function CouncilSeat({
  seat,
  persona,
  runtimeAssignment,
  presence,
  activeSeatId,
  onClick,
  onFocus,
}: CouncilSeatProps) {
  const isActiveSpeaker = activeSeatId === seat.seat_id;
  const isVacant = seat.status === 'vacant' || !persona;

  const effectivePresence: string = isVacant
    ? 'vacant'
    : presence ?? (isActiveSpeaker ? 'speaking' : 'idle');

  const runtimeIcon = runtimeAssignment?.runtime === 'claude' ? '🤖' : runtimeAssignment?.runtime === 'hermes' ? '⚙️' : '';

  const seatGradient = getSeatGradient(seat, isActiveSpeaker);
  const seatShadow = getSeatShadow(seat, isActiveSpeaker);
  const seatBorder = getSeatBorder(seat, isActiveSpeaker);

  const seatAriaLabel = `${seat.name}${persona ? `, ${persona.name}` : ''}${isVacant ? ', vacant' : ''}, seat ${seat.seat_id}${isActiveSpeaker ? ', active speaker' : ''}`;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <Tooltip title={seatAriaLabel}>
      <Box
        onClick={onClick}
        onKeyDown={handleKeyDown}
        onFocus={onFocus}
        tabIndex={onClick ? 0 : -1}
        role={onClick ? 'button' : undefined}
        aria-label={seatAriaLabel}
        sx={{
          position: 'absolute',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          cursor: onClick ? 'pointer' : 'default',
          transition: isActiveSpeaker ? 'all 0.3s ease' : 'all 0.2s ease',
          '&:hover': {
            transform: 'translate(-50%, -50%) scale(1.05)',
            zIndex: 10,
          },
          outline: 'none',
          '&:focus-visible': {
            outline: `2px solid ${seat.is_founder ? '#ce93d8' : '#81d4fa'}`,
            outlineOffset: '2px',
          },
        }}
      >
        <Box
          sx={{
            width: 100,
            height: 100,
            borderRadius: '50%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: seatGradient,
            color: 'white',
            border: seatBorder,
            boxShadow: seatShadow,
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'visible',
          }}
        >
          {/* Presence indicator ring */}
          <Box
            sx={{
              position: 'absolute',
              top: -4,
              right: -4,
              zIndex: 5,
            }}
          >
            <StatusChip
              label=""
              status={effectivePresence}
              size="small"
              variant="outlined"
              showIcon={true}
              sx={{ height: 'auto', minWidth: 'auto', padding: 0 }}
            />
          </Box>

          {/* Active speaker pulse ring */}
          {isActiveSpeaker && (
            <Box
              sx={{
                position: 'absolute',
                top: -8,
                left: -8,
                right: -8,
                bottom: -8,
                borderRadius: '50%',
                border: `2px solid ${seat.is_founder ? '#ce93d8' : '#81d4fa'}`,
                animation: 'speaker-pulse 2s ease-out infinite',
                pointerEvents: 'none',
                zIndex: -1,
              }}
            />
          )}

          {/* Vacant seat pattern */}
          {isVacant && (
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                background: 'repeating-linear-gradient(45deg, transparent, transparent 6px, rgba(255,255,255,0.08) 6px, rgba(255,255,255,0.08) 12px)',
                pointerEvents: 'none',
              }}
            />
          )}

          <AvatarWithPresence
            persona={persona}
            seatName={seat.name}
            isFounder={seat.is_founder}
            presenceState={effectivePresence}
            size={44}
            showName={false}
            presenceSize="small"
          />

          <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
            {runtimeIcon && <span style={{ fontSize: '0.85rem' }}>{runtimeIcon}</span>}
            {isActiveSpeaker && (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.25,
                  color: '#fff',
                  fontSize: '0.6rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  animation: 'speaker-blink 1s ease-in-out infinite',
                }}
              >
                🎙️ LIVE
              </Box>
            )}
          </Box>

          {/* Founder badge */}
          {seat.is_founder && (
            <Chip
              label="FOUNDER"
              size="small"
              variant="outlined"
              sx={{
                position: 'absolute',
                bottom: -10,
                left: '50%',
                transform: 'translateX(-50%)',
                whiteSpace: 'nowrap',
                fontSize: '0.55rem',
                fontWeight: 700,
                height: 18,
                borderColor: '#ce93d8',
                color: '#ce93d8',
                '& .MuiChip-label': { padding: '0 6px' },
              }}
            />
          )}

          {/* Vacant badge */}
          {isVacant && !seat.is_founder && (
            <Chip
              label="VACANT"
              size="small"
              variant="outlined"
              sx={{
                position: 'absolute',
                bottom: -10,
                left: '50%',
                transform: 'translateX(-50%)',
                whiteSpace: 'nowrap',
                fontSize: '0.55rem',
                fontWeight: 700,
                height: 18,
                borderColor: '#9e9e9e',
                color: '#9e9e9e',
                '& .MuiChip-label': { padding: '0 6px' },
              }}
            />
          )}
        </Box>

        {/* Seat label */}
        <Typography
          variant="caption"
          sx={{
            mt: 0.5,
            fontWeight: 600,
            fontSize: '0.65rem',
            lineHeight: 1.1,
            px: 0.5,
            wordBreak: 'break-word',
            maxWidth: 110,
            color: isActiveSpeaker ? (seat.is_founder ? '#ce93d8' : '#81d4fa') : 'inherit',
            textShadow: isActiveSpeaker ? `0 0 8px ${seat.is_founder ? '#ce93d8' : '#81d4fa'}` : 'none',
          }}
        >
          {seat.name.length > 8 ? seat.name.slice(0, 8) + '…' : seat.name}
        </Typography>

        {/* Persona name if different */}
        {persona && persona.name !== seat.name && (
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.55rem',
              color: 'text.secondary',
              lineHeight: 1,
              maxWidth: 110,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {persona.name}
            {(() => {
              const roleText = persona.role || persona.description || '';
              return roleText ? ` • ${roleText.slice(0, 30)}${roleText.length > 30 ? '…' : ''}` : '';
            })()}
          </Typography>
        )}
        {/* Replaceable status indicator */}
        {seat.status === 'replaceable' && !seat.is_founder && !isVacant && (
          <Chip
            label="REPLACEABLE"
            size="small"
            variant="outlined"
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              whiteSpace: 'nowrap',
              fontSize: '0.4rem',
              fontWeight: 600,
              height: 16,
              borderColor: '#81d4fa',
              color: '#81d4fa',
              backgroundColor: 'rgba(0, 0, 0, 0.3)',
              '& .MuiChip-label': { padding: '0 4px' },
            }}
          />
        )}
      </Box>
    </Tooltip>
  );
}

export default CouncilSeat;