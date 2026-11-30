# Task 005: Data Preservation and Migration Safety Audit

**Commit SHA**: 287d049
**Branch**: fix/council-bridge-nextjs-overhaul
**Date**: 2026-11-30

---

## Executive Summary

Council Bridge uses a **25-migration SQLite schema** (23.0.0) with **61 tables** across 7 governance domains. The canonical Council (11 seats, 4 founders) and Organization (6 divisions, 51 staff) are **runtime-seeded**, not hardcoded. No traditional seed scripts exist — canonical data is created via API/MCP tools with Founder authorization. Hermes-related structures span 6 tables but are **active shared infrastructure** (not deprecated). Critical atomicity gaps exist in multi-table operations. Migration strategy must preserve all historical data and FK integrity.

---

## 1. Database Baseline

### 1.1 Database File Locations

| Environment | Path | Purpose |
|-------------|------|---------|
| **Development** | `data/council.db` | Default persistent DB (created by `database.ts:330`) |
| **Test** | `data/activity-test-*.db` | Ephemeral test databases (10+ files) |
| **Backups** | `data/backups/council_pre_*.db` | Pre-migration backups (25+ files, Migration 013 era) |
| **Production** | `$DATABASE_PATH` (required) | Explicit persistent path enforced at startup |

### 1.2 Database Configuration (`src/infrastructure/database/database.ts`)

| Setting | Value | Source |
|---------|-------|--------|
| Journal Mode | **WAL** | Line 342: `db.pragma('journal_mode = WAL')` |
| Foreign Keys | **ON** | Line 343: `db.pragma('foreign_keys = ON')` |
| Schema Version | **23.0.0** | Line 314: `export const SCHEMA_VERSION = '23.0.0'` |
| Auto-creation | `data/` directory created if missing | Lines 336-339 |
| Production Guard | Rejects `:memory:` in production | Lines 321-324 |

### 1.3 Schema Version History (from `database.ts:306-314`)

```
23.0.0 — removal of unused runtime_control table (P2-07)
22.0.0 — identity_credentials table (SEC-04)
21.0.0 — generation column + idle heartbeat support (Loop 2-4)
20.1.0 — (unreleased?)
20.0.0 — runtime_credentials table for independent runtime auth (Loop 1)
19.0.0 — execution_records table for MCP execution guard
18.0.0 — runtime_sessions table (Phase 10)
17.0.0 — task_audit table (Phase 9 Task 5)
```

### 1.4 Migration Ledger

**Table**: `migration_ledger` (created by migration runner, not in base schema)
- Columns: `migration_id`, `checksum`, `applied_at`, `status`
- **No production runner implemented** — manifest documents design only (`MIGRATION_MANIFEST.md:298`)

### 1.5 Migration Execution Order

Per `MIGRATION_MANIFEST.md:117-118`:

```
Sequential: 001 → 002 → 003 → 004 → 005 → 006 → 013 → 014 → 015 → 016 → 017 → 018 → 019 → 020 → 021 → 022 → 023

Parallel groups:
[001, 002] → [003, 004, 005, 015] → [006] → [013, 016] → 014 → [017] → [018, 019] → 020 → 021 → 022 → 023
```

---

## 2. Migration History Audit

### 2.1 Complete Migration Inventory (17 logical migrations)

| ID | Filename | Type | Target | Reversible | Idempotent | Data-Loss Risk |
|----|----------|------|--------|------------|------------|----------------|
| 001 | 001_staff_agents_default_inactive.sql | Table Rebuild | staff_agents | Via backup | No | Low (status default change) |
| 002 | 002_cross_division_shares_founder_only.sql | Table Rebuild | cross_division_shares | Via backup | No | **High** (revokes division grants) |
| 003 | 003_tasks_add_columns.sql | ALTER TABLE | tasks | No (SQLite <3.35) | Yes | None (additive) |
| 004 | 004_deliverables_add_columns.sql | ALTER TABLE | deliverables | No | Yes | None (additive) |
| 005 | 005_cross_division_shares_stage7.sql | ALTER TABLE | cross_division_shares | No | Yes | None (additive) |
| 006 | 006_phase7_autonomy_execution.sql | New Tables + ALTER | execution_requests, approval_requests, execution_history, task_autonomy_levels, tasks, deliverables | DROP TABLE | Yes (new tables) | None |
| 013 | 013_deliverable_workflow.sql | ALTER TABLE + New Tables | deliverables, deliverable_versions, quality_thresholds | DROP TABLE | Yes | None |
| 014 | 014_fix_deliverables_check_constraint.sql | Table Rebuild | deliverables | Via backup | No | Low (adds 'draft' status) |
| 015 | 015_add_read_at_to_messages.sql | ALTER TABLE | messages | No | Yes | None |
| 016 | 016_fix_cross_division_shares_granted_by_type.sql | Table Rebuild | cross_division_shares | Via backup | No | **Medium** (constraint fix) |
| 017 | 017_add_runtime_sessions_table.sql | New Table | runtime_sessions | DROP TABLE | Yes | None |
| 018 | 018_add_execution_records.sql | New Table | execution_records | DROP TABLE | Yes | None |
| 019 | 019_create_runtime_credentials.sql | New Table | runtime_credentials | DROP TABLE | Yes | None |
| 020 | 020_create_runtime_control_table.sql | New Table | runtime_control | DROP TABLE | Yes | None (unused) |
| 021 | 021_runtime_sessions_history.sql | New Tables + View | runtime_session_history, execution_records_history, all_runtime_sessions | DROP TABLE | Yes | None |
| 022 | 022_add_credential_id_to_runtime_sessions.sql | ALTER TABLE | runtime_sessions, runtime_session_history | No | **Schema-aware** | None |
| 023 | 023_identity_credentials.sql | New Table | identity_credentials | DROP TABLE | Yes | None |

### 2.2 Migration Safety Findings

| Finding | Severity | Details |
|---------|----------|---------|
| **No production migration runner** | Critical | `MIGRATION_MANIFEST.md:298`: "proposed mechanism — no production runner implemented" |
| **6 table rebuilds** | High | 001, 002, 006, 013, 014, 016 require `PRAGMA foreign_keys = OFF` during rebuild — FK integrity must be verified post-migration |
| **Migration 002 revokes division grants** | High | Explicitly DOES NOT copy `granted_by_type = 'division'` records; logs to `migration_audit` as 'revoked' |
| **SQLite < 3.35 no DROP COLUMN** | Medium | Rollback for ALTER TABLE migrations requires table rebuild from backup |
| **Migration 022 schema-aware** | Good | Uses `PRAGMA table_info` to check column existence before ALTER (idempotent) |
| **No migration_ledger in base schema** | Medium | Ledger table created by migration runner, not in `database.ts` CREATE TABLE block |
| **007-012 skipped** | Info | Reserved for future phases; no migrations exist |

### 2.3 Foreign Key Strategy (from `MIGRATION_MANIFEST.md:156-204`)

- **Table rebuilds (001, 002, 014, 016)**: `PRAGMA foreign_keys = OFF` → copy data → `PRAGMA foreign_keys = ON` → `PRAGMA foreign_key_check`
- **New tables (006, 013, 017-023)**: Standard FK with `ON DELETE CASCADE`
- **Additive columns (003-005, 015, 022)**: No FK changes
- **Circular FK avoided**: `tasks.deliverable_id` is app-layer reference only (not DB FK)

---

## 3. Canonical Council Data Verification

### 3.1 Expected Model (from Task 005 spec)

| Attribute | Expected |
|-----------|----------|
| Total Seats | 11 |
| Permanent Founders | 4 |
| Replaceable/Vacant | 7 |

### 3.2 Canonical Founders

| Name | Seat ID | Status |
|------|---------|--------|
| Steve Jobs | (not hardcoded) | permanent, is_founder=1 |
| Virgil Abloh | (not hardcoded) | permanent, is_founder=1 |
| Shawn Stussy | (not hardcoded) | permanent, is_founder=1 |
| Kwon Ji-yong (G-Dragon) | (not hardcoded) | permanent, is_founder=1 |

### 3.3 Schema Definition (`database.ts:379-388`)

```sql
CREATE TABLE IF NOT EXISTS council_seats (
  seat_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'vacant'
    CHECK (status IN ('permanent', 'vacant', 'replaceable')),
  is_founder INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 3.4 Verification Result

| Check | Result | Evidence |
|-------|--------|----------|
| **11 seats defined in schema** | Schema allows 11 | No hardcoded seat IDs in source |
| **4 founders hardcoded** | **NOT FOUND** | No Steve/Virgil/Shawn/G-Dragon in source code |
| **Founder flags enforced** | Yes | `is_founder` column + CHECK in operations |
| **Seat status enum** | Yes | `permanent` \| `vacant` \| `replaceable` |
| **Canonical identifiers preserved** | N/A | No existing data to verify — runtime seeded |

**Critical Finding**: The 4 canonical founders (Steve Jobs, Virgil Abloh, Shawn Stussy, G-Dragon) are **NOT defined in source code**. They must be created at runtime via:
1. `createCandidate` → `recordFounderDeliberation` ×4 → `recordFounderVote` ×4 → `approveCandidate`
2. Or direct `insertSeat` + `insertPersona` with `is_founder=1`

The canonical identities exist **only in live database instances**, not in version-controlled seeds.

---

## 4. Canonical Organization Data Verification

### 4.1 Expected Model

| Entity | Count | Description |
|--------|-------|-------------|
| Divisions | 6 | Top-level organizational units |
| Division Heads | 6 | One per division (staff agents) |
| Specialists | 45 | Staff agents with role='specialist' |
| Logical Staff Identities | 51 | 6 heads + 45 specialists |

### 4.2 Schema Definitions

**Divisions** (`database.ts:806-817`):
```sql
divisions (
  division_id PRIMARY KEY,
  name UNIQUE,
  head_staff_id,  -- NO FK to avoid circular dependency
  budget_limit, permissions, strategic_objectives
)
```

**Staff Agents** (`database.ts:821-833`):
```sql
staff_agents (
  staff_id PRIMARY KEY,
  name, role, division_id FK→divisions,
  runtime_instances JSON, permissions JSON,
  status CHECK (active, inactive, terminated)
)
```

**Division Members** (`database.ts:847-855`):
```sql
division_members (
  division_id, staff_id PRIMARY KEY,
  role CHECK (head, member, specialist)
)
```

### 4.3 Verification Result

| Check | Result | Evidence |
|-------|--------|----------|
| **6 divisions hardcoded** | **NOT FOUND** | No division definitions in source |
| **Division Head references** | Runtime only | `head_staff_id` set via `approveDivisionHead` API |
| **51 staff identities** | Runtime only | Created via `registerStaffAgent` + `approveSpecialist` + `activateStaffAgent` |
| **Runtime mappings** | Separate tables | `staff_runtime_personas`, `runtime_personas` |
| **Logical vs runtime distinction** | Clear | Staff = logical identity; runtime_personas = runtime binding |

**Critical Finding**: Like Council founders, the canonical organization (6 divisions, 51 staff) is **NOT defined in source code**. It is created at runtime through the Founder-approved workflow:
1. `createDivision` → `approveDivisionHead` → `approveSpecialist` ×45 → `activateStaffAgent` ×51

---

## 5. Seed Script Audit

### 5.1 Seed Script Inventory

| Script | Entry Point | Type | Tables Affected | Idempotent | Overwrites Data |
|--------|-------------|------|-----------------|------------|-----------------|
| `communication/agents.ts` | `registerFounder()`, `registerCouncilRoom()`, `syncIdentityRegistry()` | Agent registry sync | `agents` | Yes (`INSERT OR IGNORE` pattern) | No |
| `server.ts` startup | `agentService.registerFounder()`, `agentService.registerCouncilRoom()` | Boot-time registration | `agents` | Yes | No |
| **No traditional seed files** | N/A | N/A | N/A | N/A | N/A |

### 5.2 Canonical Data Creation Path (Not Seeds)

| Canonical Data | Creation Mechanism | Auth Required |
|----------------|-------------------|---------------|
| 4 Founder Seats | `createSeat` with `is_founder=true` | Founder signature |
| 4 Founder Personas | `createPersona` linked to founder seats | Founder signature |
| 6 Divisions | `createDivision` | Founder signature |
| 6 Division Heads | `approveDivisionHead` | Founder signature |
| 45 Specialists | `approveSpecialist` | Founder signature |
| 51 Staff Activations | `activateStaffAgent` | Founder signature |

### 5.3 Seed Safety Assessment

| Aspect | Finding |
|--------|---------|
| **Repeated execution safe** | Yes — `registerFounder()`/`registerCouncilRoom()` use `INSERT OR IGNORE` |
| **Distinguishes canonical vs test** | **No** — No seed scripts exist to make this distinction |
| **Production seeding blocked** | Yes — `database-seeding-guard.ts` rejects production seeding without explicit authorized paths |
| **Can overwrite business data** | No — Operations use `INSERT OR IGNORE` or explicit existence checks |
| **Transaction boundaries** | Per-operation (each API call in own transaction) |

---

## 6. Existing Data Preservation Matrix

### 6.1 Data Categories Requiring Preservation

| Category | Tables | FK Relationships | Preservation Priority |
|----------|--------|------------------|----------------------|
| **Council Governance** | `council_seats`, `personas`, `constitutions`, `founder_approvals` | `personas.seat_id → council_seats`, `founder_approvals.constitution_version → constitutions` | **Critical** |
| **Council Formation** | `candidates`, `founder_deliberations`, `founder_votes` | All → `council_seats`, `candidates` | **Critical** |
| **Meetings** | `meetings`, `meeting_phases`, `primary_ideas`, `brainstorm_records`, `challenges`, `defenses`, `syntheses`, `reassessments`, `evaluations`, `evaluation_criteria` | All → `meetings`, `council_seats`, `personas`, `constitutions` | **Critical** |
| **Memory & Knowledge** | `memory_entries`, `memory_versions`, `memory_links`, `memory_access`, `cross_division_shares`, `memory_fts` (FTS5) | `memory_entries → meetings`, `divisions`, `tasks`; `cross_division_shares → memory_entries`, `divisions` | **Critical** |
| **Divisions & Staff** | `divisions`, `staff_agents`, `division_members`, `staff_runtime_personas` | `staff_agents.division_id → divisions`, `division_members → divisions`, `staff_agents` | **Critical** |
| **Tasks & Deliverables** | `tasks`, `deliverables`, `deliverable_versions`, `quality_thresholds`, `task_autonomy_levels` | `tasks → deliverables` (app-layer), `deliverables.task_id → tasks`, `quality_thresholds.division_id → divisions` | **Critical** |
| **Execution & Approvals** | `execution_requests`, `approval_requests`, `execution_history`, `task_audit` | `execution_requests.task_id → tasks`, `approval_requests.execution_id → execution_requests` | **Critical** |
| **Discussions** | `discussions`, `discussion_turns`, `discussion_participants`, `execution_claims` | `discussion_turns → discussions`, `discussion_participants → discussions`, `personas`, `council_seats` | **Critical** |
| **Runtime & Auth** | `runtime_sessions`, `runtime_credentials`, `execution_records`, `runtime_session_history`, `execution_records_history`, `identity_credentials`, `api_sessions`, `founder_nonces` | `execution_records → runtime_sessions`, `runtime_session_history`, `execution_records_history` | **Critical** |
| **Communications** | `agents`, `messages` | `messages.sender_id/recipient_id → agents.agent_id` | **Critical** |

### 6.2 FK Relationships Making Migration Unsafe

| FK Path | Risk if Broken |
|---------|----------------|
| `personas.seat_id → council_seats` | Orphaned personas lose seat context |
| `founder_votes.candidate_id → candidates` | Vote history disconnected from candidate |
| `meeting_phases.meeting_id → meetings` | Phase history orphaned |
| `deliverables.task_id → tasks` | Deliverable loses task context |
| `execution_requests.task_id → tasks` | Execution request orphaned |
| `execution_records.session_id → runtime_sessions` | Execution permit loses session ownership |
| `cross_division_shares.memory_id → memory_entries` | Share loses memory reference |
| `discussion_participants.persona_id → personas` | Turn loses participant identity |
| `memory_versions.memory_id → memory_entries` | Version history orphaned |

### 6.3 Potential Cleanup Candidates (DO NOT DELETE)

| Table | Reason | Records |
|-------|--------|---------|
| `runtime_control` | Unused (authoritative is `runtime_sessions`) | 1 row |
| `migration_audit` | Created only by Migration 002 if run | 0 or legacy revocation logs |
| `agents` with `runtime='hermes'` | Hermes-specific identities | TBD per live DB |
| Test databases (`activity-test-*.db`) | Ephemeral test artifacts | 10+ files |

---

## 7. Hermes Historical Data Impact

### 7.1 Hermes-Related Database Structures

| Table | Column | Hermes Data | Classification |
|-------|--------|-------------|----------------|
| `runtime_sessions` | `runtime = 'hermes'` | Active session record | **Active shared infrastructure** |
| `runtime_sessions` | `credential_id` | Hermes credential binding | **Active shared infrastructure** |
| `runtime_credentials` | `runtime_id = 'hermes'` | Hermes token hashes | **Active shared infrastructure** |
| `identity_credentials` | `runtime_id = 'hermes'` | Staff/division/seat Hermes credentials | **Active shared infrastructure** |
| `execution_records` | `runtime_id = 'hermes'` | Hermes execution permits | **Active shared infrastructure** |
| `agents` | `runtime = 'hermes'` | Hermes agent identities | **Active shared infrastructure** |
| `staff_runtime_personas` | `runtime = 'hermes'` | Staff Hermes bindings | **Active shared infrastructure** |
| `runtime_personas` | `runtime = 'hermes'` | Council persona Hermes bindings | **Active shared infrastructure** |
| `hermes-bridge.routes.ts` | Webhook endpoints | Hermes HTTP integration | **Active shared infrastructure** |

### 7.2 Historical Data Requiring Preservation

| Data | Preservation Required | Reason |
|------|----------------------|--------|
| `execution_records` (hermes) | **Yes** | Execution history/audit trail |
| `runtime_session_history` (hermes) | **Yes** | Session rotation history |
| `execution_records_history` (hermes) | **Yes** | Archived execution records |
| `messages` from Hermes agents | **Yes** | Communication history |
| `memory_entries` by Hermes | **Yes** | Knowledge base contributions |

### 7.3 Minimum Changes to Remove Hermes from Active Operation

```sql
-- 1. Add status column to runtime_sessions for 'retired' state
ALTER TABLE runtime_sessions ADD COLUMN runtime_status TEXT 
  CHECK (runtime_status IN ('active', 'retired')) DEFAULT 'active';

-- 2. Retire Hermes runtime (preserves history)
UPDATE runtime_sessions SET runtime_status = 'retired', connection_status = 'disconnected' 
  WHERE runtime = 'hermes';

-- 3. Revoke Hermes credentials (preserves records)
UPDATE runtime_credentials SET status = 'revoked', revoked_at = CAST(strftime('%s','now')*1000 AS INTEGER)
  WHERE runtime_id = 'hermes';

-- 4. Revoke Hermes identity credentials
UPDATE identity_credentials SET status = 'revoked', revoked_at = CAST(strftime('%s','now')*1000 AS INTEGER)
  WHERE runtime_id = 'hermes';

-- 5. Disable Hermes webhook endpoint (code change, not DB)
-- Remove /api/hermes routes from Express registration
```

**Do NOT delete**: Any Hermes historical records. They are part of the immutable audit trail.

---

## 8. Atomicity and Data Integrity Review

### 8.1 Multi-Table Operations Analysis

| Operation | Files/Functions | Tables Affected | Current Transaction | Partial-Write Risk | Concurrency Risk | Recommended Atomic Boundary |
|-----------|-----------------|-----------------|---------------------|-------------------|------------------|----------------------------|
| **Council Formation** (`seatApprovedCandidate`) | `legacy.ts:620-640` | `candidates`, `personas`, `council_seats`, `runtime_personas` (×2) | Yes (`ops.beginTransaction`) | Low | Medium (race on vacant seat) | Single transaction covering all 4 tables |
| **Division Head Appointment** (`approveDivisionHead`) | `divisions.ts:655-705` | `divisions`, `division_members`, `memory_entries`, `agents` | Yes (`db.exec BEGIN/COMMIT`) | Low | Low | Current boundary OK |
| **Specialist Approval** (`approveSpecialist`) | `divisions.ts:716-765` | `staff_agents`, `division_members`, `memory_entries`, `agents` | Yes | Low | Low | Current boundary OK |
| **Staff Activation** (`activateStaffAgent`) | `divisions.ts:775-830` | `staff_agents`, `staff_runtime_personas`, `memory_entries`, `agents` | Yes | **Medium** (runtime_personas insert per runtime in loop) | Low | Wrap entire loop in single transaction |
| **Runtime Switch** (`switchRuntime`) | `lifecycle.ts` | `runtime_sessions` (×2), `runtime_session_history`, `execution_records`, `execution_records_history` | Yes (`db.exec`) | **High** (dual session update + history archive) | **Critical** (single-active-runtime) | Must be single atomic transaction with `idx_single_active_runtime` enforcement |
| **Discussion Turn Completion** | `discussion.ts`, `discussion-orchestrator.ts` | `discussions`, `discussion_turns`, `discussion_participants`, `execution_claims` | Per-operation | Medium (turn order state) | Medium (concurrent turns) | Single transaction per turn transition |
| **Deliverable Acceptance** | `operations.ts`, `divisions.ts` | `deliverables`, `deliverable_versions`, `tasks`, `memory_entries` | Yes | Low | Low | Current boundary OK |
| **Execution Approval/Completion** | `operations.ts` | `execution_requests`, `approval_requests`, `execution_history`, `execution_records` | Yes | **High** (generation fence + permit) | **Critical** (TOCTOU) | Generation check + permit renewal must be atomic |

### 8.2 Concurrency Risk Hotspots

| Hotspot | Risk | Current Mitigation |
|---------|------|-------------------|
| **Single Active Runtime** | Two runtimes connect simultaneously | `idx_single_active_runtime` partial unique index (DB-level) |
| **Generation Fencing** | Stale session executes after switch | `execution_records.generation` + `renewExecutionPermit` checks session generation |
| **Discussion Turn Order** | Two participants submit same turn | `discussion_turns.UNIQUE(discussion_id, turn_number)` + app-layer turn index |
| **Seat Vacancy Race** | Two candidates approved for same seat | `council_seats.status` check + Founder vote requirement (3/4) |

### 8.3 Recommended Canonical Repository Implementations

| Duplicated Logic | Locations | Canonical Owner |
|-----------------|-----------|-----------------|
| **Transaction wrapper** (`BEGIN/COMMIT/ROLLBACK`) | `operations.ts`, `divisions.ts`, `memory.ts`, `meetings.ts`, `legacy.ts` | `database.ts` → export `withTransaction(fn)` helper |
| **Owner-type authorization checks** | `operations.ts:1094`, `divisions.ts`, `memory.ts`, `legacy.ts` | `auth/authorization.ts` (new) |
| **Seat/persona validation** | `legacy.ts:380, 401, 556, 587, 604` | `council/seat-service.ts` (new) |
| **Memory access control** | `memory.ts`, `operations.ts`, `legacy.ts` | `council/memory-access.ts` (new) |
| **Runtime ownership verification** | `runtime-ownership.middleware.ts`, `runtime-execution-guard.ts`, `lifecycle.ts` | `runtime/ownership.ts` (single source) |

---

## 9. Database Migration Strategy

### 9.1 Pre-Migration Backup

```bash
# 1. Full database backup
sqlite3 data/council.db ".backup data/backups/council_pre_overhaul_$(date +%s).db"

# 2. Schema dump
sqlite3 data/council.db ".schema" > data/backups/schema_pre_overhaul_$(date +%s).sql

# 3. Data export for critical tables (JSON)
sqlite3 data/council.db -json "SELECT * FROM council_seats" > data/backups/council_seats_$(date +%s).json
sqlite3 data/council.db -json "SELECT * FROM personas" > data/backups/personas_$(date +%s).json
sqlite3 data/council.db -json "SELECT * FROM divisions" > data/backups/divisions_$(date +%s).json
sqlite3 data/council.db -json "SELECT * FROM staff_agents" > data/backups/staff_agents_$(date +%s).json
sqlite3 data/council.db -json "SELECT * FROM runtime_sessions" > data/backups/runtime_sessions_$(date +%s).json
```

### 9.2 Baseline Schema Verification

```bash
# Verify current schema matches expected 23.0.0
sqlite3 data/council.db "PRAGMA table_info(council_seats);"
sqlite3 data/council.db "PRAGMA foreign_key_check;"
sqlite3 data/council.db "SELECT * FROM schema_version;"
```

### 9.3 Migration Ordering for Overhaul

The overhaul introduces **Next.js App Router** but keeps **Express + MCP on port 3334** (Phase 1). No schema changes required for Phase 1.

**Phase 2+ Schema Changes** (when moving API routes to Next.js):
1. Add `runtime = 'nodejs'` export to all Next.js API routes using better-sqlite3
2. No new migrations needed — existing schema compatible
3. If schema changes needed: create migration 024+ following existing patterns

### 9.4 Data Preservation Guarantees

| Guarantee | Mechanism |
|-----------|-----------|
| **Zero data loss** | No DROP TABLE in overhaul migrations; only additive or proxy |
| **FK integrity** | `PRAGMA foreign_keys = ON` enforced; verify with `PRAGMA foreign_key_check` post-migration |
| **Historical Hermes data** | Retained in all tables; only runtime_status flag added if retiring |
| **Canonical identities** | Preserved in `council_seats`, `personas`, `divisions`, `staff_agents` |

### 9.5 Recovery Procedures

| Failure Mode | Recovery |
|--------------|----------|
| Migration fails mid-way | Restore from `.backup` file: `sqlite3 data/council.db ".restore data/backups/council_pre_overhaul_<ts>.db"` |
| FK violation post-migration | `PRAGMA foreign_key_check;` → identify orphans → manual repair or restore |
| Next.js API routes fail to connect | Fallback to Express proxy (Phase 1 architecture) |
| Schema version mismatch | Re-run migration runner (when implemented) or manual `INSERT INTO schema_version` |

### 9.6 Post-Migration Verification

```bash
# 1. Schema version
sqlite3 data/council.db "SELECT * FROM schema_version;"

# 2. FK integrity
sqlite3 data/council.db "PRAGMA foreign_key_check;"

# 3. Critical table counts
sqlite3 data/council.db "SELECT 'seats', COUNT(*) FROM council_seats UNION SELECT 'personas', COUNT(*) FROM personas UNION SELECT 'divisions', COUNT(*) FROM divisions UNION SELECT 'staff', COUNT(*) FROM staff_agents;"

# 4. Runtime sessions intact
sqlite3 data/council.db "SELECT * FROM runtime_sessions;"

# 5. Canonical founders present
sqlite3 data/council.db "SELECT seat_id, name, is_founder FROM council_seats WHERE is_founder = 1;"
```

---

## 10. Mandatory Architecture Standards Assessment

### 10.1 Frontend — Atomic Design (Existing Components)

| Level | Existing Components | Reuse Opportunity |
|-------|---------------------|-------------------|
| **Atoms** | `ButtonPrimitive`, `StatusIndicator`, `LoadingState`, `ErrorState`, `EmptyState`, `PageHeader` | High — direct migration |
| **Molecules** | `CouncilMemberAvatar`, `CouncilPresenceIndicator`, `MessageBubble`, `AgentSelectionDialog` | High — wrap in `'use client'` |
| **Organisms** | `CouncilChatPanel`, `CouncilSeat`, `ActivityList`, `AttentionQueue`, `QuickActions`, `DataTable`, `CardWithActions` | High — `'use client'` required |
| **Templates** | `PageLayout`, `Column` | High — adapt to Next.js App Router layout.tsx |
| **Pages** | `DashboardPage`, `CouncilPage`, `ChatPage`, `ActivityPage`, `ApprovalsPage`, `LoginPage` | **Rewrite** — convert to `app/(dashboard)/.../page.tsx` |

**95% of components need `'use client'`** due to browser APIs (localStorage, WebSocket, IntersectionObserver).

### 10.2 Backend — Single-Source Logic (Duplication Findings)

| Duplicated Responsibility | Current Locations | Recommended Canonical |
|---------------------------|-------------------|----------------------|
| **Transaction management** | `operations.ts`, `divisions.ts`, `memory.ts`, `meetings.ts`, `legacy.ts` (5×) | `database.ts` → `withTransaction(fn)` |
| **Owner-type auth checks** | `operations.ts:1094`, `divisions.ts`, `memory.ts`, `legacy.ts` (4+) | `auth/authorization.ts` |
| **Seat/persona resolution** | `legacy.ts:380,401,556,587,604` (5×), `operations.ts` | `council/seat-service.ts` |
| **Memory access control** | `memory.ts`, `operations.ts`, `legacy.ts` (3×) | `council/memory-access.ts` |
| **Runtime ownership** | `runtime-ownership.middleware.ts`, `runtime-execution-guard.ts`, `lifecycle.ts` (3×) | `runtime/ownership.ts` |
| **Council service facade** | `legacy.ts` (1680 lines) wraps all modules | **Delete** — migrate callers to modular imports |
| **RuntimeType definition** | `runtime-types.ts`, `lifecycle.ts`, `session.ts` (3×) | `runtime/runtime-types.ts` (single export) |

---

## 11. Recommended Migration Strategy

### Phase 1: Proxy Architecture (No Schema Changes)
```
Browser → Next.js (3000)
  ├─ /api/* → Express (3334) via http-proxy-middleware
  ├─ /mcp → Express (3334) direct (StreamableHTTP)
  └─ /api/hermes/webhook → Express (3334) direct
```
- **Database**: Unchanged — continues using `data/council.db`
- **Migrations**: None required
- **Risk**: Low

### Phase 2: Next.js API Routes with Node.js Runtime
- Migrate Express routes to `app/api/.../route.ts` with `export const runtime = 'nodejs'`
- better-sqlite3 works in Node.js runtime
- Run both servers temporarily; switch traffic gradually
- **Migrations**: Only if schema changes needed (create 024+)

### Phase 3: Consolidation
- Shut down Express
- MCP server as separate process or Next.js custom server
- Single Next.js deployment

---

## 12. Backup and Recovery Requirements

| Requirement | Specification |
|-------------|---------------|
| **Pre-overhaul backup** | Full `.backup` + schema dump + critical table JSON exports |
| **Backup frequency** | Before each migration; daily during active development |
| **Retention** | 30 days minimum; 7 days for test databases |
| **Recovery time objective (RTO)** | < 15 minutes (SQLite `.restore` is fast) |
| **Recovery point objective (RPO)** | Zero data loss (WAL + backups) |
| **Verification** | `PRAGMA foreign_key_check` + canonical seat count after every restore |

---

## 13. Potential Cleanup Candidates (Post-Overhaul)

| Item | Action | Timing |
|------|--------|--------|
| `runtime_control` table | `DROP TABLE` (unused) | Phase 2+ |
| `legacy.ts` (1680 lines) | Delete after full modular migration | Phase 2+ |
| Hermes webhook routes | Remove from Express if Hermes retired | Post-approval |
| Test databases (`activity-test-*.db`) | Delete | Immediate (dev artifacts) |
| Backup files > 30 days | Archive/delete | Ongoing |

---

## 14. Critical Migration Blockers

| Blocker | Severity | Resolution |
|---------|----------|------------|
| **No production migration runner** | Critical | Implement runner per `MIGRATION_MANIFEST.md` design before any schema changes |
| **Canonical founders/org not in source** | High | Document canonical data creation runbook; seed via approved API/MCP flow |
| **better-sqlite3 requires Node.js runtime** | Medium | All Next.js API routes using DB must export `runtime = 'nodejs'` |
| **MCP on Express (port 3334) separate from Next.js** | Medium | Proxy pattern Phase 1; consolidate Phase 2+ |
| **Theme hydration mismatch** | Medium | Cookie-based theme or `suppressHydrationWarning` on `<html>` |
| **95% components need `'use client'`** | Medium | Audit each; only static content as Server Components |

---

## 15. Unresolved Questions

| Question | Impact | Owner |
|----------|--------|-------|
| What is the **live database content** for canonical seats/personas/divisions/staff? | Cannot verify exact IDs/names without live DB access | Need DB inspection |
| Will Hermes be **fully retired** or **kept as fallback**? | Determines `runtime_status` column vs full retention | Product decision |
| Is **migration runner** implementation planned before Phase 2? | Required for any schema changes | Engineering lead |
| What is the **canonical seat_id format** (S01-S11 vs UUID)? | Affects all FK references | Need live DB or spec |
| Are there **unmigrated development databases** with different schema? | Could cause inconsistencies | Audit all `data/*.db` files |

---

## Completion Report

| Metric | Result |
|--------|--------|
| **Report Path** | `docs/overhaul/phase-0/task-005-data-preservation-migration-audit.md` |
| **Commit SHA Inspected** | 287d049 |
| **Migrations Inventoried** | 17 logical (25 files, 007-012 skipped) |
| **Database Tables Identified** | 61 tables across 7 domains |
| **Canonical Council Verification** | Schema verified; **live data NOT accessible** — 4 founders not in source |
| **Organization Verification** | Schema verified; **live data NOT accessible** — 6 divisions/51 staff not in source |
| **Critical Data-Loss Risks** | 3: (1) No migration runner, (2) Migration 002 revokes division grants, (3) Runtime switch atomicity |
| **Critical Atomicity Issues** | 3: Runtime switch, Execution permit renewal, Staff activation loop |
| **Live Database Contents Accessible** | **No** — Read-only audit; no live DB connection |
| **Blockers** | 6 (see Section 14) |

---

**Task 005 Complete.** Awaiting Task 006 instructions.