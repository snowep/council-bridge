// Discussion API Routes
// Task 4: Council discussion management endpoints

import { Router, Request, Response } from 'express';
import { authMiddleware, requireAuth } from '../middleware/authentication.js';
import { asyncHandler } from '../middleware/error-handler.js';
import { databaseInstance as db } from '../../database.js';
import type { DatabaseInstance } from '../../database.js';
import {
  getDiscussion,
  getDiscussionTurns,
  startDiscussion,
  cancelDiscussion,
  getDiscussionByFounderMessage,
  listActiveDiscussions,
} from '../../council/discussion.js';
import {
  initiateDiscussion,
  getDiscussionForExecution,
  getDiscussionContextForActor,
  submitDiscussionResponse,
  createExecutionClaim,
} from '../../council/discussion-orchestrator.js';

const router = Router();

// Helper function to extract string param
function getParamId(params: { [key: string]: string | string[] | undefined }): string {
  const id = params.id;
  return typeof id === 'string' ? id : id?.[0] || '';
}

// Generate one-time execution token
function generateExecutionToken(): string {
  const { randomBytes } = require('crypto');
  return randomBytes(16).toString('hex');
}

// Get speaker's connected runtime session info
async function getSpeakerRuntimeInfo(db: DatabaseInstance, personaId: string): Promise<{ runtime: 'claude' | 'hermes'; sessionId: string } | null> {
  // Get runtime linked to this persona
  const runtimePersona = db.query(
    'SELECT runtime FROM runtime_personas WHERE persona_id = ?',
    [personaId]
  )[0] as { runtime: 'claude' | 'hermes' } | undefined;

  if (!runtimePersona) return null;

  // Get connected session for this runtime
  const session = db.query(
    'SELECT session_id FROM runtime_sessions WHERE runtime = ? AND connection_status = ?',
    [runtimePersona.runtime, 'connected']
  )[0] as { session_id: string } | undefined;

  if (!session) return null;

  return {
    runtime: runtimePersona.runtime,
    sessionId: session.session_id
  };
}

// Apply auth middleware
router.use(authMiddleware);

// GET /api/discussions/active - Get active discussion state
router.get('/active', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);

  // Only founder can see active discussions
  if (ctx.owner_type !== 'founder') {
    return res.status(403).json({ error: 'Founder access required' });
  }

  const discussions = listActiveDiscussions(db);

  if (discussions.length === 0) {
    return res.json({ data: null });
  }

  const row: any = discussions[0];
  const participation = db.query(
    'SELECT * FROM discussion_participants WHERE discussion_id = ?',
    [row.discussion_id]
  );

  const turns = getDiscussionTurns(db, row.discussion_id);

  res.json({
    data: {
      discussion_id: row.discussion_id,
      founder_message_id: row.founder_message_id,
      founder_message_content: row.founder_message_content,
      status: row.status,
      participant_order: row.participant_order,
      completed_turns: row.completed_turns,
      current_turn_index: row.current_turn_index,
      current_speaker_id: row.current_speaker_id,
      participants: participation.map((p: any) => ({
        persona_id: p.persona_id,
        seat_id: p.seat_id,
        status: p.status,
        turn_order: p.turn_order,
      })),
      turns: turns,
      created_at: row.created_at,
      started_at: row.started_at,
    }
  });
}));

// GET /api/discussions - Paginated discussion history
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);

  if (ctx.owner_type !== 'founder') {
    return res.status(403).json({ error: 'Founder access required' });
  }

  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
  const offset = Math.max(parseInt(req.query.offset as string) || 0, 0);

  const discussions = db.query(
    'SELECT * FROM discussions ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [limit, offset]
  );

  const results = discussions.map(row => ({
    discussion_id: row.discussion_id,
    founder_message_id: row.founder_message_id,
    founder_message_content: row.founder_message_content,
    status: row.status,
    participant_order: JSON.parse(row.participant_order || '[]'),
    completed_turns: JSON.parse(row.completed_turns || '[]'),
    current_turn_index: row.current_turn_index,
    current_speaker_id: row.current_speaker_id,
    created_at: row.created_at,
    started_at: row.started_at,
    completed_at: row.completed_at,
  }));

  const total = (db.query('SELECT COUNT(*) as count FROM discussions'))[0].count as number;

  res.json({
    data: {
      discussions: results,
      total_count: total,
      limit,
      offset,
    }
  });
}));

// GET /api/discussions/:id - Get full discussion and turn history
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);

  if (ctx.owner_type !== 'founder') {
    return res.status(403).json({ error: 'Founder access required' });
  }

  const discussionId = getParamId(req.params);
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) {
    return res.status(404).json({ error: 'Discussion not found' });
  }

  const turns = getDiscussionTurns(db, discussionId);
  const participation = db.query(
    'SELECT * FROM discussion_participants WHERE discussion_id = ?',
    [discussionId]
  );

  res.json({
    data: {
      ...discussion,
      participants: participation.map((p: any) => ({
        persona_id: p.persona_id,
        seat_id: p.seat_id,
        status: p.status,
        turn_order: p.turn_order,
      })),
      turns,
    }
  });
}));

// POST /api/discussions - Create a new discussion from Founder message
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);

  if (ctx.owner_type !== 'founder') {
    return res.status(403).json({ error: 'Founder access required' });
  }

  const { founder_message_id, founder_message_content } = req.body;

  if (!founder_message_id || !founder_message_content) {
    return res.status(400).json({
      error: 'founder_message_id and founder_message_content are required'
    });
  }

  // Check if discussion already exists
  const existing = getDiscussionByFounderMessage(db, founder_message_id);
  if (existing) {
    return res.status(409).json({
      error: 'Discussion already exists for this message',
      discussion_id: existing.discussion_id,
    });
  }

  const discussionId = await initiateDiscussion(db, founder_message_id, founder_message_content);

  res.status(201).json({
    data: {
      discussion_id: discussionId,
      founder_message_id,
      founder_message_content,
      status: 'pending',
    }
  });
}));

// POST /api/discussions/:id/start - Start a discussion round (Founder only)
router.post('/:id/start', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);
  const discussionId = getParamId(req.params);

  // Founder authorization required
  if (ctx.owner_type !== 'founder') {
    return res.status(403).json({ error: 'Founder access required' });
  }

  const discussion = getDiscussion(db, discussionId);
  if (!discussion) {
    return res.status(404).json({ error: 'Discussion not found' });
  }

  // Check if discussion has participants (requires occupied seats)
  if (!discussion.participant_order || discussion.participant_order.length === 0) {
    return res.status(400).json({ error: 'No occupied seats with connected runtimes' });
  }

  startDiscussion(db, discussionId);

  const updated = getDiscussion(db, discussionId);
  res.json({
    data: {
      discussion_id: discussionId,
      status: updated?.status,
      current_speaker_id: updated?.current_speaker_id || null,
    }
  });
}));

// GET /api/discussions/:id/context - Get discussion context for execution
router.get('/:id/context', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);
  const discussionId = getParamId(req.params);

  let context;
  try {
    context = await getDiscussionContextForActor(db, ctx, discussionId);
  } catch (error) {
    return res.status(403).json({
      error: error instanceof Error ? error.message : 'Authorization failed',
      discussion_id: discussionId,
    });
  }

  if (!context) {
    return res.status(404).json({
      error: 'Discussion not found or not in active turn',
      discussion_id: discussionId,
    });
  }

  res.json({ data: context });
}));

// POST /api/discussions/:id/complete - Complete a turn
// Requires runtime/persona authorization for the current turn
router.post('/:id/complete', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);
  const discussionId = getParamId(req.params);
  const { turn_id, response_content, message_id } = req.body;

  if (!turn_id) {
    return res.status(400).json({ error: 'turn_id is required' });
  }

  let result;
  try {
    result = await submitDiscussionResponse(db, ctx, {
      discussion_id: discussionId,
      turn_id,
      response_content: response_content || '',
      message_id
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Authorization failed';
    const status = message.includes('not found') ? 404 : 403;
    return res.status(status).json({ error: message, discussion_id: discussionId });
  }

  res.json({ data: result });
}));

// POST /api/discussions/:id/cancel - Cancel a discussion
router.post('/:id/cancel', asyncHandler(async (req: Request, res: Response) => {
  const ctx = requireAuth(req);
  const discussionId = getParamId(req.params);
  const { reason } = req.body;

  if (ctx.owner_type !== 'founder') {
    return res.status(403).json({ error: 'Founder access required' });
  }

  const discussion = getDiscussion(db, discussionId);
  if (!discussion) {
    return res.status(404).json({ error: 'Discussion not found' });
  }

  if (['completed', 'cancelled'].includes(discussion.status)) {
    return res.status(400).json({ error: 'Discussion is already completed or cancelled' });
  }

  cancelDiscussion(db, discussionId, reason || 'Cancelled by founder');

  res.json({
    data: {
      discussion_id: discussionId,
      status: 'cancelled',
      cancel_reason: reason || 'Cancelled by founder',
    }
  });
}));

// POST /api/discussions/:id/execute - Execute current turn via runtime
router.post('/:id/execute', asyncHandler(async (req: Request, res: Response) => {
  requireAuth(req);
  const discussionId = getParamId(req.params);

  const discussion = getDiscussion(db, discussionId);
  if (!discussion) {
    return res.status(404).json({ error: 'Discussion not found' });
  }

  // Check if discussion is in a valid state
  if (!['active', 'in_turn'].includes(discussion.status)) {
    return res.status(400).json({
      error: 'Discussion not in active state',
      status: discussion.status
    });
  }

  // Get execution context (this will begin the turn if status is 'active')
  const context = await getDiscussionForExecution(db, discussionId);
  if (!context) {
    return res.status(404).json({ error: 'No turn context available' });
  }

  // Get speaker's connected runtime session info
  const speakerRuntimeInfo = await getSpeakerRuntimeInfo(db, context.speakerId || '');
  if (!speakerRuntimeInfo) {
    return res.status(400).json({
      error: 'Speaker has no connected runtime',
      speaker_id: context.speakerId
    });
  }

  const executionToken = generateExecutionToken();
  const expiresAt = Date.now() + 30000; // 30 seconds

  // Persist execution claim
  const turnNumber = discussion.current_turn_index + 1;
  const turn = db.query(
    'SELECT * FROM discussion_turns WHERE discussion_id = ? AND turn_number = ?',
    [discussionId, turnNumber]
  )[0] as any;

  if (turn && context.persona) {
    await createExecutionClaim(db, {
      discussion_id: discussionId,
      turn_id: turn.turn_id,
      persona_id: context.speakerId || '',
      runtime_id: speakerRuntimeInfo.runtime,
      runtime_session_id: speakerRuntimeInfo.sessionId,
      execution_token: executionToken,
      expires_at: expiresAt,
    });
  }

  res.json({
    data: {
      discussion_id: discussionId,
      discussion_context: context,
      execution_token: executionToken,
      expires_at: expiresAt,
      speaker_runtime: speakerRuntimeInfo.runtime,
      speaker_session_id: speakerRuntimeInfo.sessionId,
    }
  });
}));

export default router;