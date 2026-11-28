-- Migration 024: Add designated columns to deliverables
-- Purpose: Add designated_by_type, designated_by_id, designated_at for deliverable designation tracking
-- Prerequisites: Migration 023 complete
-- Postconditions: New columns exist with proper defaults; existing data preserved
-- Type: Safe ALTER TABLE (additive, no data loss)
-- Rollback: Use backup restore (SQLite doesn't support DROP COLUMN)

PRAGMA foreign_keys = OFF;

BEGIN IMMEDIATE TRANSACTION;

-- Add designated_by_type column (who designated this deliverable)
ALTER TABLE deliverables ADD COLUMN designated_by_type TEXT CHECK (designated_by_type IN ('founder', 'council', 'division_head'));

-- Add designated_by_id column (who designated this deliverable)
ALTER TABLE deliverables ADD COLUMN designated_by_id TEXT;

-- Add designated_at column (when was it designated)
ALTER TABLE deliverables ADD COLUMN designated_at TEXT;

COMMIT;

PRAGMA foreign_keys = ON;

-- Verification:
-- PRAGMA table_info(deliverables);
-- Should show designated_by_type, designated_by_id, designated_at columns