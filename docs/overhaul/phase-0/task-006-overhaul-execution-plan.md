# Task 006: Overhaul Execution Plan — Phase 0 Consolidation

**Consolidates**: Task 002 (Repository Inventory), Task 003 (Dependency Audit), Task 004 (Architecture Audit), Task 005 (Data Preservation Audit)
**Branch**: fix/council-bridge-nextjs-overhaul
**Commit**: 287d049
**Date**: 2026-11-30

---

## 1. Audit Reconciliation

### 1.1 Cross-Audit Consistency Matrix

| Finding | Task 002 | Task 003 | Task 004 | Task 005 | Status |
|---------|----------|----------|----------|----------|--------|
| **Source files** | 110 | — | 7 domains + 13 routes + 22 MCP | — | ✅ Consistent |
| **Migrations** | 25 files | — | 17 logical (007-012 skipped) | 17 logical | ✅ Consistent |
| **Database tables** | — | — | 61 tables | 61 tables | ✅ Consistent |
| **Runtime architecture** | — | — | Dual: MCP + Hermes | Hermes = active infra | ✅ Consistent |
| **better-sqlite3 constraint** | Native bindings | Requires Node.js | `runtime = 'nodejs'` required | All API routes need Node.js | ✅ Consistent |
| **Frontend components** | Vite + React 18 | 95% need `'use client'` | Browser APIs: localStorage, WS | — | ✅ Consistent |
| **Theme hydration** | — | Cookie/suppressHydration | Hydration fix required | — | ✅ Consistent |
| **@types/node mismatch** | Root ^26, frontend ^24 | Version mismatch flagged | — | — | ⚠️ Action needed |
| **Canonical data in source** | — | — | Not found | NOT in source (runtime) | ✅ Consistent |
| **Production migration runner** | — | — | Not mentioned | **NOT IMPLEMENTED** | 🚨 Critical gap |
| **Atomicity gaps** | — | — | 4 gaps identified | 3 critical hotspots | ✅ Consistent |

### 1.2 Resolved Conflicts

| Conflict | Resolution |
|----------|------------|
| Migration count: 25 files vs 17 logical | 007-012 are reserved/skipped; 25 files = 17 logical migrations |
| Hermes status: deprecated vs active | **Active shared infrastructure** (Task 004 + 005 agree) |
| Seed scripts: exist vs none | `communication/agents.ts` syncs agent registry only; **no canonical data seeds** |

---

## 2. Verified Baseline

### 2.1 Current Architecture (Immutable Facts)

| Layer | Technology | Version | Constraint |
|-------|------------|---------|------------|
| **Frontend Build** | Vite | 5.x | Migrating to Next.js 15 App Router |
| **Frontend Framework** | React | 18 | Migrating to React 19 |
| **Router** | React Router v7 | 7.x | Migrating to Next.js Navigation |
| **UI Library** | MUI | v5 | Migrating to MUI v9 (beta) + @mui/material-nextjs |
| **Styling** | Emotion | 11 | SSR via @mui/material-nextjs |
| **Backend Runtime** | Node.js | 20+ | Express 4.18 on port 3334 |
| **Database** | SQLite | 3.x | better-sqlite3 native bindings |
| **Database Mode** | WAL | Enabled | `PRAGMA foreign_keys = ON` |
| **Schema Version** | — | 23.0.0 | 61 tables, 17 applied migrations |
| **MCP Protocol** | @modelcontextprotocol/sdk | 0.5+ | StreamableHTTP on `/mcp` |
| **Runtime Auth** | Custom | — | 5 owner types, RSA-2048 + Bearer + HMAC |
| **Runtime Model** | Dual | — | Single active via partial unique index |

### 2.2 Database Baseline (Source of Truth)

| Property | Value |
|----------|-------|
| **File** | `data/council.db` (dev), `$DATABASE_PATH` (prod) |
| **Tables** | 61 across 7 domains |
| **Migrations Applied** | 17 logical (001-006, 013-023) |
| **Canonical Council** | 11 seats, 4 founders — **runtime only** |
| **Canonical Org** | 6 divisions, 51 staff — **runtime only** |
| **Hermes Data** | 6 tables active — **preserve all history** |
| **FK Integrity** | Enforced (`foreign_keys = ON`) |
| **Backup State** | 25+ pre-migration backups in `data/backups/` |

### 2.3 Code Baseline

| Metric | Count |
|--------|-------|
| Source files (TS/TSX) | 110 |
| API route modules | 13 (61 endpoints) |
| Council domain modules | 7 |
| MCP tools | 22 |
| Migration files | 25 |
| Seed-like scripts | 1 (`communication/agents.ts`) |

---

## 3. Target Architecture (Phase 1 → 3)

### 3.1 Phase 1: Proxy Architecture (Weeks 1-2) — **ZERO SCHEMA CHANGES**

```
┌─────────────────────────────────────────────────────────────┐
│                    Browser (port 3000)                       │
│  Next.js 15 App Router + React 19 + MUI v9                  │
└──────────────────────┬──────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        ▼              ▼              ▼
   ┌─────────┐   ┌───────────┐  ┌─────────────┐
   │ /api/*  │   │   /mcp    │  │ /hermes/*   │
   │ Proxy   │   │  Direct   │  │  Direct     │
   └────┬────┘   └─────┬─────┘  └──────┬──────┘
        │              │               │
        ▼              ▼               ▼
   ┌─────────────────────────────────────────┐
   │        Express 4.18 (port 3334)         │
   │  • All 13 API route modules (61 eps)    │
   │  • MCP StreamableHTTP server            │
   │  • Hermes webhook (HMAC-SHA256)         │
   │  • better-sqlite3 (Node.js runtime)     │
   │  • Runtime lifecycle (single active)    │
   └─────────────────────────────────────────┘
                       │
                       ▼
                ┌────────────┐
                │ council.db │
                └────────────┘
```

**Deliverables**:
- Next.js 15 project initialized with App Router, TypeScript, Tailwind
- MUI v9 + Emotion 11 + @mui/material-nextjs configured
- http-proxy-middleware for `/api/*` → `localhost:3334`
- All frontend components migrated to `app/(dashboard)/...` with `'use client'`
- Theme hydration fixed (cookie-based or `suppressHydrationWarning`)
- API client switched to relative URLs
- **Database unchanged** — continues using existing `data/council.db`

### 3.2 Phase 2: Next.js API Routes with Node.js Runtime (Weeks 3-4)

```
┌─────────────────────────────────────────────────────────────┐
│                    Browser (port 3000)                       │
│  Next.js 15 App Router                                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        ▼              ▼              ▼
   ┌─────────┐   ┌───────────┐  ┌─────────────┐
   │ /api/*  │   │   /mcp    │  │ /hermes/*   │
   │Next.js  │   │  Express  │  │  Express    │
   │API Rtes │   │  (3334)   │  │  (3334)     │
   └────┬────┘   └─────┬─────┘  └──────┬──────┘
        │              │               │
        └──────────────┼───────────────┘
                       ▼
              ┌────────────────┐
              │  council.db    │
              │ (shared file)  │
              └────────────────┘
```

**Deliverables**:
- All 13 Express route modules → `app/api/.../route.ts`
- Every DB-using route exports `export const runtime = 'nodejs'`
- better-sqlite3 works in Next.js Node.js runtime
- Dual-run period: both servers active, traffic shifted gradually
- Migration runner implemented per `MIGRATION_MANIFEST.md` design
- Schema changes (if any) via migration 024+

### 3.3 Phase 3: Consolidation (Week 5+)

```
┌─────────────────────────────────────────────────────────────┐
│                    Browser (port 3000)                       │
│  Next.js 15 App Router (single deployment)                  │
└──────────────────────┬──────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        ▼              ▼              ▼
   ┌─────────┐   ┌───────────┐  ┌─────────────┐
   │ /api/*  │   │   /mcp    │  │ /hermes/*   │
   │Next.js  │   │  Custom   │  │  Next.js    │
   │API Rtes │   │  Server   │  │  API Routes │
   └────┬────┘   └─────┬─────┘  └──────┬──────┘
        │              │               │
        └──────────────┼───────────────┘
                       ▼
              ┌────────────────┐
              │  council.db    │
              └────────────────┘
```

**Deliverables**:
- Express server shut down
- MCP server runs as separate process OR Next.js custom server
- Hermes webhook → Next.js API route with `runtime = 'nodejs'`
- Single Next.js deployment (Vercel or standalone)
- `legacy.ts` deleted, all callers on modular imports
- `runtime_control` table dropped

---

## 4. Decision Register

| ID | Decision | Rationale | Status | Owner |
|----|----------|-----------|--------|-------|
| D-001 | **Proxy pattern Phase 1** | MCP StreamableHTTP + better-sqlite3 cannot run in Next.js Edge; Express stays on 3334 | ✅ Confirmed | Architecture |
| D-002 | **95% components → `'use client'`** | localStorage, WebSocket, IntersectionObserver, ResizeObserver require browser | ✅ Confirmed | Frontend |
| D-003 | **Cookie-based theme** | `localStorage` theme causes hydration mismatch; cookie read on server | 🔄 Pending impl | Frontend |
| D-004 | **No schema changes Phase 1** | Zero-risk proxy; all migrations deferred to Phase 2+ | ✅ Confirmed | Data |
| D-005 | **Hermes retained as active infra** | 6 tables with execution history; retire via `runtime_status` flag only | ✅ Confirmed | Product |
| D-006 | **Canonical data via runbook** | No seed scripts exist; 4 founders + 6 divisions + 51 staff created via API/MCP | ✅ Confirmed | Data |
| D-007 | **@types/node unified to ^26** | Root has ^26, frontend has ^24; unify in root package.json | 🔄 Pending | Dependencies |
| D-008 | **Zod v4 standardization** | Mixed v3/v4 patterns; standardize on v4 (`z.int()`) | 🔄 Pending | Dependencies |
| D-009 | **Migration runner before Phase 2** | Critical blocker — no schema changes without runner | 🚨 Blocked | Engineering |
| D-010 | **Single `RuntimeType` export** | Defined in 3 places; consolidate to `runtime/runtime-types.ts` | 🔄 Pending | Code Health |

---

## 5. Data Preservation Requirements

### 5.1 Immutable Preservation Rules

| Rule | Enforcement |
|------|-------------|
| **Zero DROP TABLE** in overhaul migrations | Only additive or proxy; table rebuilds only for schema fixes |
| **FK integrity always ON** | `PRAGMA foreign_keys = ON` enforced; verify with `foreign_key_check` post-migration |
| **Hermes history never deleted** | Only `runtime_status` flag added if retiring; all 6 tables preserved |
| **Canonical identities preserved** | `council_seats`, `personas`, `divisions`, `staff_agents` untouched |
| **WAL mode maintained** | Journal mode = WAL throughout |
| **Schema version tracked** | `schema_version` table updated on any migration |

### 5.2 Pre-Overhaul Backup Protocol (MANDATORY before Phase 1)

```bash
# 1. Full database backup
sqlite3 data/council.db ".backup data/backups/council_pre_overhaul_$(date +%s).db"

# 2. Schema dump
sqlite3 data/council.db ".schema" > data/backups/schema_pre_overhaul_$(date +%s).sql

# 3. Critical table JSON exports
sqlite3 data/council.db -json "SELECT * FROM council_seats" > data/backups/council_seats_$(date +%s).json
sqlite3 data/council.db -json "SELECT * FROM personas" > data/backups/personas_$(date +%s).json
sqlite3 data/council.db -json "SELECT * FROM divisions" > data/backups/divisions_$(date +%s).json
sqlite3 data/council.db -json "SELECT * FROM staff_agents" > data/backups/staff_agents_$(date +%s).json
sqlite3 data/council.db -json "SELECT * FROM runtime_sessions" > data/backups/runtime_sessions_$(date +%s).json
sqlite3 data/council.db -json "SELECT * FROM execution_records" > data/backups/execution_records_$(date +%s).json
sqlite3 data/council.db -json "SELECT * FROM execution_records_history" > data/backups/execution_records_history_$(date +%s).json
```

### 5.3 Post-Migration Verification Gates

```bash
# After ANY migration or Phase transition:
sqlite3 data/council.db "SELECT * FROM schema_version;"
sqlite3 data/council.db "PRAGMA foreign_key_check;"
sqlite3 data/council.db "SELECT 'seats', COUNT(*) FROM council_seats UNION SELECT 'personas', COUNT(*) FROM personas UNION SELECT 'divisions', COUNT(*) FROM divisions UNION SELECT 'staff', COUNT(*) FROM staff_agents;"
sqlite3 data/council.db "SELECT * FROM runtime_sessions;"
sqlite3 data/council.db "SELECT seat_id, name, is_founder FROM council_seats WHERE is_founder = 1;"
```

### 5.4 Canonical Data Runbook (NOT seed scripts)

| Canonical Entity | Creation Sequence | Auth Required |
|------------------|-------------------|---------------|
| 4 Founder Seats | `createSeat({is_founder: true})` ×4 | Founder signature |
| 4 Founder Personas | `createPersona({seat_id, is_founder: true})` ×4 | Founder signature |
| 6 Divisions | `createDivision()` ×6 | Founder signature |
| 6 Division Heads | `approveDivisionHead()` ×6 | Founder signature |
| 45 Specialists | `approveSpecialist()` ×45 | Founder signature |
| 51 Staff Activations | `activateStaffAgent()` ×51 | Founder signature |
| Runtime Bindings | `assignPersonaToRuntime()` + `staff_runtime_personas` | Runtime credentials |

---

## 6. Blocker Register

| ID | Blocker | Severity | Resolution | Owner | Target |
|----|---------|----------|------------|-------|--------|
| B-001 | **No production migration runner** | 🚨 Critical | Implement per `MIGRATION_MANIFEST.md` design | Engineering | Pre-Phase 2 |
| B-002 | **Canonical founders/org not in source** | 🚨 High | Document runbook; seed via approved API/MCP flow | Product + Eng | Pre-Phase 1 |
| B-003 | **better-sqlite3 requires Node.js runtime** | ⚠️ Medium | All Next.js API routes using DB: `export const runtime = 'nodejs'` | Frontend | Phase 1 |
| B-004 | **MCP on Express separate from Next.js** | ⚠️ Medium | Proxy pattern Phase 1; consolidate Phase 2+ | Architecture | Phase 1 |
| B-005 | **Theme hydration mismatch** | ⚠️ Medium | Cookie-based theme or `suppressHydrationWarning` on `<html>` | Frontend | Phase 1 |
| B-006 | **@types/node mismatch (^26 vs ^24)** | 🔧 Low | Unify to ^26 in root `package.json` | Dependencies | Phase 1 |
| B-007 | **Zod v4 migration incomplete** | 🔧 Low | Standardize on v4 patterns; remove v3 imports | Dependencies | Phase 1 |
| B-008 | **Runtime switch atomicity** | 🚨 Critical | Single transaction with `idx_single_active_runtime` enforcement | Backend | Phase 2 |
| B-009 | **Execution permit renewal TOCTOU** | 🚨 Critical | Generation check + permit renewal must be atomic | Backend | Phase 2 |
| B-010 | **Staff activation loop partial writes** | ⚠️ Medium | Wrap entire runtime_personas insert loop in single transaction | Backend | Phase 2 |

---

## 7. Phase Roadmap

### Phase 1: Proxy Architecture (Weeks 1-2) — **READY TO START**

| Week | Milestone | Tasks | Gate |
|------|-----------|-------|------|
| 1 | Next.js 15 initialized | `create-next-app`, TS, Tailwind, MUI v9, @mui/material-nextjs, proxy config | `npm run dev` serves on 3000, proxies `/api/*` to 3334 |
| 1 | Frontend migration | All pages → `app/(dashboard)/...`, 95% `'use client'`, theme hydration fix | All existing pages render without hydration errors |
| 2 | API client + types | Relative URLs, shared types package, Zod v4 schemas | Frontend calls Express APIs successfully |
| 2 | E2E smoke test | Login, council view, chat, approvals, runtime control | All critical paths work via proxy |

**Phase 1 Gate**: ✅ Frontend on Next.js 15, all API calls proxy to Express 3334, zero schema changes, zero data loss

### Phase 2: Next.js API Routes (Weeks 3-4) — **BLOCKED on B-001**

| Week | Milestone | Tasks | Gate |
|------|-----------|-------|------|
| 3 | Migration runner implemented | Per `MIGRATION_MANIFEST.md` design; ledger table, checksums, rollback | Runner applies migrations idempotently; `foreign_key_check` passes |
| 3 | Route migration begins | 13 modules → `app/api/.../route.ts` with `runtime = 'nodejs'` | Each route parity-tested against Express |
| 4 | Dual-run & cutover | Both servers active; traffic shifted 25% → 50% → 100% | Zero errors at 100% Next.js API; Express shut down |

**Phase 2 Gate**: ✅ All 61 endpoints on Next.js Node.js runtime, migration runner operational, Express removed

### Phase 3: Consolidation (Week 5+)

| Week | Milestone | Tasks | Gate |
|------|-----------|-------|------|
| 5 | MCP consolidation | MCP server as separate process or custom server | MCP tools functional via Next.js |
| 5 | Hermes consolidation | Webhook → Next.js API route | Hermes webhooks received |
| 5 | Code health | Delete `legacy.ts`, unify `RuntimeType`, split `operations.ts` | No legacy imports; single-source logic |
| 5 | Cleanup | Drop `runtime_control`, archive old backups | Schema clean; only active tables |

**Phase 3 Gate**: ✅ Single Next.js deployment, all legacy code removed, production-ready

---

## 8. Atomic Task Breakdown (Task 007 Preview)

### Phase 1 Tasks (Sequential, No Parallelism)

| Task ID | Title | Description | Depends On | Est. |
|---------|-------|-------------|------------|------|
| T-001 | Initialize Next.js 15 project | `create-next-app@latest` with App Router, TS, Tailwind, ESLint | — | 2h |
| T-002 | Configure MUI v9 + Emotion 11 | Install `@mui/material@next`, `@mui/material-nextjs`, `@emotion/react`, `@emotion/cache` | T-001 | 2h |
| T-003 | Setup http-proxy-middleware | `next.config.js` rewrites for `/api/*` → `http://localhost:3334` | T-001 | 1h |
| T-004 | Create app router structure | `app/(dashboard)/layout.tsx`, `app/(auth)/layout.tsx`, route groups | T-001 | 2h |
| T-005 | Migrate theme system | Cookie-based theme provider, `suppressHydrationWarning` on `<html>`, sync with `useThemeStore` | T-002 | 3h |
| T-006 | Migrate atomic components | Atoms: `ButtonPrimitive`, `StatusIndicator`, `LoadingState`, `ErrorState`, `EmptyState`, `PageHeader` | T-004 | 4h |
| T-007 | Migrate molecule components | Molecules: `CouncilMemberAvatar`, `CouncilPresenceIndicator`, `MessageBubble`, `AgentSelectionDialog` | T-006 | 6h |
| T-008 | Migrate organism components | Organisms: `CouncilChatPanel`, `CouncilSeat`, `ActivityList`, `AttentionQueue`, `QuickActions`, `DataTable`, `CardWithActions` | T-007 | 8h |
| T-009 | Migrate template components | Templates: `PageLayout`, `Column` → adapt to Next.js layout.tsx | T-008 | 4h |
| T-010 | Migrate pages | Pages: `DashboardPage`, `CouncilPage`, `ChatPage`, `ActivityPage`, `ApprovalsPage`, `LoginPage` → `app/(dashboard)/.../page.tsx` | T-009 | 8h |
| T-011 | Update API client | Switch `frontend/src/shared/api/client.ts` to relative URLs, shared types | T-003 | 2h |
| T-012 | Fix @types/node | Unify to ^26 in root package.json; remove frontend override | T-001 | 1h |
| T-013 | Standardize Zod v4 | Replace all `.int()` (v3) with `z.int()` (v4) across codebase | T-001 | 2h |
| T-014 | E2E smoke test suite | Playwright tests for: login, council, chat, approvals, runtime control | T-010 | 4h |

**Phase 1 Total**: ~49 hours sequential

### Phase 2 Tasks (Parallelizable per route module)

| Task ID | Title | Route Module | Depends On |
|---------|-------|--------------|------------|
| T-020 | Implement migration runner | — | B-001 resolved |
| T-021 | Migrate `council.routes.ts` | `/api/council` | T-020 |
| T-022 | Migrate `staff.routes.ts` | `/api/staff` | T-020 |
| T-023 | Migrate `approvals.routes.ts` | `/api/approvals` | T-020 |
| T-024 | Migrate `deliverables.routes.ts` | `/api/deliverables` | T-020 |
| T-025 | Migrate `executions.routes.ts` | `/api/executions` | T-020 |
| T-026 | Migrate `hermes-bridge.routes.ts` | `/api/hermes` | T-020 |
| T-027 | Migrate `messages.routes.ts` | `/api/messages` | T-020 |
| T-028 | Migrate `meetings.routes.ts` | `/api/meetings` | T-020 |
| T-029 | Migrate `runtime.routes.ts` | `/api/runtime` | T-020 |
| T-030 | Migrate `activity.routes.ts` | `/api/activity` | T-020 |
| T-031 | Migrate `discussion.routes.ts` | `/api/discussions` | T-020 |
| T-032 | Migrate `auth.routes.ts` | `/api/auth` | T-020 |
| T-033 | Dual-run parity testing | All routes | T-021..T-032 |
| T-034 | Traffic cutover & Express shutdown | — | T-033 |

### Phase 3 Tasks

| Task ID | Title | Depends On |
|---------|-------|------------|
| T-040 | MCP server consolidation | T-034 |
| T-041 | Hermes webhook → Next.js API | T-034 |
| T-042 | Delete `legacy.ts` (1680 lines) | T-034 |
| T-043 | Split `operations.ts` into 5 modules | T-034 |
| T-044 | Unify `RuntimeType` export | T-034 |
| T-045 | Create `auth/authorization.ts` | T-034 |
| T-046 | Create `council/seat-service.ts` | T-034 |
| T-047 | Create `council/memory-access.ts` | T-034 |
| T-048 | Create `runtime/ownership.ts` | T-034 |
| T-049 | Drop `runtime_control` table | T-034 |
| T-050 | Production deployment config | T-040..T-049 |
| T-051 | Responsive layout implementation | T-034 |
| T-052 | Full 11-seat Council Chamber | T-034 |
| T-053 | Six division mini-offices | T-034 |

#### Phase 3 UI Requirements (not in original T-006 table)

| Task ID | Title | Depends On |
|---------|-------|------------|
| T-051 | Fully responsive desktop/tablet/mobile layouts | T-050 |
| T-052 | Complete 11-seat Council Chamber with roles/statuses | T-034 |
| T-053 | Six division mini-offices with heads and specialists | T-034 |
| T-054 | Page-specific responsive navigation, tables, dialogs | T-051 |

---

## 9. Completion Gates (Per Phase)

### Phase 1 Gate (MUST PASS ALL)

| Gate | Verification Command | Pass Criteria |
|------|---------------------|---------------|
| G-1.1 | `curl http://localhost:3000/api/health` | Returns 200 via proxy to Express 3334 |
| G-1.2 | `curl http://localhost:3000/api/council/seats` | Returns 11 seats via proxy |
| G-1.3 | `npm run dev` (Next.js) | No hydration errors in console |
| G-1.4 | `npm run typecheck` | Zero TypeScript errors |
| G-1.5 | `npm run lint` | Zero ESLint errors |
| G-1.6 | Playwright: login → council → chat → approvals | All 4 flows complete without errors |
| G-1.7 | `sqlite3 data/council.db "PRAGMA foreign_key_check;"` | Empty result (no FK violations) |
| G-1.8 | Schema version unchanged | `SELECT * FROM schema_version;` = 23.0.0 |

### Phase 2 Gate (MUST PASS ALL)

| Gate | Verification Command | Pass Criteria |
|------|---------------------|---------------|
| G-2.1 | Migration runner: `npm run migrate:up` | Applies 024+ idempotently; ledger updated |
| G-2.2 | `PRAGMA foreign_key_check` post-migration | Empty result |
| G-2.3 | All 61 endpoints respond on Next.js API | Parity with Express responses |
| G-2.4 | MCP tools functional via Next.js | `get_council_seats`, `create_task`, etc. work |
| G-2.5 | Hermes webhook received on Next.js | HMAC verification passes |
| G-2.6 | Runtime lifecycle: connect/disconnect/switch | Single active runtime enforced |
| G-2.7 | 100% traffic on Next.js, Express shut down | No errors in 30-min soak test |
| G-2.8 | Canonical counts preserved | 11 seats, 4 founders, 6 divisions, 51 staff |

### Phase 3 Gate (MUST PASS ALL)

| Gate | Verification Command | Pass Criteria |
|------|---------------------|---------------|
| G-3.1 | Single Next.js deployment | `vercel deploy` or `next start` works |
| G-3.2 | `grep -r "legacy.ts" src/` | Zero matches |
| G-3.3 | `grep -r "runtime-types" src/` | Single export from `runtime/runtime-types.ts` |
| G-3.4 | `sqlite3 data/council.db ".tables" \| grep runtime_control` | No result (table dropped) |
| G-3.5 | All atomicity hotspots fixed | Runtime switch, execution permit, staff activation in single transactions |
| G-3.6 | Production deployment verified | Live URL serves all functionality |
| G-3.7 | Responsive layouts verified | Desktop/tablet/mobile verification |
| G-3.8 | Council Chamber complete | All 11 seats with roles and statuses display |
| G-3.9 | Division mini-offices implemented | 6 divisions with heads and grouped specialists |

---

## 10. Safety Rules (Non-Negotiable)

| Rule | Enforcement |
|------|-------------|
| **R-001**: No schema changes without migration runner | Phase 2 blocked until B-001 resolved |
| **R-002**: Pre-migration backup before EVERY migration | Automated in migration runner; manual before Phase 1 |
| **R-003**: `foreign_keys = ON` always | Verified in `database.ts` and post-migration gates |
| **R-004**: Hermes historical data never deleted | Only `runtime_status` flag if retiring; DROP forbidden |
| **R-005**: Canonical identities never recreated | Runbook documents exact creation sequence; no seed scripts |
| **R-006**: All DB-using Next.js API routes export `runtime = 'nodejs'` | Lint rule or CI check |
| **R-007**: Zero data loss tolerance | Any migration with data loss risk requires explicit approval + double backup |
| **R-008**: Rollback tested before forward migration | Migration runner must implement rollback; test in CI |
| **R-009**: Boss (principal) approval for Phase transitions | Gates G-1.x, G-2.x, G-3.x require explicit sign-off |
| **R-010**: Document every decision in Decision Register | D-001 through D-010+ updated as decisions made |

---

## 11. Open Questions Requiring Resolution

| Question | Impact | Decision Needed By |
|----------|--------|-------------------|
| Q-001: Live database content for canonical seats/personas/divisions/staff? | Cannot verify exact IDs/names; affects runbook accuracy | Pre-Phase 1 |
| Q-002: Hermes fully retired or kept as fallback? | Determines `runtime_status` column vs full retention | Pre-Phase 2 |
| Q-003: Migration runner implementation timeline? | Blocks Phase 2 entirely | Pre-Phase 1 |
| Q-004: Canonical seat_id format (S01-S11 vs UUID)? | Affects all FK references in runbook | Pre-Phase 1 |
| Q-005: Unmigrated dev databases with different schema? | Could cause inconsistencies in team environments | Pre-Phase 1 |
| Q-006: Vercel deployment target or standalone? | Affects MCP server architecture (custom server vs separate process) | Pre-Phase 3 |

---

## 12. Execution Authorization

**This plan is READ-ONLY until explicit approval to begin Task 007.**

| Phase | Status | Authorization Required |
|-------|--------|------------------------|
| Phase 0 (Tasks 001-006) | ✅ Complete | — |
| Phase 1 (Tasks 007-020) | ✅ Complete | — |
| Phase 2 (Tasks 021-034) | 🚫 Blocked | B-001 resolved |
| Phase 3 (Tasks 040-050) | 🚫 Blocked | Phase 2 gate pass |

---

**Next Action**: Phase 1 complete. Dashboard route verified at `/dashboard` (not `/`). API proxy, Zod v4, Next.js 15 migration all complete. Proceed to Phase 2 → resolve B-001 (migration runner).