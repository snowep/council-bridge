// Messages/Chat Routes
// Implements: GET /api/messages/conversations, GET /api/messages/:conversationId, POST /api/messages

import { Router, Request, Response } from 'express';
import { createMessageService } from '../../communication/messages.js';
import { createAgentService } from '../../communication/agents.js';
import { authMiddleware, requireAuth } from '../middleware/authentication.js';
import { asyncHandler, ValidationError, NotFoundError } from '../middleware/error-handler.js';
import { SendMessageSchema, ListConversationsSchema, ListMessagesInConversationSchema } from '../schemas/index.js';

const router = Router();
import { databaseInstance as db } from '../../database.js';
import rateLimit from 'express-rate-limit';

// Rate limiting for message operations (prevents spam/flooding)
const messageRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 messages per minute max
  message: { error: 'Too many messages sent', code: 'MESSAGE_RATE_LIMITED' },
  standardHeaders: true,
  legacyHeaders: false
});

const agentService = createAgentService(db);
const messageService = createMessageService(db, agentService);

// Apply auth middleware to all routes
router.use(authMiddleware);

function getParamId(params: any, key: string): string {
  const val = params[key];
  return Array.isArray(val) ? val[0] : val;
}

// GET /api/messages/conversations - List conversations for authenticated user
router.get('/conversations', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);
  const { limit, offset, search } = ListConversationsSchema.parse(req.query);

  const conversations = messageService.listConversations({
    agent_id: ctx.owner_id,
    limit,
    offset,
    search,
  });

  // Set X-Total-Count header for pagination
  res.set('X-Total-Count', String(conversations.length));

  res.json({ conversations, total_count: conversations.length, limit, offset });
}));

// GET /api/messages/:conversationId - Get messages in a conversation with pagination
router.get('/:conversationId', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);
  const conversationId = getParamId(req.params, 'conversationId');
  const { limit, offset } = ListMessagesInConversationSchema.parse(req.query);

  if (!conversationId) {
    throw new ValidationError('Conversation ID required', { conversationId });
  }

  // Handle council-room as a special broadcast conversation
  // Messages in council-room are those where the user is a seat persona interacting
  let allMessages: any[];

  if (conversationId === 'council-room') {
    // For council-room, get messages involving the user as participant:
    // 1. Messages the user sent to council-room (as seat persona or founder)
    // 2. Messages from founder to council-room
    // 3. Messages between personas in the council (for discussion context)
    // For simplicity, treat council-room like a group conversation - show messages
    // where user is either sender or recipient, plus founder announcements
    allMessages = db.query(
      `SELECT * FROM messages
       WHERE (sender_id = ? AND recipient_id = 'council-room')
          OR (sender_id = 'council-room' AND recipient_id = ?)
          OR (sender_id = 'founder' AND recipient_id = ?)
          OR (sender_id = ? AND recipient_id = 'founder')
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [ctx.owner_id, ctx.owner_id, ctx.owner_id, ctx.owner_id, limit, offset]
    );
  } else {
    // Regular 1:1 conversation
    const rawMessages = messageService.checkInbox(ctx.owner_id, conversationId);

    // Check if user is part of this conversation
    const isParticipant = rawMessages.some(m =>
      m.sender_id === ctx.owner_id || m.recipient_id === ctx.owner_id
    );

    if (!isParticipant && ctx.owner_type !== 'founder') {
      throw new NotFoundError('Conversation not found');
    }

    allMessages = rawMessages;

    // Mark as read (only for first page)
    if (offset === 0) {
      messageService.markAsRead(ctx.owner_id, conversationId);
    }
  }

  // Set X-Total-Count header for pagination
  res.set('X-Total-Count', String(allMessages.length));

  res.json({
    messages: allMessages.map(normalizeMessage),
    total_count: allMessages.length,
    limit,
    offset
  });
}));

function normalizeMessage(row: any): any {
  return {
    id: row.id,
    sender_id: row.sender_id,
    recipient_id: row.recipient_id,
    content: row.content,
    reply_to: row.reply_to,
    created_at: row.created_at,
    read_at: row.read_at,
  };
}

// POST /api/messages - Send a message (rate limited)
router.post('/', messageRateLimit, asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);
  const input = SendMessageSchema.parse(req.body);

  // Handle council-room broadcasts specially
  // Allow sending to council-room if sender is founder or registered seat persona
  if (input.recipient_id === 'council-room') {
    if (!agentService.agentExists(ctx.owner_id)) {
      throw new Error(`Sender agent '${ctx.owner_id}' not found`);
    }
    if (input.reply_to) {
      throw new Error('Cannot reply to a council-room broadcast');
    }

    const id = db.generateId();
    db.stmt.insertMessage.run(id, ctx.owner_id, 'council-room', input.content, null);

    const msg = db.stmt.getMessageById.get(id) as any;
    return res.status(201).json(normalizeMessage(msg));
  }

  const message = messageService.sendMessage({
    sender_id: ctx.owner_id,
    recipient_id: input.recipient_id,
    content: input.content,
    reply_to: input.reply_to,
  });

  res.status(201).json(message);
}));

export default router;