'use client';

import React from 'react';
import { Box, List, ListItem, ListItemButton, Avatar, Chip, Typography, IconButton, Button } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import AddIcon from '@mui/icons-material/Add';
import { SearchField } from '@/components/molecules/form-fields';
import { EmptyStateWithAction } from '@/components/molecules/feedback';
import { ErrorStateWithRetry } from '@/components/molecules/feedback';
import { LoadingSkeleton } from '@/components/molecules/feedback';

interface Conversation {
  participant_id: string;
  participant_name: string;
  last_message?: { content: string; created_at: string };
  unread_count: number;
}

const PARTICIPANT_COLORS: Record<string, string> = {
  founder: '#9c27b0',
  staff: '#0288d1',
  division: '#4caf50',
};

const getParticipantType = (id: string): 'founder' | 'staff' | 'division' => {
  if (id === 'founder') return 'founder';
  if (id.startsWith('staff-')) return 'staff';
  if (id.startsWith('div-')) return 'division';
  return 'staff';
};

const ParticipantIcon = ({ type, size }: { type: string; size: string }) => (
  <Box sx={{ fontSize: size === 'medium' ? 18 : 14 }}>
    {type === 'founder' ? '👑' : type === 'staff' ? '🤖' : '🏢'}
  </Box>
);

const formatTime = (iso: string) => {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export interface ConversationListProps {
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  onSelect: (conv: Conversation) => void;
  fetchError: string | null;
  onRetry: () => void;
  onNewConversation: () => void;
  searchValue: string;
  onSearchChange: (value: string) => void;
  loading?: boolean;
  showHeader?: boolean;
  showSearch?: boolean;
  variant?: 'sidebar' | 'drawer';
}

export function ConversationList({
  conversations,
  selectedConversation,
  onSelect,
  fetchError,
  onRetry,
  onNewConversation,
  searchValue,
  onSearchChange,
  loading = false,
  showHeader = true,
  showSearch = true,
  variant = 'sidebar',
}: ConversationListProps) {
  if (conversations.length === 0 && !loading) {
    return (
      <Box sx={{ p: 3, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
        <EmptyStateWithAction
          title={fetchError ? 'Unable to load conversations' : 'No conversations yet'}
          description={fetchError ? undefined : 'Start a new conversation to begin'}
          actionLabel={fetchError ? 'Retry' : 'Start Conversation'}
          actionIcon={fetchError ? <RefreshIcon /> : <AddIcon />}
          onAction={fetchError ? onRetry : onNewConversation}
        />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      {showHeader && (
        <Box
          sx={{
            p: 2,
            borderBottom: 1,
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>Conversations</Typography>
            {variant === 'drawer' && (
              <IconButton onClick={onNewConversation} aria-label="Start new conversation">
                <AddIcon />
              </IconButton>
            )}
          </Box>
          {showSearch && (
            <SearchField
              value={searchValue}
              onChange={onSearchChange}
              placeholder="Search conversations..."
              size="small"
              fullWidth
              aria-label="Search conversations"
            />
          )}
          {!showSearch && variant === 'sidebar' && (
            <Button variant="outlined" fullWidth startIcon={<AddIcon />} onClick={onNewConversation}>
              New Conversation
            </Button>
          )}
        </Box>
      )}

      {loading ? (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
          <LoadingSkeleton variant="rectangular" rows={3} height={56} />
        </Box>
      ) : fetchError ? (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
          <ErrorStateWithRetry
            title="Unable to load conversations"
            message={fetchError}
            onRetry={onRetry}
            retryLabel="Retry"
          />
        </Box>
      ) : (
        <List sx={{ flex: 1, overflow: 'auto', px: 1 }}>
          {conversations.map((conv) => {
            const type = getParticipantType(conv.participant_id);
            const isSelected = selectedConversation?.participant_id === conv.participant_id;
            const lastMessageTime = conv.last_message?.created_at ? formatTime(conv.last_message.created_at) : '';

            return (
              <ListItem key={conv.participant_id} sx={{ borderBottom: 1, borderColor: 'divider', borderRadius: 1, mx: 0.5, my: 0.25 }}>
                <ListItemButton
                  selected={isSelected}
                  onClick={() => onSelect(conv)}
                  sx={{
                    borderRadius: 1,
                    px: 1.5,
                    py: 1,
                    '&.Mui-selected': {
                      bgcolor: 'action.selected',
                      '&:hover': { bgcolor: 'action.hover' },
                    },
                  }}
                >
                  <Avatar sx={{ bgcolor: PARTICIPANT_COLORS[type] + '.main', width: 40, height: 40 }}>
                    <ParticipantIcon type={type} size="medium" />
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 0.25 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {conv.participant_name}
                      </Typography>
                      {lastMessageTime && (
                        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {lastMessageTime}
                        </Typography>
                      )}
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: '100%',
                        }}
                      >
                        {conv.last_message?.content || 'No messages yet'}
                      </Typography>
                      {conv.unread_count > 0 && (
                        <Chip
                          label={conv.unread_count > 999 ? '999+' : conv.unread_count > 99 ? '99+' : conv.unread_count}
                          size="small"
                          color="primary"
                          variant="filled"
                          sx={{ height: 20, fontSize: '0.65rem', minWidth: 22, borderRadius: 10 }}
                        />
                      )}
                    </Box>
                  </Box>
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      )}
      {variant === 'sidebar' && showSearch && (
        <Box sx={{ p: 1.5, borderTop: 1, borderColor: 'divider' }}>
          <Button variant="outlined" fullWidth startIcon={<AddIcon />} onClick={onNewConversation}>
            New Conversation
          </Button>
        </Box>
      )}
    </Box>
  );
}

export default ConversationList;