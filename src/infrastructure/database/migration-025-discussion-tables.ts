// Migration 025: Add discussion tables for council conversations
// Task 4: Sequential council discussion system

export const MIGRATION_025_SQL = `
-- Add status column to existing execution_requests if missing
ALTER TABLE execution_requests ADD COLUMN discussion_id TEXT REFERENCES discussions(discussion_id);

CREATE INDEX IF NOT EXISTS idx_execution_requests_discussion ON execution_requests(discussion_id);
`;