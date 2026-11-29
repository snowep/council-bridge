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
  updateDiscussion,
  getDiscussionByFounderMessage,
  setParticipantCompleted,
} from '../../council/discussion.js';
import {
  initiateDiscussion,
  getDiscussionForExecution,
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

  const discussions = db.query(
    "SELECT * FROM discussions WHERE status IN ('active', 'in_turn', 'pending') ORDER BY created_at DESC LIMIT 1"
  );

  if (discussions.length === 0) {
    return res.json({ data: null });
  }

  const row = discussions[0] as any;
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
      participant_order: JSON.parse(row.participant_order || '[]'),
      completed_turns: JSON.parse(row.completed_turns || '[]'),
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

  // Check for occupied seats with runtimes
  const occupiedSeats = await getOccupiedSeatsWithRuntimes(db);
  if (occupiedSeats.length === 0) {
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

  // Verify caller is either founder or the active runtime persona
  if (ctx.owner_type === 'founder') {
    // Founder can always view context
  } else if (ctx.owner_type === 'runtime') {
    // Runtime must be the currently active speaker's runtime
    const discussion = getDiscussion(db, discussionId);
    if (!discussion) {
      return res.status(404).json({
        error: 'Discussion not found',
        discussion_id: discussionId,
      });
    }
    if (discussion.current_speaker_id) {
      const runtimePersona = db.query(
        'SELECT runtime FROM runtime_personas WHERE persona_id = ?',
        [discussion.current_speaker_id]
      )[0] as { runtime: 'claude' | 'hermes' } | undefined;
      if (!runtimePersona || runtimePersona.runtime !== ctx.runtime) {
        return res.status(403).json({ error: 'Not authorized to view context for this turn' });
      }
    }
  } else {
    return res.status(403).json({ error: 'Founder or runtime authorization required' });
  }

  const context = getDiscussionForExecution(db, discussionId);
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

  const discussion = getDiscussion(db, discussionId);
  if (!discussion) {
    return res.status(404).json({ error: 'Discussion not found' });
  }

  // Ensure discussion is in active state
  if (!['active', 'in_turn'].includes(discussion.status)) {
    return res.status(400).json({ error: 'Discussion not in active state', status: discussion.status });
  }

  // Get turn info
  const turn = db.query('SELECT * FROM discussion_turns WHERE turn_id = ?', [turn_id])[0] as any;
  if (!turn || turn.discussion_id !== discussionId) {
    return res.status(404).json({ error: 'Turn not found' });
  }

  // Validate that this is the CURRENT turn (prevent duplicate/out-of-order completion)
  if (turn.turn_number !== discussion.current_turn_index + 1) {
    return res.status(400).json({ error: 'Turn is not the current turn', expected: discussion.current_turn_index + 1, actual: turn.turn_number });
  }

  // Prevent duplicate completion
  if (turn.status === 'completed') {
    return res.status(400).json({ error: 'Turn already completed', turn_id });
  }

  const expectedSpeaker = discussion.participant_order[discussion.current_turn_index];

  // Founder can complete turns on behalf of participants (for debugging/admin purposes)
  const isFounder = ctx.owner_type === 'founder';

  // Check if this is the authorized participant's turn
  if (!isFounder && (!expectedSpeaker || expectedSpeaker !== turn.participant_persona_id)) {
    return res.status(403).json({ error: 'Not your turn to complete' });
  }

  // Runtime/persona authorization - verify the runtime matches for runtime-authorized callers
  if (!isFounder && ctx.owner_type === 'runtime') {
    const runtimePersona = db.query(
      'SELECT runtime FROM runtime_personas WHERE persona_id = ?',
      [turn.participant_persona_id]
    )[0] as { runtime: 'claude' | 'hermes' } | undefined;
    if (!runtimePersona || runtimePersona.runtime !== ctx.runtime) {
      return res.status(403).json({ error: 'Not authorized to complete this turn' });
    }
  }

  const now = new Date().toISOString();

  // Persist the response to the turn record
  db.runPreparedStatement('updateDiscussionTurn', [
    'completed',
    response_content || '',
    null, // execution_id
    message_id || null,
    turn.started_at || null,
    now,
    null, // error_message
    turn_id, // WHERE clause
  ]);

  // Mark participant as completed
  setParticipantCompleted(db, discussionId, turn.participant_persona_id, message_id || undefined);

  // Check if this is the last participant
  const currentIdx = discussion.current_turn_index;
  const allCompleted = currentIdx + 1 >= discussion.participant_order.length;

  if (allCompleted) {
    // Mark discussion as completed
    updateDiscussion(db, discussionId, {
      status: 'completed',
      completed_at: now,
      completed_turns: [...discussion.completed_turns, turn.participant_persona_id],
      current_turn_index: -1,
    });
  } else {
    // Advance to next turn
    updateDiscussion(db, discussionId, {
      status: 'in_turn',
      completed_turns: [...discussion.completed_turns, turn.participant_persona_id],
      current_turn_index: currentIdx + 1,
      current_speaker_id: discussion.participant_order[currentIdx + 1] || null,
    });
  }

  res.json({
    data: {
      discussion_id: discussionId,
      turn_id,
      status: allCompleted ? 'completed' : 'in_turn',
      response_content,
      message_id,
    }
  });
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

  if (discussion.status !== 'in_turn') {
    return res.status(400).json({
      error: 'Discussion not in active turn',
      status: discussion.status
    });
  }

  const context = getDiscussionForExecution(db, discussionId);
  if (!context) {
    return res.status(404).json({ error: 'No turn context available' });
  }

  // Get speaker's connected runtime session info
  const speakerRuntimeInfo = await getSpeakerRuntimeInfo(db, discussion.current_speaker_id || '');
  if (!speakerRuntimeInfo) {
    return res.status(400).json({
      error: 'Speaker has no connected runtime',
      speaker_id: discussion.current_speaker_id
    });
  }

  const executionToken = generateExecutionToken();
  const expiresAt = Date.now() + 30000; // 30 seconds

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

// Helper functions
async function getOccupiedSeatsWithRuntimes(db: DatabaseInstance) {
  const sessions = db.query(`
    SELECT rs.runtime, rs.session_id
    FROM runtime_sessions rs
    WHERE rs.connection_status = 'connected'
  `);

  const runtimePersonas = db.query(`
    SELECT rp.runtime, rp.persona_id
    FROM runtime_personas rp
    JOIN runtime_sessions rs ON rp.runtime = rs.runtime AND rs.connection_status = 'connected'
  `);

  const personaSeats = db.query(`
    SELECT p.persona_id, p.seat_id, cs.status
    FROM personas p
    JOIN council_seats cs ON p.seat_id = cs.seat_id
    WHERE cs.status IN ('replaceable', 'permanent')
  `);

  const runtimeToSession = new Map<string, string>();
  for (const session of sessions) {
    runtimeToSession.set(session.runtime, session.session_id);
  }

  const results: any[] = [];
  for (const ps of personaSeats) {
    const rp = runtimePersonas.find((r: any) => r.persona_id === ps.persona_id);
    if (rp && runtimeToSession.has(rp.runtime)) {
      results.push({
        runtime: rp.runtime,
        persona_id: ps.persona_id,
        seat_id: ps.seat_id,
        session_id: runtimeToSession.get(rp.runtime)!,
      });
    }
  }

  return results;
}

export default router;