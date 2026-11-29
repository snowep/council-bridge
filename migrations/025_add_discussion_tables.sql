-- Task 4: Discussion Tables for Council Conversations
-- Adds tables to track sequential council discussions with runtime execution

-- Discussions table: tracks a Founder-initiated discussion round
CREATE TABLE IF NOT EXISTS discussions (
  discussion_id TEXT PRIMARY KEY,
  founder_message_id TEXT NOT NULL,
  founder_message_content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'in_turn', 'completed', 'cancelled', 'failed', 'paused')),
  participant_order TEXT NOT NULL DEFAULT '[]',  -- JSON array of persona_ids in speaking order
  completed_turns TEXT NOT NULL DEFAULT '[]',     -- JSON array of persona_ids who completed their turn
  current_turn_index INTEGER NOT NULL DEFAULT -1,    -- Index into participant_order, -1 if not in_turn
  current_speaker_id TEXT,                          -- persona_id of current speaker
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  started_at TEXT,
  completed_at TEXT,
  cancel_reason TEXT
);

CREATE INDEX IF NOT EXISTS idx_discussions_status ON discussions(status);
CREATE INDEX IF NOT EXISTS idx_discussions_founder_message ON discussions(founder_message_id);
CREATE INDEX IF NOT EXISTS idx_discussions_created_at ON discussions(created_at DESC);

-- Discussion turns table: each turn for each participant
CREATE TABLE IF NOT EXISTS discussion_turns (
  turn_id TEXT PRIMARY KEY,
  discussion_id TEXT NOT NULL,
  participant_persona_id TEXT NOT NULL,
  participant_seat_id TEXT NOT NULL,
  turn_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'completed', 'failed', 'skipped')),
  response_content TEXT,
  execution_id TEXT,
  message_id TEXT,
  started_at TEXT,
  completed_at TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (discussion_id) REFERENCES discussions(discussion_id) ON DELETE CASCADE,
  UNIQUE(discussion_id, turn_number)
);

CREATE INDEX IF NOT EXISTS idx_discussion_turns_discussion ON discussion_turns(discussion_id);
CREATE INDEX IF NOT EXISTS idx_discussion_turns_status ON discussion_turns(status);
CREATE INDEX IF NOT EXISTS idx_discussion_turns_participant ON discussion_turns(participant_persona_id);
CREATE INDEX IF NOT EXISTS idx_discussion_turns_execution ON discussion_turns(execution_id);

-- Discussion participants table: tracks participation status
CREATE TABLE IF NOT EXISTS discussion_participants (
  discussion_id TEXT NOT NULL,
  persona_id TEXT NOT NULL,
  seat_id TEXT NOT NULL,
  turn_order INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting'
    CHECK (status IN ('waiting', 'speaking', 'completed', 'failed')),
  response_message_id TEXT,
  responded_at TEXT,
  PRIMARY KEY (discussion_id, persona_id),
  FOREIGN KEY (discussion_id) REFERENCES discussions(discussion_id) ON DELETE CASCADE,
  FOREIGN KEY (persona_id) REFERENCES personas(persona_id) ON DELETE CASCADE,
  FOREIGN KEY (seat_id) REFERENCES council_seats(seat_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_discussion_participants_status ON discussion_participants(status);
CREATE INDEX IF NOT EXISTS idx_discussion_participants_discussion ON discussion_participants(discussion_id);