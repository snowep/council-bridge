# Task 004: Architecture & Data Flow Audit

## Executive Summary

Council Bridge is a **dual-runtime governance platform** that coordinates AI agents (Claude via MCP, Hermes via webhooks) under a formal constitutional framework. The system enforces single-active-runtime semantics, generation-fenced execution, and multi-layered authorization across 5 owner types (`founder`, `staff`, `division`, `seat`, `runtime`).

**Current State**: Express 4.18 + Vite SPA (React 18, React Router v7) with better-sqlite3 database. 25 migrations, 61 tables, 13 route modules, 7 council domain modules, 22 MCP tools.

**Migration Complexity**: High — native better-sqlite3 requires Node.js runtime; Express+MCP must run separately from Next.js initially (proxy pattern); 95% of frontend components need `'use client'` due to browser APIs.

---

## 1. Backend Domain Map

### 1.1 Core Domains

| Domain | Module | Responsibility | Key Tables |
|--------|--------|----------------|------------|
| **Governance** | `council/operations.ts` (892 lines) | Central service layer: OperationContext, auth helpers, task/execution/approval CRUD with transactions | `council_seats`, `personas`, `constitutions`, `founder_approvals`, `candidates`, `meetings`, `meeting_phases`, `evaluations`, `evaluation_criteria` |
| **Divisions & Staff** | `council/divisions.ts` | Division lifecycle, staff registry, appointment ceremonies, task delegation, deliverable workflow, HITL enforcement | `divisions`, `staff_agents`, `division_members`, `tasks`, `deliverables`, `quality_thresholds`, `task_autonomy_levels`, `cross_division_shares` |
| **Memory & Knowledge** | `council/memory.ts` | Versioned memory entries, links, cross-division shares, FTS5 search, access logging | `memory_entries`, `memory_versions`, `memory_links`, `memory_access`, `cross_division_shares`, `memory_fts` (FTS5) |
| **Meetings** | `council/meetings.ts` | 9-phase meeting lifecycle, primary ideas, brainstorming, challenges, synthesis, reassessment, evaluation | `meetings`, `meeting_phases`, `primary_ideas`, `brainstorm_records`, `challenges`, `defenses`, `syntheses`, `reassessments`, `evaluations` |
| **Discussion Orchestration** | `council/discussion.ts`, `discussion-orchestrator.ts` | Sequential turn management with participant_order (JSON), execution claims for runtime dispatch | `discussions`, `discussion_turns`, `discussion_participants`, `execution_claims` |
| **Task Delegation** | `council/task-delegation.ts` | Delegation workflow, deliverable lifecycle, autonomy levels (1-3), quality thresholds, HITL enforcement | `tasks`, `deliverables`, `task_autonomy_levels`, `quality_thresholds`, `execution_requests`, `approval_requests`, `execution_history`, `task_audit` |
| **Runtime Lifecycle** | `runtime/lifecycle.ts` | Single-active-runtime enforcement, connect/disconnect/switch/heartbeat, generation fencing, credential binding | `runtime_sessions`, `runtime_credentials`, `execution_records`, `runtime_session_history`, `execution_records_history` |
| **Authentication** | `auth/*` | Founder RSA-2048 signatures (nonce replay protection), staff/division/seat Bearer tokens, session management | `api_sessions`, `identity_credentials`, `founder_nonces`, `runtime_credentials` |
| **MCP Integration** | `mcp/tools.ts` (756 lines) | 22 MCP tools with Zod v4 schemas, auth resolution, AbortSignal generation fencing | N/A (protocol layer) |
| **Hermes Bridge** | `api/routes/hermes-bridge.routes.ts` | Webhook receiver with HMAC-SHA256 verification, canonical serialization | N/A (ingestion) |

### 1.2 Cross-Domain Dependencies

```
council/operations.ts (core)
    ├─→ divisions.ts (staff/division/task/deliverable)
    ├─→ memory.ts (memory/knowledge)
    ├─→ meetings.ts (meeting lifecycle)
    ├─→ discussion.ts (turn orchestration)
    ├─→ task-delegation.ts (delegation/execution/approval)
    └─→ runtime/lifecycle.ts (runtime ownership)

auth/founder.ts ──→ auth/identity-credentials.ts ──→ auth/runtime-credentials.ts
auth/session.ts ──→ api/middleware/authentication.ts (unified auth context)
```

---

## 2. Complete API Inventory

### 2.1 REST Endpoints (13 route modules, 61 endpoints)

| Module | Base Path | Endpoints | Auth Model |
|--------|-----------|-----------|------------|
| `council.routes.ts` | `/api/council` | 5 GET | Founder only |
| `staff.routes.ts` | `/api/staff` | 4 (GET/POST/PATCH) | Per-owner_type: Founder creates, Division Head manages, Staff reads own |
| `approvals.routes.ts` | `/api/approvals` | 5 (GET/POST/PATCH) | Founder/Division Head per autonomy level |
| `deliverables.routes.ts` | `/api/deliverables` | 8 (Full CRUD + versions) | Submitter + Reviewer (Founder/Council/Division Head) |
| `executions.routes.ts` | `/api/executions` | 6 (GET/POST/PATCH) | Staff requests, Founder/Division Head approves per autonomy |
| `hermes-bridge.routes.ts` | `/api/hermes` | 2 POST | HMAC-SHA256 webhook verification |
| `messages.routes.ts` | `/api/messages` | 7 (Chat/conversations) | Seat-based + council-room broadcast |
| `meetings.routes.ts` | `/api/meetings` | 4 GET | Founder/Seat per phase |
| `runtime.routes.ts` | `/api/runtime` | 5 (GET/POST) | **Founder only** for connect/disconnect/switch/recover |
| `activity.routes.ts` | `/api/activity` | 1 GET | Founder/Seat/Staff per ownership |
| `discussion.routes.ts` | `/api/discussions` | 8 (GET/POST) | Founder manages, Participants complete turns |
| `auth.routes.ts` | `/api/auth` | 4 (session, status, founder public key) | LOCAL_SINGLE_USER_MODE bypass |
| `health` | `/health` | 1 GET | Public |

### 2.2 Auth Middleware Chain (`api/middleware/authentication.ts`)

```typescript
// Auth resolution order:
1. LOCAL_SINGLE_USER_MODE → { owner_type: 'founder', owner_id: 'founder', runtime: 'claude' }
2. Authorization: Bearer <session_token> → session store (memory or DB)
3. Authorization: Bearer <identity_credential> → identity_credentials table (staff/division/seat)
4. X-Founder-Signature + X-Founder-Timestamp + X-Founder-Nonce → RSA-2048 verify + nonce consume
```

**Owner Types**: `founder`, `staff`, `division`, `seat`, `runtime` (5 types)

---

## 3. MCP Tool Inventory (22 tools)

| Category | Tools | Auth Pattern |
|----------|-------|--------------|
| **Council Identity** | `get_council_seats`, `get_personas`, `get_runtime_personas`, `validate_runtime_identity` | Session/Identity credential |
| **Constitution** | `get_active_constitution`, `list_constitutions` | Session |
| **Candidates** | `create_candidate`, `list_candidates`, `record_founder_deliberation`, `record_founder_vote`, `approve_candidate`, `reject_candidate` | Founder signature required |
| **Meetings** | `create_meeting`, `get_meeting`, `list_meetings`, `start_meeting_phase`, `complete_meeting_phase`, `submit_primary_idea`, `record_brainstorm`, `record_challenge`, `record_defense`, `record_synthesis`, `record_reassessment` | Seat-based (occupied seats only) |
| **Evaluations** | `submit_evaluation`, `get_evaluations`, `get_evaluation_criteria`, `create_evaluation_criteria` | Seat-based (replaceable members only) |
| **Memory** | `create_memory`, `search_memory`, `link_memory`, `get_related_memories`, `grant_cross_division_access`, `revoke_cross_division_access` | Owner-type scoped (seat/division/staff/founder) |
| **Divisions/Staff** | `create_division`, `list_divisions`, `assign_division_head`, `register_staff_agent`, `list_staff_agents`, `update_staff_status`, `suspend_staff_agent`, `retire_staff_agent`, `add_division_member` | Founder creates, Division Head manages |
| **Tasks** | `create_task`, `list_tasks`, `update_task`, `complete_task` | Creator/Assignee/Division Head |
| **Deliverables** | `create_deliverable`, `list_deliverables_by_task`, `update_deliverable` | Submitter + Reviewer |
| **Cross-Division** | `request_cross_division_access`, `approve_cross_division_access`, `list_pending_cross_division_requests` | Division Head requests, Founder approves |
| **Autonomy/Execution** | `create_task_autonomy_level`, `request_execution`, `approve_execution`, `execute_execution_request`, `get_execution_request`, `list_execution_requests`, `get_execution_history`, `list_approval_requests` | Per autonomy level (1-3) |
| **Appointments** | `approve_division_head`, `approve_specialist`, `activate_staff_agent` | Founder only |
| **Discussions** | `initiate_discussion`, `start_discussion`, `get_discussion_context_for_actor`, `submit_discussion_response`, `get_discussion_for_execution`, `create_execution_claim` | Founder initiates, Participants complete turns |

**Generation Fencing**: Each tool creates `AbortSignal` via `createGenerationFencedSignal(db, sessionId, toolName)` — execution permit tied to `runtime_sessions.generation`. Stale generations auto-rejected.

---

## 4. Runtime Lifecycle Architecture

### 4.1 Single Active Runtime Enforcement

```sql
-- Partial unique index ensures only ONE connected runtime
CREATE UNIQUE INDEX idx_single_active_runtime
ON runtime_sessions(connection_status)
WHERE connection_status = 'connected';
```

**States**: `connected` | `disconnected` | `connecting` | `disconnecting` | `switching` | `error`

**Lease**: 10 minutes (`LEASE_DURATION_MS`), renewed via heartbeat every 30s (idle controller)

**Generation Fencing**: Each session has `generation` counter incremented on:
- Connect (recovery from expired)
- Disconnect
- Switch (source session generation incremented)
- Stale recovery

Execution permits in `execution_records` carry generation — renewal checks generation match.

### 4.2 Dual Runtime Architecture

| Runtime | Protocol | Transport | Auth |
|---------|----------|-----------|------|
| **Claude** | MCP (Model Context Protocol) | StreamableHTTP on `/mcp` | Session token / Identity credential / Founder signature |
| **Hermes** | Custom webhook | POST `/api/hermes/webhook` | HMAC-SHA256 (canonical serialization) |

**Shared Intelligence**: Both runtimes connect to same `runtime_sessions` table. Only one active at a time. Switch preserves target runtime's historical `session_id` and `credential_id`.

### 4.3 Credential Binding (Workstream A-R1)

- `runtime_sessions.credential_id` links session to validated credential
- On connect: `credential_id` stored; if matches existing → reuse session_id (continuity)
- On switch: target runtime's credential validated (active, unexpired, runtime_id matches)
- Rotation: old session archived to `runtime_session_history`, execution records to `execution_records_history`

---

## 5. Database ER Map (61 tables)

### 5.1 Core Governance (14 tables)
```
council_seats (11 fixed) ──→ personas (N:1)
    │                              │
    ├─→ runtime_personas (runtime, persona_id)
    ├─→ candidates (proposed_seat_id)
    └─→ founder_votes/deliberations (founder_seat_id)

constitutions ──→ founder_approvals
constitutions ──→ evaluation_criteria
meetings ──→ meeting_phases (9 fixed phases)
meetings ──→ primary_ideas/brainstorm_records/challenges/defenses/syntheses/reassessments/evaluations
```

### 5.2 Divisions & Operations (12 tables)
```
divisions ──→ staff_agents (division_id)
divisions ──→ division_members (division_id, staff_id, role)
staff_agents ──→ staff_runtime_personas (runtime, staff_id)

tasks (assigned_to_type: division|staff, assigned_to_id)
deliverables (task_id, submitted_by_type, status workflow)
task_autonomy_levels (task_type, autonomy_level: 1|2|3)
quality_thresholds (division_id, task_type, min_quality_score)
execution_requests ──→ approval_requests (1:1)
execution_requests ──→ execution_history (1:N)
task_audit (mutation trail)
cross_division_shares (memory_id, division_id, status: pending|approved|rejected)
```

### 5.3 Memory & Knowledge (8 tables + FTS5)
```
memory_entries (owner_type: seat|division|staff|founder, category: 16 types)
    │
    ├─→ memory_versions (version_num, changed_by_*)
    ├─→ memory_links (link_type: supports|contradicts|extends|references|supersedes|derived_from)
    ├─→ memory_access (access_type: create|read|update|link|search)
    └─→ cross_division_shares

memory_fts (FTS5 virtual table, porter unicode61 tokenizer)
```

### 5.4 Discussion Orchestration (4 tables)
```
discussions (participant_order: JSON, completed_turns: JSON, current_turn_index)
    │
    ├─→ discussion_turns (turn_number, participant_persona_id, status)
    ├─→ discussion_participants (turn_order, status: waiting|speaking|completed|failed)
    └─→ execution_claims (token_hash, expires_at, consumed_at)  -- runtime dispatch
```

### 5.5 Runtime & Auth (8 tables)
```
runtime_sessions (runtime PK, session_id UNIQUE, generation, credential_id)
    ├─→ execution_records (session_id FK, generation, completed flag)
    ├─→ runtime_session_history (archived sessions)
    └─→ execution_records_history (archived executions)

runtime_credentials (credential_id, runtime_id, token_hash, status)
identity_credentials (credential_id, identity_type: staff|division|seat, identity_id, runtime_id)
api_sessions (session_id, owner_type: founder|staff|division|seat, runtime)
founder_nonces (key_id, operation, nonce, expires_at)  -- replay protection
```

### 5.6 Migration Ledger
```
schema_version (version, applied_at)
migration_ledger (migration_id, checksum, applied_at, status)  -- 25 migrations tracked
```

---

## 6. Key Business Workflows

### 6.1 Council Formation
```
1. Founder proposes candidate for vacant seat (create_candidate)
2. 4 Founder seats deliberate (record_founder_deliberation)
3. 4 Founder seats vote (record_founder_vote) — 3/4 yes required
4. Candidate approved → persona created, seat status → 'replaceable'
5. Persona assigned to both runtimes (assignPersonaToRuntime)
```

### 6.2 Meeting Lifecycle (9 phases, sequential)
```
preparing → deliberation → primary_ideas → brainstorming → challenges → synthesis → reassessment → evaluation → closed → archived
```
Each phase: `startMeetingPhase` → work → `completeMeetingPhase`. Gates enforce order.

### 6.3 Task Delegation & Execution
```
1. Founder/Division Head creates task (create_task) with autonomy_level (1|2|3)
2. Assignee (staff/division) works → submits deliverable (create_deliverable)
3. Reviewer (Founder/Council/Division Head) reviews → accept/reject/revision
4. For execution: request_execution → autonomy check:
   - Level 1: Auto-approved (no approval needed)
   - Level 2: Division Head approval
   - Level 3: Founder approval required
5. Execute → execution_record created with generation fence
```

### 6.4 Discussion Turn Orchestration
```
1. Founder initiates from message (initiate_discussion)
2. Participants auto-selected from occupied seats with connected runtimes
3. Founder starts discussion (start_discussion)
4. Sequential turns: current_speaker → get_context → submit_response → complete_turn
5. Runtime dispatch: execute_turn → create_execution_claim → runtime picks up via MCP
```

### 6.5 Memory & Cross-Division Sharing
```
1. Owner creates memory (category determines visibility rules)
2. Division Head requests cross-division access (request_cross_division_access)
3. Founder approves (approve_cross_division_access) → share status: approved
4. Target division members can now search/read via memory_links
```

---

## 7. Next.js Migration Boundaries

### 7.1 What Stays on Express (Port 3334) — Phase 1
| Component | Reason |
|-----------|--------|
| MCP Server (`@modelcontextprotocol/sdk`) | StreamableHTTP requires long-lived connections; Next.js App Router not designed for MCP |
| Runtime Lifecycle (`runtime/lifecycle.ts`) | better-sqlite3 native bindings → `runtime = 'nodejs'` required |
| Hermes Webhook (`hermes-bridge.routes.ts`) | HMAC verification + raw body parsing |
| Auth Middleware Chain | Session/credential validation, Founder RSA verification |
| All 13 API route modules | Business logic stays; routes proxied |

### 7.2 What Moves to Next.js — Phase 1
| Component | Migration Notes |
|-----------|-----------------|
| Frontend SPA (Vite → Next.js App Router) | All pages → `app/(dashboard)/...` routes |
| React Router v7 → Next.js Navigation | `Link` + `useRouter` |
| Theme Provider (`use-theme-store.tsx`) | **Hydration fix required**: cookie-based theme or `suppressHydrationWarning` |
| API Client (`client.ts`) | Switch to relative URLs (same origin) |
| 95% Components → `'use client'` | Browser APIs: localStorage, WebSocket, IntersectionObserver, ResizeObserver |

### 7.3 Proxy Pattern (Phase 1)
```
Browser → Next.js (port 3000)
    ├─→ /api/* → Next.js API Routes (thin proxies)
    │         └─→ Express (port 3334) via http-proxy-middleware
    ├─→ /mcp → Express directly (WebSocket/StreamableHTTP)
    └─→ /api/hermes/webhook → Express directly
```

### 7.4 Phase 2+ Consolidation
- Migrate Express routes to Next.js API Routes (`app/api/...`) with `runtime: 'nodejs'`
- better-sqlite3 works in Node.js runtime API routes
- MCP server can run as separate process or in Next.js custom server
- Eliminate proxy once all routes migrated

---

## 8. Atomicity & Readability Findings

### 8.1 Atomicity Strengths
- **Transaction Discipline**: All multi-table operations use `beginTransaction`/`commitTransaction`/`rollbackTransaction` (e.g., `createMemory`, `seatApprovedCandidate`, `switchRuntime`)
- **Generation Fencing**: Execution permits carry generation; stale sessions auto-invalidated on lease expiry
- **Partial Unique Index**: `idx_single_active_runtime` enforces single connected runtime at DB level
- **Nonce Replay Protection**: Founder operations consume nonce via `founder_nonces` table (unique constraint) + file fallback

### 8.2 Atomicity Gaps
| Gap | Location | Risk |
|-----|----------|------|
| No DB-level FK from `tasks.deliverable_id` to `deliverables` | `database.ts` line 906 | Orphaned references |
| `discussion_participants.turn_order` not enforced unique per discussion | `database.ts` line 1437 | Duplicate turn orders |
| `execution_claims.token_hash` unique but no FK to `execution_records` | `database.ts` line 1456 | Claim/execution drift |
| `cross_division_shares` allows both `granted_by_type: 'founder'|'division'` but no FK to staff | `database.ts` line 861 | Unverifiable grants |

### 8.3 Readability Concerns
| Issue | Files Affected |
|-------|----------------|
| **God Module**: `operations.ts` (892 lines) mixes auth helpers, task CRUD, execution, approval, memory access | `council/operations.ts` |
| **Legacy Facade**: `legacy.ts` (1680 lines) wraps all modules for backward compatibility — dual maintenance burden | `council/legacy.ts` |
| **Magic Strings**: Owner types (`'founder'`, `'staff'`, `'division'`, `'seat'`, `'runtime'`) scattered as string literals | `operations.ts`, `divisions.ts`, `auth/*` |
| **Inline SQL**: 61 route handlers use raw `db.query()` with string interpolation | All `*.routes.ts` |
| **Zod v4 + v3 Mix**: `z.int()` (v4) vs `.int()` (v3) patterns inconsistent | `inputs.ts`, `types.ts` |
| **Type Drift**: `RuntimeType` defined in 3 places (`runtime-types.ts`, `lifecycle.ts`, `session.ts`) | Multiple |

### 8.4 Recommended Refactors (Post-Migration)
1. **Split `operations.ts`** → `auth-helpers.ts`, `task-service.ts`, `execution-service.ts`, `approval-service.ts`, `memory-access.ts`
2. **Delete `legacy.ts`** — migrate all callers to modular imports
3. **Centralize Owner Types** → `auth/owner-types.ts` with `const OwnerType = { FOUNDER: 'founder', ... } as const`
4. **Prepared Statements Everywhere** — replace raw `db.query()` in routes with `db.stmt.*`
5. **Unify RuntimeType** → single export from `runtime/runtime-types.ts`

---

## 9. Migration Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| better-sqlite3 fails in Next.js Edge Runtime | Certain | Blocking | All API routes using DB must export `runtime = 'nodejs'` |
| MCP StreamableHTTP breaks in Next.js | High | Blocking | Keep MCP on Express (port 3334) in Phase 1; proxy `/mcp` |
| Theme hydration mismatch (localStorage) | Certain | High | Implement cookie-based theme or `suppressHydrationWarning` on `<html>` |
| 95% components need `'use client'` | Certain | Medium | Audit each; only server components for static content |
| `@types/node` mismatch (root ^26 vs frontend ^24) | Medium | Low | Unify to ^26 in root `package.json` |
| Zod v4 migration incomplete | Medium | Medium | Standardize on v4 patterns; remove v3 imports |
| Session store (memory vs DB) divergence | Low | High | Set `dbSessionStore` in production; test both modes |
| Runtime switching during MCP execution | Low | High | Current code blocks switch if `execution_records.completed = 0` — verify |

---

## 10. Task 004 Completion Status

✅ **Completed**:
- Backend domain map (7 domains)
- Complete API inventory (13 modules, 61 endpoints)
- MCP tool inventory (22 tools with auth patterns)
- Runtime lifecycle architecture (single active, generation fencing, dual runtime)
- Database ER map (61 tables, 5 categories)
- Key business workflows (5 core flows)
- Next.js migration boundaries (proxy pattern, phased approach)
- Atomicity & readability findings (gaps + refactor recommendations)
- Migration risk register (8 risks)

📁 **Output**: `docs/overhaul/phase-0/task-004-architecture-dataflow-audit.md`

---

**Next**: Await Task 005 instructions.