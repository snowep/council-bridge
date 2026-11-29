// Discussion Orchestrator
// Implements sequential council discussion execution using connected runtimes
// Task 4: Connects seat personas to runtime execution

import { DatabaseInstance } from '../database.js';
import { getDiscussion, getDiscussionTurns, updateDiscussion, updateTurn, setParticipantSpeaking, setParticipantCompleted } from './discussion.js';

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

export interface DiscussionState {
  discussionId: string;
  status: string;
  currentTurnIndex: number;
  currentSpeakerId: string | null;
  completedTurns: string[];
  participantOrder: string[];
}

export interface RuntimePersona {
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

  if (occupiedSeats.length === 0) {
    throw new Error('No occupied seats with connected runtimes available');
  }

  // Build participant order based on seat order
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

  // Insert discussion participants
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

  // Create turns for each participant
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

export async function startDiscussionRound(db: DatabaseInstance, discussionId: string): Promise<void> {
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) throw new Error(`Discussion ${discussionId} not found`);
  if (discussion.status !== 'pending') throw new Error(`Discussion must be pending to start`);

  const now = new Date().toISOString();

  updateDiscussion(db, discussionId, {
    status: 'active',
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
async function getOccupiedSeatsWithRuntimes(db: DatabaseInstance): Promise<RuntimePersona[]> {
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
  const results: RuntimePersona[] = [];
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
  { discussionId, turnId, executionId, runtime, sessionToken }: ExecuteTurnParams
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
      status: 'in_turn',
      updated_at: now,
    });
  }

  // Mark next participant as speaking
  const nextSpeakerId = discussion.participant_order[discussion.current_turn_index + 1];
  if (nextSpeakerId) {
    setParticipantSpeaking(db, discussionId, nextSpeakerId);
  }
}

export function getDiscussionForExecution(db: DatabaseInstance, discussionId: string): {
  founderMessage: string;
  previousResponses: Array<{ sender_id: string; content: string; seat_id: string }>;
  speakerId: string | null;
  speakerSeatId: string | null;
} | null {
  const discussion = getDiscussion(db, discussionId);
  if (!discussion || discussion.status !== 'in_turn') return null;

  // Get speaker info
  const speakerPersona = db.query('SELECT * FROM personas WHERE persona_id = ?', [discussion.current_speaker_id || ''])[0] as any;
  if (!speakerPersona) return null;

  // Get completed turns with responses
  const completedTurns = getDiscussionTurns(db, discussionId).filter(t => t.status === 'completed');
  const previousResponses = completedTurns.map(t => ({
    sender_id: t.participant_persona_id,
    content: t.response_content || '',
    seat_id: t.participant_seat_id,
  }));

  return {
    founderMessage: discussion.founder_message_content,
    previousResponses,
    speakerId: discussion.current_speaker_id,
    speakerSeatId: speakerPersona.seat_id,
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