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
} from '@mui/material';
import {
  SendOutlined,
  RefreshOutlined,
  ChatOutlined,
} from '@mui/icons-material';
import { apiClient, getErrorMessage } from '@shared/api/client';
import type { Message as ApiMessage, CouncilSeat } from '@shared/types/api';
import { transformMessage } from '@features/chat/types';
import { CouncilMessageBubble } from './CouncilMessageBubble';

interface CouncilChatPanelProps {
  seats: CouncilSeat[];
}

// Conversation ID for Founder-to-council messaging
const COUNCIL_CONVERSATION_ID = 'council-room';

interface Message {
  message_id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed' | 'replied';
  created_at: string;
  read_at: string | null;
  reply_to?: string | null;
}

export const CouncilChatPanel: React.FC<CouncilChatPanelProps> = ({ seats }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Transform API message for display
  const formatMessage = useCallback((apiMsg: ApiMessage): Message => {
    return transformMessage(apiMsg, 'founder');
  }, []);

  const fetchMessages = useCallback(async (showLoading = true) => {
    try {
      setFetchError(null);
      if (showLoading) setLoading(true);

      const response = await apiClient.get<{ messages: ApiMessage[] }>(`/api/messages/${COUNCIL_CONVERSATION_ID}?limit=50&offset=0`);
      const apiMessages = Array.isArray(response?.messages) ? response.messages : [];

      const transformed = apiMessages.map(formatMessage);
      setMessages(transformed);

      // Auto-scroll to bottom
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err: any) {
      const msg = getErrorMessage(err, 'Failed to load council messages');
      setFetchError(msg);
      console.error('Failed to fetch council messages:', err);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [formatMessage]);

  const sendMessage = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const content = newMessage.trim();
    if (!content || sending) return;

    const tempId = `temp-${crypto.randomUUID()}`;
    const tempMessage: Message = {
      message_id: tempId,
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
      const response = await apiClient.post<ApiMessage>('/api/messages', {
        recipient_id: COUNCIL_CONVERSATION_ID,
        content,
      });
      const realMessage = formatMessage(response);
      setMessages(prev => [...prev.filter(m => m.message_id !== tempId), realMessage]);
    } catch (err: any) {
      setMessages(prev => prev.filter(m => m.message_id !== tempId));
      const msg = getErrorMessage(err, 'Failed to send message');
      setSendError(msg);
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  }, [newMessage, sending, formatMessage]);

  // Polling for new messages
  useEffect(() => {
    if (pollRef.current) {
      clearTimeout(pollRef.current);
    }

    const poll = () => {
      fetchMessages(false);
      // Poll every 5 seconds (shorter interval for live meeting feel)
      pollRef.current = setTimeout(poll, 5000);
    };

    poll();

    return () => {
      if (pollRef.current) {
        clearTimeout(pollRef.current);
      }
    };
  }, [fetchMessages]);

  // Initial fetch
  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleRetry = () => {
    fetchMessages();
  };

  // Calculate active council member count (replaceable seats)
  const activeMemberCount = seats.filter(s => s.status === 'replaceable').length;

  return (
    <Paper
      sx={{
        width: 400,
        minWidth: 320,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderLeft: 1,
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
          <ChatOutlined color="primary" />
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
                rows={1}
                maxRows={4}
                size="small"
                variant="outlined"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Message to council..."
                disabled={sending}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(new Event('submit') as unknown as React.FormEvent<HTMLFormElement>);
                  }
                }}
                sx={{ flex: 1 }}
                slotProps={{
                  input: {
                    'aria-label': 'Message input',
                  },
                }}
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
    </Paper>
  );
};

export default CouncilChatPanel;