// Discussion Orchestration Service
// Manages sequential council discussions where occupied members respond to Founder messages

import { DatabaseInstance } from '../database.js';

export type DiscussionStatus = 'pending' | 'active' | 'in_turn' | 'completed' | 'cancelled' | 'failed' | 'paused';

export type TurnStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped';

export type ParticipantStatus = 'waiting' | 'speaking' | 'completed' | 'failed';

export interface Discussion {
  discussion_id: string;
  founder_message_id: string;
  founder_message_content: string;
  status: DiscussionStatus;
  participant_order: string[]; // Array of persona_ids in speaking order
  completed_turns: string[]; // Array of persona_ids who completed their turn
  current_turn_index: number; // Index into participant_order, -1 if not in_turn
  current_speaker_id: string | null; // persona_id of current speaker
  created_at: string;
  updated_at: string;
  started_at?: string;
  completed_at?: string;
  cancel_reason?: string | null;
}

export interface DiscussionTurn {
  turn_id: string;
  discussion_id: string;
  participant_persona_id: string;
  participant_seat_id: string;
  turn_number: number;
  status: TurnStatus;
  response_content?: string | null;
  execution_id?: string | null;
  message_id?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  error_message?: string | null;
}

export interface DiscussionParticipant {
  discussion_id: string;
  persona_id: string;
  seat_id: string;
  turn_order: number;
  status: ParticipantStatus;
  response_message_id?: string | null;
  responded_at?: string | null;
}

export function createDiscussion(db: DatabaseInstance, founderMessageId: string, founderMessageContent: string): Discussion {
  const discussionId = db.generateId();
  const now = new Date().toISOString();

  const discussion: Discussion = {
    discussion_id: discussionId,
    founder_message_id: founderMessageId,
    founder_message_content: founderMessageContent,
    status: 'pending' as DiscussionStatus,
    participant_order: [],
    completed_turns: [],
    current_turn_index: -1,
    current_speaker_id: null,
    created_at: now,
    updated_at: now,
  };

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

  return discussion;
}

export function getDiscussion(db: DatabaseInstance, discussionId: string): Discussion | undefined {
  const row = db.query('SELECT * FROM discussions WHERE discussion_id = ?', [discussionId])[0];
  if (!row) return undefined;

  return {
    discussion_id: row.discussion_id,
    founder_message_id: row.founder_message_id,
    founder_message_content: row.founder_message_content,
    status: row.status as DiscussionStatus,
    participant_order: JSON.parse(row.participant_order || '[]'),
    completed_turns: JSON.parse(row.completed_turns || '[]'),
    current_turn_index: row.current_turn_index,
    current_speaker_id: row.current_speaker_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
    started_at: row.started_at ?? undefined,
    completed_at: row.completed_at ?? undefined,
    cancel_reason: row.cancel_reason ?? undefined,
  };
}

export function getDiscussionByFounderMessage(db: DatabaseInstance, founderMessageId: string): Discussion | undefined {
  const row = db.query('SELECT * FROM discussions WHERE founder_message_id = ?', [founderMessageId])[0];
  if (!row) return undefined;

  return {
    discussion_id: row.discussion_id,
    founder_message_id: row.founder_message_id,
    founder_message_content: row.founder_message_content,
    status: row.status as DiscussionStatus,
    participant_order: JSON.parse(row.participant_order || '[]'),
    completed_turns: JSON.parse(row.completed_turns || '[]'),
    current_turn_index: row.current_turn_index,
    current_speaker_id: row.current_speaker_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
    started_at: row.started_at ?? undefined,
    completed_at: row.completed_at ?? undefined,
    cancel_reason: row.cancel_reason ?? undefined,
  };
}

export function listActiveDiscussions(db: DatabaseInstance): Discussion[] {
  const rows = db.query(
    "SELECT * FROM discussions WHERE status IN ('pending', 'active', 'in_turn', 'paused') ORDER BY created_at DESC"
  );

  return rows.map(row => ({
    discussion_id: row.discussion_id,
    founder_message_id: row.founder_message_id,
    founder_message_content: row.founder_message_content,
    status: row.status as DiscussionStatus,
    participant_order: JSON.parse(row.participant_order || '[]'),
    completed_turns: JSON.parse(row.completed_turns || '[]'),
    current_turn_index: row.current_turn_index,
    current_speaker_id: row.current_speaker_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
    started_at: row.started_at ?? undefined,
    completed_at: row.completed_at ?? undefined,
    cancel_reason: row.cancel_reason ?? undefined,
  }));
}

export function updateDiscussion(db: DatabaseInstance, discussionId: string, updates: Partial<Discussion>): void {
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) throw new Error(`Discussion '${discussionId}' not found`);

  const now = updates.updated_at ?? new Date().toISOString();

  // Handle nullable fields that may be explicitly set to null
  const currentSpeakerId = 'current_speaker_id' in updates ? updates.current_speaker_id : discussion.current_speaker_id;
  const cancelReason = 'cancel_reason' in updates ? updates.cancel_reason : discussion.cancel_reason;
  const startedAt = 'started_at' in updates ? updates.started_at : discussion.started_at;
  const completedAt = 'completed_at' in updates ? updates.completed_at : discussion.completed_at;
  const founderMessageId = 'founder_message_id' in updates ? updates.founder_message_id : discussion.founder_message_id;
  const founderMessageContent = 'founder_message_content' in updates ? updates.founder_message_content : discussion.founder_message_content;
  const status = 'status' in updates ? updates.status : discussion.status;
  const participantOrder = 'participant_order' in updates ? updates.participant_order : discussion.participant_order;
  const completedTurns = 'completed_turns' in updates ? updates.completed_turns : discussion.completed_turns;
  const currentTurnIndex = 'current_turn_index' in updates ? updates.current_turn_index : discussion.current_turn_index;

  db.runPreparedStatement('updateDiscussion', [
    founderMessageId,
    founderMessageContent,
    status,
    JSON.stringify(participantOrder),
    JSON.stringify(completedTurns),
    currentTurnIndex,
    currentSpeakerId,
    cancelReason,
    startedAt,
    completedAt,
    now,
    discussion.created_at,
    discussionId,
  ]);
}

export function startDiscussion(db: DatabaseInstance, discussionId: string): Discussion {
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) throw new Error(`Discussion '${discussionId}' not found`);
  if (discussion.status !== 'pending') throw new Error(`Discussion must be in 'pending' status to start`);

  const now = new Date().toISOString();
  const updated = {
    ...discussion,
    status: 'active' as DiscussionStatus,
    started_at: now,
    current_turn_index: 0,
    current_speaker_id: discussion.participant_order[0] || null,
    updated_at: now,
  };

  updateDiscussion(db, discussionId, updated);
  return updated;
}

export function completeTurn(db: DatabaseInstance, discussionId: string, turnId: string): void {
  const turn = db.query('SELECT * FROM discussion_turns WHERE turn_id = ?', [turnId])[0];
  if (!turn) throw new Error(`Turn '${turnId}' not found`);

  const now = new Date().toISOString();

  db.runPreparedStatement('completeDiscussionTurn', [
    'completed',
    now,
    turnId,
  ]);

  // Update discussion's completed_turns and potentially advance to next turn
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) return;

  // Check if this is the last participant
  const currentIdx = discussion.current_turn_index;
  const allCompleted = currentIdx + 1 >= discussion.participant_order.length;
  if (allCompleted) {
    updateDiscussion(db, discussionId, {
      status: 'completed',
      completed_at: now,
      completed_turns: [...discussion.completed_turns, turn.participant_persona_id],
      current_turn_index: -1,
    });
  } else {
    updateDiscussion(db, discussionId, {
      completed_turns: [...discussion.completed_turns, turn.participant_persona_id],
      current_turn_index: currentIdx + 1,
      current_speaker_id: discussion.participant_order[currentIdx + 1] || null,
      status: 'in_turn',
      updated_at: now,
    });
  }
}

export function cancelDiscussion(db: DatabaseInstance, discussionId: string, reason: string): void {
  const discussion = getDiscussion(db, discussionId);
  if (!discussion) throw new Error(`Discussion '${discussionId}' not found`);
  if (['completed', 'cancelled'].includes(discussion.status)) return;

  const now = new Date().toISOString();
  updateDiscussion(db, discussionId, {
    status: 'cancelled',
    cancel_reason: reason,
    updated_at: now,
    current_turn_index: -1,
  });

  // Mark all pending/in_progress turns as failed
  db.query(
    "UPDATE discussion_turns SET status = 'failed', error_message = ? WHERE discussion_id = ? AND status IN ('pending', 'in_progress')",
    [reason, discussionId]
  );
}

export function createDiscussionTurn(
  db: DatabaseInstance,
  discussionId: string,
  personaId: string,
  seatId: string,
  turnNumber: number
): DiscussionTurn {
  const turnId = db.generateId();

  db.runPreparedStatement('insertDiscussionTurn', [
    turnId,
    discussionId,
    personaId,
    seatId,
    turnNumber,
    'pending',
    null,
    null,
    null,
    null,
    null,
    null,
  ]);

  const row = db.query('SELECT * FROM discussion_turns WHERE turn_id = ?', [turnId])[0];
  return {
    turn_id: row.turn_id,
    discussion_id: row.discussion_id,
    participant_persona_id: row.participant_persona_id,
    participant_seat_id: row.participant_seat_id,
    turn_number: row.turn_number,
    status: row.status as TurnStatus,
    response_content: row.response_content,
    execution_id: row.execution_id,
    message_id: row.message_id,
    started_at: row.started_at,
    completed_at: row.completed_at,
    error_message: row.error_message,
  };
}

export function getDiscussionTurns(db: DatabaseInstance, discussionId: string): DiscussionTurn[] {
  const rows = db.query(
    'SELECT * FROM discussion_turns WHERE discussion_id = ? ORDER BY turn_number ASC',
    [discussionId]
  );

  return rows.map(row => ({
    turn_id: row.turn_id,
    discussion_id: row.discussion_id,
    participant_persona_id: row.participant_persona_id,
    participant_seat_id: row.participant_seat_id,
    turn_number: row.turn_number,
    status: row.status as TurnStatus,
    response_content: row.response_content,
    execution_id: row.execution_id,
    message_id: row.message_id,
    started_at: row.started_at,
    completed_at: row.completed_at,
    error_message: row.error_message,
  }));
}

export function updateTurn(db: DatabaseInstance, turnId: string, updates: Partial<DiscussionTurn>): void {
  const turn = db.query('SELECT * FROM discussion_turns WHERE turn_id = ?', [turnId])[0];
  if (!turn) throw new Error(`Turn '${turnId}' not found`);

  db.runPreparedStatement('updateDiscussionTurn', [
    updates.status ?? turn.status,
    updates.response_content,
    updates.execution_id ?? turn.execution_id,
    updates.message_id ?? turn.message_id,
    updates.started_at ?? turn.started_at,
    updates.completed_at ?? turn.completed_at,
    updates.error_message ?? turn.error_message,
    turnId,
  ]);
}

export function getDiscussionParticipantStatus(db: DatabaseInstance, discussionId: string, personaId: string): ParticipantStatus | null {
  const row = db.query(
    'SELECT status FROM discussion_participants WHERE discussion_id = ? AND persona_id = ?',
    [discussionId, personaId]
  )[0];

  return row ? (row.status as ParticipantStatus) : null;
}

export function updateDiscussionParticipants(db: DatabaseInstance, discussionId: string, participantOrders: { persona_id: string; seat_id: string; turn_order: number }[]): void {
  // Delete existing participants
  db.runPreparedStatement('deleteDiscussionParticipants', [discussionId]);

  // Insert new participants
  for (const p of participantOrders) {
    db.runPreparedStatement('insertDiscussionParticipant', [
      db.generateId(),
      discussionId,
      p.persona_id,
      p.seat_id,
      p.turn_order,
      'waiting',
      null,
      null,
    ]);
  }
}

export function setParticipantSpeaking(db: DatabaseInstance, discussionId: string, personaId: string): void {
  db.runPreparedStatement('updateDiscussionParticipant', [
    'speaking',
    null,
    'speaking',
    discussionId,
    personaId,
  ]);
}

export function setParticipantCompleted(db: DatabaseInstance, discussionId: string, personaId: string, messageId?: string): void {
  db.runPreparedStatement('updateDiscussionParticipant', [
    'completed',
    messageId || null,
    'completed',
    discussionId,
    personaId,
  ]);
}