import React from 'react';
import { Avatar, Tooltip, Box, Typography } from '@mui/material';
import type { Persona } from '@shared/types/api';

interface CouncilMemberAvatarProps {
  persona?: Persona;
  seatName: string;
  isFounder: boolean;
  size?: number;
  showName?: boolean;
}

export const CouncilMemberAvatar: React.FC<CouncilMemberAvatarProps> = ({
  persona,
  seatName,
  isFounder,
  size = 48,
  showName = true,
}) => {
  const initials = persona?.name
    ? persona.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : seatName.charAt(0).toUpperCase();

  const avatarBg = isFounder
    ? 'linear-gradient(135deg, #9c27b0 0%, #7b1fa2 100%)'
    : 'linear-gradient(135deg, #0288d1 0%, #0062cc 100%)';

  return (
    <Tooltip title={persona?.name || seatName}>
      <Box sx={{ textAlign: 'center' }}>
        <Avatar
          sx={{
            width: size,
            height: size,
            bgcolor: avatarBg,
            fontSize: size * 0.35,
            fontWeight: 700,
            boxShadow: isFounder
              ? '0 4px 16px rgba(156, 39, 173, 0.5)'
              : '0 4px 16px rgba(2, 136, 209, 0.4)',
            border: isFounder ? '2px solid #e1bee7' : '2px solid #81d4fa',
          }}
        >
          {initials}
        </Avatar>
        {showName && (
          <Typography
            variant="caption"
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
          </Typography>
        )}
      </Box>
    </Tooltip>
  );
};

export default CouncilMemberAvatar;