'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Paper,
  Tooltip,
  Chip,
  LinearProgress,
  Avatar,
  Snackbar,
} from '@mui/material';
import {
  SendOutlined,
  RefreshOutlined,
  ChatOutlined,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useAuth } from '@/components/providers/auth-context';
import type { Message as ApiMessage, CouncilSeat, Persona, DiscussionState } from '@/types/api';
import { transformMessage } from '@/components/features/chat/types';
import { CouncilMessageBubble } from '@/components/organisms/council/CouncilMessageBubble';

// Conversation ID for Founder-to-council messaging
const COUNCIL_CONVERSATION_ID = 'council-room';

import type { Message as FrontendMessage } from '@/components/features/chat/types';

interface Message extends FrontendMessage {
  // Add id as alias for message_id for API compatibility
  id: string;
}

interface CouncilChatPanelProps {
  seats: CouncilSeat[];
  personas: Persona[];
  onDiscussionStateChange?: (state: DiscussionState | null) => void;
}

export function CouncilChatPanel({ seats, personas, onDiscussionStateChange }: CouncilChatPanelProps) {
  const { authContext } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [discussionState, setDiscussionState] = useState<DiscussionState | null>(null);
  const [discussionError, setDiscussionError] = useState<string | null>(null);
  const [messageSent, setMessageSent] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const discussionPollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Transform API message for display
  const formatMessage = useCallback((apiMsg: ApiMessage): Message => {
    return transformMessage(apiMsg, 'founder');
  }, []);

  const fetchMessages = useCallback(async (showLoading = true) => {
    try {
      setFetchError(null);
      if (showLoading) setLoading(true);

      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const response = await fetch(`/api/messages/${COUNCIL_CONVERSATION_ID}?limit=50&offset=0`, { headers }).then(r => r.json());
      const apiMessages = Array.isArray(response?.messages) ? response.messages : [];

      const transformed = apiMessages.map(formatMessage);
      setMessages(transformed);

      // Auto-scroll to bottom
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err: any) {
      const msg = err?.message || 'Failed to load council messages';
      setFetchError(msg);
      console.error('Failed to fetch council messages:', err);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [formatMessage]);

  // Fetch discussion state
  const fetchDiscussionState = useCallback(async () => {
    try {
      setDiscussionError(null);

      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const response = await fetch(`/api/discussions/active`, { headers }).then(r => r.json());
      const state = response?.data;

      if (state) {
        const newState: DiscussionState = {
          discussion_id: state.discussion_id,
          status: state.status,
          current_speaker_id: state.current_speaker_id,
          participant_order: state.participant_order || [],
          completed_turns: state.completed_turns || [],
          current_turn_index: state.current_turn_index ?? -1,
        };
        setDiscussionState(newState);
        onDiscussionStateChange?.(newState);
      } else {
        setDiscussionState(null);
        onDiscussionStateChange?.(null);
      }
    } catch (err: any) {
      console.error('Failed to fetch discussion state:', err);
      setDiscussionState(null);
      onDiscussionStateChange?.(null);
    }
  }, [onDiscussionStateChange]);

  const sendMessage = useCallback(async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const content = newMessage.trim();
    if (!content || sending) return;

    const tempId = `temp-${crypto.randomUUID()}`;
    const tempMessage: Message = {
      message_id: tempId,
      id: tempId,
      sender_id: 'founder',
      recipient_id: COUNCIL_CONVERSATION_ID,
      content,
      status: 'pending',
      created_at: new Date().toISOString(),
      read_at: null,
      reply_to: null,
    };

    setMessages(prev => [...prev, tempMessage]);
    setNewMessage('');
    setSending(true);
    setSendError(null);

    try {
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers,
        body: JSON.stringify({ recipient_id: COUNCIL_CONVERSATION_ID, content }),
      }).then(r => r.json());

      const realMessage = formatMessage(response);
      setMessages(prev => [...prev.filter(m => m.message_id !== tempId), realMessage]);

      // Create discussion from this founder message
      await createDiscussion(tempId, content);
      setMessageSent(true);
    } catch (err: any) {
      setMessages(prev => prev.filter(m => m.message_id !== tempId));
      const msg = err?.message || 'Failed to send message';
      setSendError(msg);
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  }, [newMessage, sending, formatMessage]);

  const createDiscussion = useCallback(async (messageId: string, content: string) => {
    try {
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
      const response = await fetch(`/api/discussions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ founder_message_id: messageId, founder_message_content: content }),
      }).then(r => r.json());

      if (response?.data?.discussion_id) {
        // Fetch updated discussion state
        await fetchDiscussionState();
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to create discussion';
      console.error('Failed to create discussion:', err);
      setDiscussionError(msg);
    }
  }, [fetchDiscussionState]);

  // Start discussion round when founder sends first message and discussion is pending
  const startDiscussion = useCallback(async (discussionId: string) => {
    try {
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      await fetch(`/api/discussions/${discussionId}/start`, { method: 'POST', headers });
      await fetchDiscussionState();
    } catch (err: any) {
      console.error('Failed to start discussion:', err);
    }
  }, [fetchDiscussionState]);

  // Polling for new messages - runs continuously until component unmounts
  useEffect(() => {
    let isCancelled = false;

    const poll = () => {
      if (isCancelled) return;
      fetchMessages(false);
      if (!isCancelled) {
        pollRef.current = setTimeout(poll, 5000);
      }
    };

    poll();

    return () => {
      isCancelled = true;
      if (pollRef.current) {
        clearTimeout(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [fetchMessages]);

  // Polling for discussion state updates
  useEffect(() => {
    let isCancelled = false;

    const pollDiscussion = () => {
      if (isCancelled) return;
      fetchDiscussionState();
      if (!isCancelled) {
        discussionPollRef.current = setTimeout(pollDiscussion, 3000);
      }
    };

    pollDiscussion();

    return () => {
      isCancelled = true;
      if (discussionPollRef.current) {
        clearTimeout(discussionPollRef.current);
        discussionPollRef.current = null;
      }
    };
  }, [fetchDiscussionState]);

  // Initial fetch
  useEffect(() => {
    if (authContext) {
      fetchMessages();
      fetchDiscussionState();
    }
  }, [authContext, fetchMessages, fetchDiscussionState]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleRetry = () => {
    fetchMessages();
    fetchDiscussionState();
  };

  // Handle starting discussion when founder sends first message
  useEffect(() => {
    if (discussionState?.status === 'pending' && discussionState.current_turn_index === -1 && discussionState.participant_order.length > 0) {
      startDiscussion(discussionState.discussion_id);
    }
  }, [discussionState, startDiscussion]);

  // Notify parent of discussion state changes
  useEffect(() => {
    onDiscussionStateChange?.(discussionState);
  }, [discussionState, onDiscussionStateChange]);

  // Calculate active council member count (replaceable seats)
  const activeMemberCount = seats.filter(s => s.status === 'replaceable').length;

  // Get current speaker persona
  const currentSpeakerPersona = discussionState?.current_speaker_id
    ? personas.find(p => p.persona_id === discussionState.current_speaker_id)
    : null;

  // Calculate progress through turns
  const totalTurns = discussionState?.participant_order.length || 0;
  const completedCount = discussionState?.completed_turns.length || 0;
  const isInProgress = discussionState?.status === 'in_turn' || discussionState?.status === 'active';

  return (
    <Paper
      sx={{
        width: { xs: '100%', md: 400 },
        minWidth: 0,
        height: { xs: 'auto', md: '100%' },
        display: 'flex',
        flexDirection: 'column',
        borderLeft: { xs: 0, md: 1 },
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
      elevation={0}
    >
      {/* Header */}
      <Box
        sx={{
          px: 2,
          py: 1.5,
          borderBottom: 1,
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SendOutlined color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Council Chat
          </Typography>
          <Chip
            label={`${activeMemberCount} members`}
            size="small"
            variant="outlined"
            color="success"
            sx={{ fontWeight: 600 }}
          />
        </Box>
      </Box>

      {/* Discussion Progress Bar */}
      {isInProgress && totalTurns > 0 && (
        <Box sx={{ px: 2, py: 1, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: 'primary.main',
              }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
              {isInProgress && discussionState?.status === 'in_turn'
                ? `Turn ${completedCount + 1} of ${totalTurns}`
                : 'Starting discussion...'}
            </Typography>
          </Box>
          <LinearProgress
            variant={isInProgress ? 'determinate' : 'indeterminate'}
            value={(completedCount / totalTurns) * 100}
            sx={{
              height: 4,
              borderRadius: 2,
              '& .MuiLinearProgress-bar': {
                borderRadius: 2,
              },
            }}
          />
        </Box>
      )}

      {/* Active Speaker Indicator */}
      {isInProgress && currentSpeakerPersona && (
        <Box
          sx={{
            px: 2,
            py: 1,
            bgcolor: 'primary.light',
            borderBottom: 1,
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Avatar
            sx={{
              width: 24,
              height: 24,
              bgcolor: 'primary.main',
              fontWeight: 'bold',
              fontSize: '0.75rem',
            }}
          >
            {currentSpeakerPersona.name.charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.8rem' }}>
            Speaking: {currentSpeakerPersona.name}
          </Typography>
        </Box>
      )}

      {/* Messages */}
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          p: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          bgcolor: 'background.default',
        }}
      >
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : fetchError ? (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Alert severity="error" sx={{ mb: 2 }}>
              {fetchError}
            </Alert>
            <Button startIcon={<RefreshOutlined />} onClick={handleRetry}>
              Retry
            </Button>
          </Box>
        ) : messages.length === 0 ? (
          <Box sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            py: 4,
          }}>
            <ChatOutlined sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              No messages yet
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Send a message to start the council discussion
            </Typography>
          </Box>
        ) : (
          messages.map((msg) => (
            <CouncilMessageBubble key={msg.message_id} message={msg} />
          ))
        )}
        <div ref={messagesEndRef} />
      </Box>

      {/* Discussion Error */}
      {discussionError && (
        <Alert severity="warning" sx={{ mx: 2, mb: 1 }}>
          {discussionError}
        </Alert>
      )}

      {/* Error during send */}
      {sendError && (
        <Alert severity="error" sx={{ mx: 2, mb: 1 }} onClose={() => setSendError(null)}>
          Failed to send: {sendError}
        </Alert>
      )}

      {/* Composer */}
      <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <form onSubmit={sendMessage}>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Enter to send, Shift+Enter for new line">
              <TextField
                fullWidth
                multiline
                minRows={1}
                maxRows={4}
                size="small"
                variant="outlined"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Message to council..."
                disabled={sending}
                sx={{ flex: 1 }}
              />
            </Tooltip>
            <Button
              variant="contained"
              size="small"
              startIcon={sending ? <CircularProgress size={16} /> : <SendOutlined />}
              disabled={!newMessage.trim() || sending}
              type="submit"
              sx={{ minWidth: 'auto', px: 2 }}
            >
              {sending ? 'Sending...' : 'Send'}
            </Button>
          </Box>
        </form>
      </Box>

      {/* Discussion Started Notification */}
      <Snackbar
        open={messageSent}
        autoHideDuration={4000}
        onClose={() => setMessageSent(false)}
        message="Council discussion started!"
        action={
          <Button
            size="small"
            onClick={() => setMessageSent(false)}
            sx={{ color: 'white' }}
          >
            <CloseIcon />
          </Button>
        }
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Paper>
  );
}

export default CouncilChatPanel;