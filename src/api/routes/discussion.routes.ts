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
} from '../../council/discussion.js';
import {
  initiateDiscussion,
  getDiscussionForExecution,
  getDiscussionState,
} from '../../council/discussion-orchestrator.js';

const router = Router();

// Helper function to extract string param
function getParamId(params: { [key: string]: string | string[] | undefined }): string {
  const id = params.id;
  return typeof id === 'string' ? id : id?.[0] || '';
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
  const state = getDiscussionState(db, row.discussion_id);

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

// POST /api/discussions/:id/start - Start a discussion round
router.post('/:id/start', asyncHandler(async (req: Request, res: Response) => {
  requireAuth(req);
  const discussionId = getParamId(req.params);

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

  res.json({
    data: {
      discussion_id: discussionId,
      status: 'active',
      current_speaker_id: discussion.participant_order[0] || null,
    }
  });
}));

// GET /api/discussions/:id/context - Get discussion context for execution
router.get('/:id/context', asyncHandler(async (req: Request, res: Response) => {
  const discussionId = getParamId(req.params);

  // Can be accessed by founder or runtime for execution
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
router.post('/:id/complete', asyncHandler(async (req: Request, res: Response) => {
  const discussionId = getParamId(req.params);
  const { turn_id, response_content, message_id } = req.body;

  if (!turn_id) {
    return res.status(400).json({ error: 'turn_id is required' });
  }

  const discussion = getDiscussion(db, discussionId);
  if (!discussion) {
    return res.status(404).json({ error: 'Discussion not found' });
  }

  // Get turn info
  const turn = db.query('SELECT * FROM discussion_turns WHERE turn_id = ?', [turn_id])[0] as any;
  if (!turn || turn.discussion_id !== discussionId) {
    return res.status(404).json({ error: 'Turn not found' });
  }

  // Mark turn as completed
  const now = new Date().toISOString();
  updateDiscussion(db, discussionId, {
    completed_turns: [...discussion.completed_turns, turn.participant_persona_id],
    current_turn_index: discussion.current_turn_index + 1,
    current_speaker_id: discussion.participant_order[discussion.current_turn_index + 1] || null,
    status: 'in_turn',
    updated_at: now,
  });

  res.json({
    data: {
      discussion_id: discussionId,
      turn_id,
      status: 'completed',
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