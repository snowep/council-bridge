'use client';

import React from 'react';
import { Paper, Typography, Box } from '@mui/material';
import type { Message } from '@/types/api';
import { formatTime, getParticipantType, PARTICIPANT_COLORS, ParticipantIcon } from '@/components/features/chat/constants';

interface CouncilMessageBubbleProps {
  message: Message;
}

export const CouncilMessageBubble: React.FC<CouncilMessageBubbleProps> = ({ message }) => {
  const isFounderMessage = message.sender_id === 'founder' || message.sender_id.startsWith('seat-01');
  const participantType = getParticipantType(message.sender_id);

  const bubbleStyle = {
    maxWidth: '70%',
    padding: '10px 14px',
    borderRadius: 2,
    boxShadow: 1,
    position: 'relative' as const,
    bgcolor: isFounderMessage ? 'secondary.main' : 'background.paper',
    color: isFounderMessage ? 'secondary.contrastText' : 'text.primary',
    alignSelf: 'flex-start' as const,
    minWidth: 60,
  };

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: isFounderMessage ? 'flex-end' : 'flex-start',
        width: '100%',
        mr: isFounderMessage ? 0 : 2,
        ml: isFounderMessage ? 2 : 0,
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: isFounderMessage ? 'flex-end' : 'flex-start' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.25, opacity: 0.85 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Paper
              elevation={2}
              sx={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                bgcolor: `${PARTICIPANT_COLORS[participantType]}.main`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ParticipantIcon type={participantType} size="small" />
            </Paper>
            {isFounderMessage ? (
              <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.65rem', color: 'secondary.main' }}>
                Founder
              </Typography>
            ) : (
              <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>
                Council Member
              </Typography>
            )}
          </Box>
        </Box>
        <Paper
          elevation={isFounderMessage ? 4 : 1}
          sx={bubbleStyle}
        >
          <Typography
            variant="body2"
            sx={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {message.content}
          </Typography>
        </Paper>
        <Typography
          variant="caption"
          sx={{
            mt: 0.25,
            opacity: 0.6,
            fontSize: '0.6rem',
          }}
        >
          {formatTime(message.created_at)}
        </Typography>
      </Box>
    </Box>
  );
};

export default CouncilMessageBubble;