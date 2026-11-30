// Discussion Orchestrator
// Implements sequential council discussion execution using connected runtimes
// Task 4: Connects seat personas to runtime execution

import { DatabaseInstance } from '../database.js';
import { getDiscussion, getDiscussionTurns, updateDiscussion, updateTurn, setParticipantSpeaking, setParticipantCompleted } from './discussion.js';
import type { OperationContext } from './operations.js';
import { requireAuthenticated } from './operations.js';

export interface DiscussionContext {
  discussionId: string;
  founderMessageId: string;
  founderMessageContent: string;
  participants: {
    personaId: string;
    seatId: string;
    turnOrder: number;
  }[];
}

export interface PersonDefinition {
  name: string;
  description: string;
  traits: string;
  seat_identity: string;
  role: string;
  objective: string;
}

export interface ExecutionContext {
  founderMessage: string;
  previousResponses: Array<{ sender_id: string; content: string; seat_id: string }>;
  speakerId: string | null;
  speakerSeatId: string | null;
  persona: PersonDefinition | null;
}

export interface DiscussionState {
  discussionId: string;
  status: string;
  currentTurnIndex: number;
  currentSpeakerId: string | null;
  completedTurns: string[];
  participantOrder: string[];
}

// Local interface for occupied seat with runtime - used by getOccupiedSeatsWithRuntimes
interface OccupiedSeatWithRuntime {
  runtime: 'claude' | 'hermes';
  persona_id: string;
  seat_id: string;
  session_id: string;
}

export async function initiateDiscussion(
  db: DatabaseInstance,
  founderMessageId: string,
  founderMessageContent: string
): Promise<string> {
  // Create the discussion record
  const discussionId = db.generateId();
  const now = new Date().toISOString();

  const discussion: any = {
    discussion_id: discussionId,
    founder_message_id: founderMessageId,
    founder_message_content: founderMessageContent,
    status: 'pending' as const,
    participant_order: [],
    completed_turns: [],
    current_turn_index: -1,
    current_speaker_id: null,
    created_at: now,
    updated_at: now,
  };

  // Get all occupied seats with runtime connections
  const occupiedSeats = await getOccupiedSeatsWithRuntimes(db);

  // Build participant order based on seat order
  // Note: If no occupied seats, discussion is created with empty participants
  // The startDiscussion function will fail if no participants exist
  const participants = occupiedSeats.map((seat, index) => ({
    persona_id: seat.persona_id,
    seat_id: seat.seat_id,
    turn_order: index,
  }));

  discussion.participant_order = participants.map(p => p.persona_id);

  // Insert discussion
  db.runPreparedStatement('insertDiscussion', [
    discussion.discussion_id,
    discussion.founder_message_id,
    discussion.founder_message_content,
    discussion.status,
    JSON.stringify(discussion.participant_order),
    JSON.stringify(discussion.completed_turns),
    discussion.current_turn_index,
    discussion.current_speaker_id,
    discussion.created_at,
    discussion.updated_at,
  ]);

  // Insert discussion participants (only if we have occupied seats)
  for (const p of participants) {
    db.runPreparedStatement('insertDiscussionParticipant', [
      db.generateId(),
      discussion.discussion_id,
      p.persona_id,
      p.seat_id,
      p.turn_order,
      'waiting',
      null,
      null,
    ]);
  }

  // Create turns for each participant (only if we have occupied seats)
  for (const p of participants) {
    db.runPreparedStatement('insertDiscussionTurn', [
      db.generateId(),
      discussion.discussion_id,
      p.persona_id,
      p.seat_id,
      p.turn_order + 1,
      'pending',
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
  }

  return discussion.discussion_id;
}

/**
 * Begin a discussion turn - transitions discussion from 'active' to 'in_turn'
 * and marks the current turn as 'in_progress' for execution
 */
export async function beginTurn(
  db: DatabaseInstance,
  discussionId: string
): Promise<void> {
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) throw new Error(`Discussion ${discussionId} not found`);
  if (discussion.status !== 'active') throw new Error(`Discussion must be 'active' to begin a turn`);

  const now = new Date().toISOString();

  // Get current turn
  const currentTurnNumber = discussion.current_turn_index + 1;
  const turn = db.query(
    'SELECT * FROM discussion_turns WHERE discussion_id = ? AND turn_number = ?',
    [discussionId, currentTurnNumber]
  )[0] as any;

  if (!turn) throw new Error(`Current turn ${currentTurnNumber} not found`);
  if (turn.status !== 'pending') throw new Error(`Turn is not pending: ${turn.status}`);

  // Transition discussion to 'in_turn'
  updateDiscussion(db, discussionId, {
    status: 'in_turn',
    updated_at: now,
  });

  // Mark turn as in_progress
  updateTurn(db, turn.turn_id, {
    status: 'in_progress',
    started_at: now,
    execution_id: turn.turn_id,
  });

  // Mark participant as speaking
  if (discussion.current_speaker_id) {
    setParticipantSpeaking(db, discussionId, discussion.current_speaker_id);
  }
}

export async function startDiscussionRound(db: DatabaseInstance, discussionId: string): Promise<void> {
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) throw new Error(`Discussion ${discussionId} not found`);
  if (discussion.status !== 'pending') throw new Error(`Discussion must be pending to start`);

  const now = new Date().toISOString();

  // Start discussion and begin first turn - transition to 'in_turn'
  updateDiscussion(db, discussionId, {
    status: 'in_turn',
    started_at: now,
    current_turn_index: 0,
    current_speaker_id: discussion.participant_order[0] || null,
    updated_at: now,
  });

  // Mark first participant as speaking
  if (discussion.participant_order.length > 0) {
    const firstSpeakerId = discussion.participant_order[0];
    setParticipantSpeaking(db, discussionId, firstSpeakerId);
  }
}

// Query to get occupied seats with their connected runtimes
export async function getOccupiedSeatsWithRuntimes(db: DatabaseInstance): Promise<OccupiedSeatWithRuntime[]> {
  // Get all runtime sessions that are currently connected
  const sessions = db.query(`
    SELECT rs.runtime, rs.session_id
    FROM runtime_sessions rs
    WHERE rs.connection_status = 'connected'
  `);

  // Get personas that are linked to runtimes
  const runtimePersonas = db.query(`
    SELECT rp.runtime, rp.persona_id
    FROM runtime_personas rp
    JOIN runtime_sessions rs ON rp.runtime = rs.runtime AND rs.connection_status = 'connected'
  `);

  // Get personas with their seats
  const personaSeats = db.query(`
    SELECT p.persona_id, p.seat_id, cs.status
    FROM personas p
    JOIN council_seats cs ON p.seat_id = cs.seat_id
    WHERE cs.status IN ('replaceable', 'permanent')
  `);

  // Build map of connected runtimes to their sessions
  const runtimeToSession = new Map<string, string>();
  for (const session of sessions) {
    runtimeToSession.set(session.runtime, session.session_id);
  }

  // Build list of occupied seats with runtimes
  const results: OccupiedSeatWithRuntime[] = [];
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

export interface ExecuteTurnParams {
  discussionId: string;
  turnId: string;
  executionId: string;
  runtime: 'claude' | 'hermes';
  sessionToken?: string;
}

export async function executeTurn(
  db: DatabaseInstance,
  { discussionId, turnId, executionId, runtime: _runtime }: ExecuteTurnParams
): Promise<void> {
  const turn = db.query('SELECT * FROM discussion_turns WHERE turn_id = ?', [turnId])[0];
  if (!turn) throw new Error(`Turn ${turnId} not found`);

  const discussion = getDiscussion(db, discussionId);
  if (!discussion) throw new Error(`Discussion ${discussionId} not found`);

  const now = new Date().toISOString();

  // Update turn status
  updateTurn(db, turnId, {
    status: 'in_progress',
    started_at: now,
    execution_id: executionId,
  });

  // Mark participant as speaking
  setParticipantSpeaking(db, discussionId, turn.participant_persona_id);
}

export async function completeTurn(
  db: DatabaseInstance,
  discussionId: string,
  turnId: string,
  responseContent: string,
  messageId: string
): Promise<void> {
  const now = new Date().toISOString();

  // Get turn info first
  const turn = db.query('SELECT * FROM discussion_turns WHERE turn_id = ?', [turnId])[0];
  if (!turn) throw new Error(`Turn ${turnId} not found`);

  // Update turn
  updateTurn(db, turnId, {
    status: 'completed',
    completed_at: now,
    response_content: responseContent,
    message_id: messageId,
  });

  // Mark participant as completed
  setParticipantCompleted(db, discussionId, turn.participant_persona_id, messageId);

  // Get updated discussion
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) return;

  // Check if all turns are complete
  const allCompleted = discussion.completed_turns.length + 1 >= discussion.participant_order.length;

  if (allCompleted) {
    updateDiscussion(db, discussionId, {
      status: 'completed',
      completed_at: now,
      current_turn_index: -1,
    });
  } else {
    updateDiscussion(db, discussionId, {
      completed_turns: [...discussion.completed_turns, turn.participant_persona_id],
      current_turn_index: discussion.current_turn_index + 1,
      current_speaker_id: discussion.participant_order[discussion.current_turn_index + 1] || null,
      status: 'active',
      updated_at: now,
    });
  }

  // Mark next participant as speaking
  const nextSpeakerId = discussion.participant_order[discussion.current_turn_index + 1];
  if (nextSpeakerId) {
    setParticipantSpeaking(db, discussionId, nextSpeakerId);
  }
}

export async function getDiscussionForExecution(db: DatabaseInstance, discussionId: string): Promise<ExecutionContext | null> {
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) return null;

  // Accept both 'in_turn' and 'active' statuses
  if (!['in_turn', 'active'].includes(discussion.status)) return null;

  // If status is 'active', transition to 'in_turn' to begin the turn
  if (discussion.status === 'active') {
    const now = new Date().toISOString();
    updateDiscussion(db, discussionId, {
      status: 'in_turn',
      updated_at: now,
    });
  }

  // If the current turn is pending, mark it as in_progress
  const currentTurnNumber = discussion.current_turn_index + 1;
  const currentTurn = db.query(
    'SELECT * FROM discussion_turns WHERE discussion_id = ? AND turn_number = ?',
    [discussionId, currentTurnNumber]
  )[0] as any;

  if (currentTurn && currentTurn.status === 'pending') {
    const now = new Date().toISOString();
    updateTurn(db, currentTurn.turn_id, {
      status: 'in_progress',
      started_at: now,
      execution_id: currentTurn.turn_id,
    });
    // Mark participant as speaking
    if (discussion.current_speaker_id) {
      setParticipantSpeaking(db, discussionId, discussion.current_speaker_id);
    }
  }

  // Get speaker info
  const speakerPersona = db.query('SELECT * FROM personas WHERE persona_id = ?', [discussion.current_speaker_id || ''])[0] as any;
  if (!speakerPersona) return null;

  // Get speaker seat info
  const speakerSeat = db.query('SELECT * FROM council_seats WHERE seat_id = ?', [speakerPersona.seat_id || ''])[0] as any;

  // Get completed turns with responses
  const completedTurns = getDiscussionTurns(db, discussionId).filter(t => t.status === 'completed');
  const previousResponses = completedTurns.map(t => ({
    sender_id: t.participant_persona_id,
    content: t.response_content || '',
    seat_id: t.participant_seat_id,
  }));

  // Build persona definition with role and objective from seat if available
  const persona: PersonDefinition = {
    name: speakerPersona.name || '',
    description: speakerPersona.description || '',
    traits: speakerPersona.traits || '',
    seat_identity: speakerSeat?.name || speakerPersona.seat_id || '',
    role: speakerPersona.role || '',
    objective: speakerPersona.objective || '',
  };

  return {
    founderMessage: discussion.founder_message_content,
    previousResponses,
    speakerId: discussion.current_speaker_id,
    speakerSeatId: speakerPersona.seat_id,
    persona,
  };
}

export function getDiscussionState(db: DatabaseInstance, discussionId: string): DiscussionState | null {
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) return null;

  return {
    discussionId: discussion.discussion_id,
    status: discussion.status,
    currentTurnIndex: discussion.current_turn_index,
    currentSpeakerId: discussion.current_speaker_id,
    completedTurns: discussion.completed_turns,
    participantOrder: discussion.participant_order,
  };
}

// ============================================================
// Centralized Service Operations with Authorization
// These functions provide request-scoped authorization for discussion operations
// ============================================================

/**
 * Get discussion context for an authenticated actor
 * Validates that the actor is authorized to access this discussion's context
 */
export async function getDiscussionContextForActor(
  db: DatabaseInstance,
  ctx: OperationContext,
  discussionId: string
): Promise<ExecutionContext | null> {
  // Validate authentication
  requireAuthenticated(ctx);

  const discussion = getDiscussion(db, discussionId);
  if (!discussion) return null;

  // Accept both 'in_turn' and 'active' statuses
  if (!['in_turn', 'active'].includes(discussion.status)) return null;

  // If status is 'active', transition to 'in_turn' to begin the turn
  if (discussion.status === 'active') {
    const now = new Date().toISOString();
    updateDiscussion(db, discussionId, {
      status: 'in_turn',
      updated_at: now,
    });
  }

  // If the current turn is pending, mark it as in_progress
  const currentTurnNumber = discussion.current_turn_index + 1;
  const currentTurn = db.query(
    'SELECT * FROM discussion_turns WHERE discussion_id = ? AND turn_number = ?',
    [discussionId, currentTurnNumber]
  )[0] as any;

  if (currentTurn && currentTurn.status === 'pending') {
    const now = new Date().toISOString();
    updateTurn(db, currentTurn.turn_id, {
      status: 'in_progress',
      started_at: now,
      execution_id: currentTurn.turn_id,
    });
    // Mark participant as speaking
    if (discussion.current_speaker_id) {
      setParticipantSpeaking(db, discussionId, discussion.current_speaker_id);
    }
  }

  // Founder can always view context
  if (ctx.owner_type === 'founder') {
    // Allow founder access
  } else if (ctx.owner_type === 'runtime') {
    // Runtime must be the currently active speaker's runtime
    if (!discussion.current_speaker_id) return null;
    const runtimePersona = db.query(
      'SELECT runtime FROM runtime_personas WHERE persona_id = ?',
      [discussion.current_speaker_id]
    )[0] as { runtime: 'claude' | 'hermes' } | undefined;
    if (!runtimePersona || runtimePersona.runtime !== ctx.runtime) {
      throw new Error('Not authorized to view context for this turn');
    }
  } else if (ctx.owner_type === 'seat' || ctx.owner_type === 'staff') {
    // Seat/Staff must be the current speaker or have resolution in progress
    if (discussion.current_speaker_id !== ctx.owner_id) {
      throw new Error('Not authorized to view context for this turn');
    }
  } else {
    throw new Error('Not authorized to view discussion context');
  }

  // Get speaker info
  const speakerPersona = db.query(
    'SELECT * FROM personas WHERE persona_id = ?',
    [discussion.current_speaker_id || '']
  )[0] as any;
  if (!speakerPersona) return null;

  // Get speaker seat info
  const speakerSeat = db.query('SELECT * FROM council_seats WHERE seat_id = ?', [speakerPersona.seat_id || ''])[0] as any;

  // Get completed turns with responses
  const completedTurns = getDiscussionTurns(db, discussionId).filter(t => t.status === 'completed');
  const previousResponses = completedTurns.map(t => ({
    sender_id: t.participant_persona_id,
    content: t.response_content || '',
    seat_id: t.participant_seat_id,
  }));

  // Build persona definition with role and objective from seat if available
  const persona: PersonDefinition = {
    name: speakerPersona.name || '',
    description: speakerPersona.description || '',
    traits: speakerPersona.traits || '',
    seat_identity: speakerSeat?.name || speakerPersona.seat_id || '',
    role: speakerPersona.role || '',
    objective: speakerPersona.objective || '',
  };

  return {
    founderMessage: discussion.founder_message_content,
    previousResponses,
    speakerId: discussion.current_speaker_id,
    speakerSeatId: speakerPersona.seat_id,
    persona,
  };
}

/**
 * Claim a discussion turn for execution
 * Validates turn state, ownership, and authorization before marking as in_progress
 */
export async function claimDiscussionTurn(
  db: DatabaseInstance,
  ctx: OperationContext,
  discussionId: string,
  turnId: string,
  signal?: AbortSignal
): Promise<{ turn: any; speakerPersonaId: string; speakerSeatId: string }> {
  // Check abort signal before proceeding
  if (signal?.aborted) {
    throw new Error('Execution cancelled due to session change or expiry');
  }

  // Validate authentication
  requireAuthenticated(ctx);

  // Verify discussion exists and is active
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) {
    throw new Error('Discussion not found');
  }

  if (!['active', 'in_turn'].includes(discussion.status)) {
    throw new Error(`Discussion not in active state: ${discussion.status}`);
  }

  // Verify turn exists and belongs to this discussion
  const turn = db.query('SELECT * FROM discussion_turns WHERE turn_id = ?', [turnId])[0] as any;
  if (!turn || turn.discussion_id !== discussionId) {
    throw new Error('Turn not found for this discussion');
  }

  // Verify this is the CURRENT turn
  if (turn.turn_number !== discussion.current_turn_index + 1) {
    throw new Error(`Turn is not the current turn. Expected: ${discussion.current_turn_index + 1}, Actual: ${turn.turn_number}`);
  }

  // Verify turn is in_progress (allow founder to claim any pending/in_progress turn)
  if (turn.status !== 'pending' && (!(ctx.owner_type === 'founder') && turn.status !== 'in_progress')) {
    throw new Error(`Turn is not pending: ${turn.status}`);
  }

  // Verify runtime matches the assigned speaker
  if (ctx.owner_type === 'runtime') {
    if (!discussion.current_speaker_id) {
      throw new Error('No current speaker identified');
    }
    const runtimePersona = db.query(
      'SELECT runtime FROM runtime_personas WHERE persona_id = ?',
      [discussion.current_speaker_id]
    )[0] as { runtime: 'claude' | 'hermes' } | undefined;
    if (!runtimePersona || runtimePersona.runtime !== ctx.runtime) {
      throw new Error('Not authorized to claim this turn');
    }
  } else if (ctx.owner_type === 'seat') {
    // Seat owner must match
    if (turn.participant_persona_id !== ctx.owner_id) {
      throw new Error('Not authorized to claim this turn');
    }
  } else if (ctx.owner_type === 'founder') {
    // Founder can claim any turn in progress
  } else {
    throw new Error('Not authorized to claim discussion turn');
  }

  // Check abort signal again before writing
  if (signal?.aborted) {
    throw new Error('Execution cancelled due to session change or expiry');
  }

  // Execute turn (update status and mark speaking)
  await executeTurn(db, {
    discussionId,
    turnId,
    executionId: turnId, // Use turn ID as execution ID
    runtime: ctx.runtime
  });

  // Get speaker info for response
  const speakerPersona = db.query(
    'SELECT seater_id FROM personas p JOIN council_seats cs ON p.seat_id = cs.seat_id WHERE p.persona_id = ?',
    [discussion.current_speaker_id || '']
  )[0] as { seater_id: string } | undefined;

  return {
    turn,
    speakerPersonaId: discussion.current_speaker_id ?? '',
    speakerSeatId: speakerPersona?.seater_id ?? (discussion.current_speaker_id ?? '')
  };
}

/**
 * Submit a discussion response with full authorization and validation
 * Checks turn state, ownership, and cancellation before persisting
 */
export async function submitDiscussionResponse(
  db: DatabaseInstance,
  ctx: OperationContext,
  input: {
    discussion_id: string;
    turn_id: string;
    response_content: string;
    message_id?: string;
  },
  signal?: AbortSignal
): Promise<{ success: true; discussion_id: string; turn_id: string; status: string; response_content: string; message_id?: string }> {
  // Check abort signal before proceeding
  if (signal?.aborted) {
    throw new Error('Execution cancelled due to session change or expiry');
  }

  // Validate authentication
  requireAuthenticated(ctx);

  const { discussion_id, turn_id, response_content, message_id } = input;

  // Verify discussion exists and is active
  const discussion = getDiscussion(db, discussion_id);
  if (!discussion) {
    throw new Error('Discussion not found');
  }

  if (!['active', 'in_turn'].includes(discussion.status)) {
    throw new Error(`Discussion not in active state: ${discussion.status}`);
  }

  // Verify turn exists and belongs to this discussion
  const turn = db.query('SELECT * FROM discussion_turns WHERE turn_id = ?', [turn_id])[0] as any;
  if (!turn || turn.discussion_id !== discussion_id) {
    throw new Error('Turn not found for this discussion');
  }

  // Verify this is the CURRENT turn
  if (turn.turn_number !== discussion.current_turn_index + 1) {
    throw new Error(`Turn is not the current turn. Expected: ${discussion.current_turn_index + 1}, Actual: ${turn.turn_number}`);
  }

  // Verify turn is in_progress
  if (turn.status === 'completed') {
    throw new Error('Turn already completed');
  }

  // Verify runtime matches the assigned speaker (unless founder)
  if (ctx.owner_type === 'runtime') {
    if (!discussion.current_speaker_id) {
      throw new Error('No current speaker identified');
    }
    const runtimePersona = db.query(
      'SELECT runtime FROM runtime_personas WHERE persona_id = ?',
      [discussion.current_speaker_id]
    )[0] as { runtime: 'claude' | 'hermes' } | undefined;
    if (!runtimePersona || runtimePersona.runtime !== ctx.runtime) {
      throw new Error('Not authorized to complete this turn');
    }
  } else if (ctx.owner_type === 'seat') {
    if (turn.participant_persona_id !== ctx.owner_id) {
      throw new Error('Not authorized to complete this turn');
    }
  } else if (ctx.owner_type !== 'founder') {
    throw new Error('Not authorized to submit discussion response');
  }

  // Check abort signal before writing
  if (signal?.aborted) {
    throw new Error('Execution cancelled due to session change or expiry');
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
  setParticipantCompleted(db, discussion_id, turn.participant_persona_id, message_id || undefined);

  // Check if this is the last participant
  const currentIdx = discussion.current_turn_index;
  const allCompleted = currentIdx + 1 >= discussion.participant_order.length;

  if (allCompleted) {
    // Mark discussion as completed
    updateDiscussion(db, discussion_id, {
      status: 'completed',
      completed_at: now,
      completed_turns: [...discussion.completed_turns, turn.participant_persona_id],
      current_turn_index: -1,
    });
  } else {
    // Advance to next turn
    updateDiscussion(db, discussion_id, {
      status: 'active',
      completed_turns: [...discussion.completed_turns, turn.participant_persona_id],
      current_turn_index: currentIdx + 1,
      current_speaker_id: discussion.participant_order[currentIdx + 1] || null,
    });

    // Mark next participant as speaking
    const nextSpeakerId = discussion.participant_order[currentIdx + 1];
    if (nextSpeakerId) {
      setParticipantSpeaking(db, discussion_id, nextSpeakerId);
    }
  }

  return {
    success: true,
    discussion_id,
    turn_id,
    status: allCompleted ? 'completed' : 'active',
    response_content,
    message_id,
  };
}

/**
 * Execution Claim Management for Runtime Dispatch
 * These functions handle the creation, validation, and consumption of execution claims
 */

/**
 * Create an execution claim record for a runtime to execute a turn
 * Returns the claim_id and token_hash for the runtime to use
 */
export async function createExecutionClaim(
  db: DatabaseInstance,
  {
    discussion_id,
    turn_id,
    persona_id,
    runtime_id,
    runtime_session_id,
    execution_token,
    expires_at,
  }: {
    discussion_id: string;
    turn_id: string;
    persona_id: string;
    runtime_id: 'claude' | 'hermes';
    runtime_session_id: string;
    execution_token: string;
    expires_at: number; // Unix timestamp in milliseconds
  }
): Promise<{ claim_id: string; token_hash: string; expires_at: number }> {
  const claim_id = db.generateId();
  const crypto = await import('crypto');
  const token_hash = crypto.createHash('sha256').update(execution_token).digest('hex');

  db.runPreparedStatement('insertExecutionClaim', [
    claim_id,
    discussion_id,
    turn_id,
    persona_id,
    runtime_id,
    runtime_session_id,
    token_hash,
    expires_at,
  ]);

  return { claim_id, token_hash, expires_at };
}

/**
 * Validate and consume an execution claim
 * Returns the claim if valid and not yet consumed, marks it as consumed
 * Returns null if the claim is invalid, expired, or already consumed
 */
export async function validateAndConsumeExecutionClaim(
  db: DatabaseInstance,
  execution_token: string
): Promise<{
  claim_id: string;
  discussion_id: string;
  turn_id: string;
  persona_id: string;
  runtime_id: string;
  runtime_session_id: string;
  expires_at: number;
} | null> {
  const crypto = await import('crypto');
  const token_hash = crypto.createHash('sha256').update(execution_token).digest('hex');

  // Find the claim by token hash
  const claim = db.query('SELECT * FROM execution_claims WHERE token_hash = ?', [token_hash])[0] as any;
  if (!claim) return null;

  // Check if already consumed
  if (claim.consumed_at) return null;

  // Check expiration
  const now = Date.now();
  if (claim.expires_at && now > claim.expires_at) return null;

  // Consume the claim
  db.runPreparedStatement('consumeExecutionClaim', [claim.claim_id]);

  return {
    claim_id: claim.claim_id,
    discussion_id: claim.discussion_id,
    turn_id: claim.turn_id,
    persona_id: claim.persona_id,
    runtime_id: claim.runtime_id,
    runtime_session_id: claim.runtime_session_id,
    expires_at: claim.expires_at,
  };
}

/**
 * Check if an execution claim is still valid (exists, not consumed, not expired)
 */
export async function isExecutionClaimValid(
  db: DatabaseInstance,
  execution_token: string
): Promise<boolean> {
  const crypto = await import('crypto');
  const token_hash = crypto.createHash('sha256').update(execution_token).digest('hex');

  // Check if claim exists and is not consumed and not expired
  const now = Date.now();
  const claim = db.query(
    'SELECT * FROM execution_claims WHERE token_hash = ? AND consumed_at IS NULL AND expires_at > ?',
    [token_hash, now]
  )[0] as any;

  return !!claim;
}