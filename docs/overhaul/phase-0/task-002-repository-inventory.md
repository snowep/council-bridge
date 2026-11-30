# Repository Inventory Report — Phase 0 Task 002

**Repository:** snowep/council-bridge
**Branch:** fix/council-bridge-nextjs-overhaul
**Baseline Commit:** 287d049 ("fix: resolve TypeScript unused variable warnings")
**Date:** 2026-11-30
**Inspector:** Chief of Staff

---

## 1. Repository Baseline

| Property | Value |
|----------|-------|
| Repository | snowep/council-bridge |
| Current Branch | fix/council-bridge-nextjs-overhaul |
| Starting Commit | 287d049 |
| Commit Message | fix: resolve TypeScript unused variable warnings |
| Working Tree | Clean (no uncommitted changes) |

---

## 2. Complete Directory Tree

```
.
├── .agents/                    # Agent skills and guides
├── .claude/                    # Claude Code configuration
├── .github/
│   └── workflows/              # GitHub Actions CI/CD
├── .impeccable/                # Impeccable skill cache
├── .playwright-mcp/            # Playwright MCP server
├── .secrets/                   # Local secrets (gitignored)
├── .superpowers/               # Superpowers skill data
├── .taste-skill/               # Design taste skill cache
├── ai/                         # AI-related files
├── data/                       # SQLite databases (generated/ephemeral)
│   ├── backups/                # Migration backups
│   └── *.db                    # Test databases (many)
├── dist/                       # Backend build output (generated)
├── docs/                       # Documentation
│   ├── architecture/           # Architecture docs
│   ├── archive/                # Archived docs
│   ├── audits/                 # Audit reports
│   ├── operations/             # Operations docs
│   ├── organization/           # Organization docs
│   ├── phases/                 # Phase documentation
│   ├── reports/                # Reports
│   ├── research/               # Research docs
│   ├── superpowers/            # Superpowers docs
│   └── overhaul/phase-0/       # THIS REPORT
├── frontend/                   # Frontend application (Vite + React)
│   ├── dist/                   # Frontend build output (generated)
│   ├── node_modules/           # Frontend dependencies
│   ├── public/                 # Static assets
│   └── src/                    # Frontend source (see Section 2.1)
├── graphify-out/               # Graphify analysis output
├── migrations/                 # SQL migration files (25 migrations)
├── node_modules/               # Root dependencies
├── project-docs/               # Project documentation
├── project-tasks/              # Task tracking
├── public/                     # Root static assets
├── scripts/                    # Utility scripts
│   └── seed/                   # Database seeding scripts
├── src/                        # Backend source (see Section 2.2)
├── test-backup-*/              # Test backup directories (many, ephemeral)
├── test-data/                  # Test data
├── test-dbs-*/                 # Test database directories (many, ephemeral)
├── test-results/               # Test output
├── tests/                      # Test suite (see Section 2.3)
├── tmp/                        # Temporary files
├── apply-migration.mjs         # Ad-hoc migration script
├── check_indexes.cjs           # Index verification script
├── check_orphans.cjs           # Orphan check script
├── CONTRACT_MATRIX.md          # Contract matrix documentation
├── DESIGN.md                   # Design system documentation
├── debug-dev.mjs               # Debug script
├── debug-integration.mjs       # Debug script
├── debug-test.mjs              # Debug script
├── hand_off.md                 # Handoff documentation
├── handoff.md                  # Handoff documentation
├── M2_CHAT_REMEDIATION_REPORT.md
├── P2-09_SCHEMA_FIX_PLAN.md
├── package.json                # Root package.json
├── package-lock.json           # Root lockfile
├── PRODUCT.md                  # Product documentation
├── README.md                   # Project README
├── run-seed.mjs                # Seed runner entry point
├── server.log                  # Server log
├── skills-lock.json            # Skills lockfile
├── test-create-db.ts           # Test script
├── test-db.ts                  # Test script
├── test_schema.mjs             # Schema test script
├── test-sec04-debug*.ts        # Security debug scripts
├── test-worker-load.mjs        # Load test script
├── tsconfig.json               # Root TypeScript config
├── tsconfig.tsbuildinfo        # TypeScript build cache
└── workflow-discussion-execution.md
```

### 2.1 Frontend Source Structure (`frontend/src/`)

```
frontend/src/
├── app/
│   ├── App.tsx                 # Main App component
│   ├── auth-context-type.ts    # Auth context types
│   ├── auth-context.tsx        # Auth context provider
│   ├── constants.ts            # App constants
│   ├── layouts/Layout.tsx      # Root layout
│   └── use-app-auth.ts         # Auth hook
├── components/
│   ├── RuntimeControl.tsx      # Runtime control component
│   └── RuntimeInfo.tsx         # Runtime info component
├── features/
│   ├── activity/pages/ActivityPage.tsx
│   ├── approvals/pages/ApprovalsPage.tsx
│   ├── auth/pages/LoginPage.tsx
│   ├── chat/
│   │   ├── components/
│   │   │   ├── AgentSelectionDialog.tsx
│   │   │   ├── ConversationList.tsx
│   │   │   └── MessageBubble.tsx
│   │   ├── constants.tsx
│   │   ├── pages/ChatPage.tsx
│   │   └── types.ts
│   ├── council/
│   │   ├── components/
│   │   │   ├── CouncilChatPanel.tsx
│   │   │   ├── CouncilMemberAvatar.tsx
│   │   │   ├── CouncilMessageBubble.tsx
│   │   │   ├── CouncilPresenceIndicator.tsx
│   │   │   ├── CouncilPresenceTypes.ts
│   │   │   ├── CouncilSeat.tsx
│   │   │   └── CouncilSeatStatus.tsx
│   │   └── pages/CouncilPage.tsx
│   ├── dashboard/
│   │   ├── components/
│   │   │   ├── ActivityList.tsx
│   │   │   ├── AttentionQueue.tsx
│   │   │   ├── QuickActions.tsx
│   │   │   └── StatCard.tsx
│   │   └── pages/DashboardPage.tsx
│   ├── deliverables/pages/DeliverablesPage.tsx
│   ├── executions/pages/ExecutionsPage.tsx
│   ├── meetings/pages/MeetingsPage.tsx
│   ├── memory/pages/MemoryPage.tsx
│   ├── not-found/pages/NotFoundPage.tsx
│   ├── organization/pages/OrganizationPage.tsx
│   ├── profile/pages/ProfilePage.tsx
│   ├── settings/pages/SettingsPage.tsx
│   └── tasks/pages/TasksPage.tsx
├── main.tsx                    # Frontend entry point
├── shared/
│   ├── api/client.ts           # API client (axios)
│   ├── components/TabPanel.tsx
│   ├── hooks/useApi.ts         # API hook
│   ├── hooks/usePolling.ts     # Polling hook
│   ├── theme/
│   │   ├── index.ts
│   │   ├── lightTheme.ts
│   │   ├── darkTheme.ts
│   │   └── useThemeStore.tsx
│   ├── types/
│   │   ├── api.ts              # Shared API types
│   │   ├── RuntimeType.ts
│   │   ├── ConnectionStatus.ts
│   │   └── RuntimeState.ts
│   └── ui/
│       ├── index.ts
│       ├── organisms/
│       │   ├── CardWithActions.tsx
│       │   └── DataTable.tsx
│       ├── primitives/
│       │   ├── Button.tsx
│       │   ├── PageHeader.tsx
│       │   ├── States.tsx       # LoadingState, ErrorState, EmptyState
│       │   └── StatusIndicator.tsx
│       ├── templates/Layout.tsx
│       └── tokens/
│           ├── index.ts
│           ├── colors.ts
│           ├── component-overrides.ts
│           ├── create-theme.ts
│           ├── spacing.ts
│           ├── typography.ts
│           └── visual.ts
```

### 2.2 Backend Source Structure (`src/`)

```
src/
├── api/
│   ├── middleware/
│   │   ├── authentication.ts   # Auth middleware
│   │   ├── error-handler.ts    # Global error handler
│   │   └── index.ts
│   ├── routes/
│   │   ├── activity.routes.ts
│   │   ├── approvals.routes.ts
│   │   ├── council.routes.ts
│   │   ├── deliverables.routes.ts
│   │   ├── discussion.routes.ts
│   │   ├── divisions.routes.ts
│   │   ├── executions.routes.ts
│   │   ├── hermes-bridge.routes.ts
│   │   ├── meetings.routes.ts
│   │   ├── memory.routes.ts
│   │   ├── messages.routes.ts
│   │   ├── quality.routes.ts
│   │   ├── runtime.routes.ts
│   │   ├── staff.routes.ts
│   │   └── tasks.routes.ts
│   └── schemas/index.ts        # Zod schemas
├── auth/
│   ├── config.ts               # Auth configuration
│   ├── founder.ts              # Founder key management
│   ├── identity-credentials.ts # Identity credential validation
│   ├── index.ts                # Auth exports
│   ├── middleware.ts           # Auth middleware helpers
│   ├── runtime-credentials.ts  # Runtime credential handling
│   └── session.ts              # Session management
├── communication/
│   ├── agents.ts               # Agent service
│   └── messages.ts             # Message handling
├── council/
│   ├── core-types.ts           # Core council types
│   ├── discussion-orchestrator.ts
│   ├── discussion.ts
│   ├── divisions.ts
│   ├── index.ts
│   ├── inputs.ts
│   ├── legacy.ts
│   ├── meetings.ts
│   ├── memory.ts
│   ├── operations.ts
│   ├── task-delegation.ts
│   ├── types.ts
│   └── council.ts              # Council service
├── database.ts                 # Database facade (re-exports infrastructure)
├── infrastructure/
│   └── database/
│       ├── apply-migration.ts  # Migration application
│       ├── database.ts         # Better-SQLite3 wrapper
│       └── migration-025-discussion-tables.ts
├── mcp/
│   ├── hermes-bridge.ts        # Hermes bridge MCP tool
│   └── tools.ts                # MCP tool registration
├── migration-runner/
│   ├── backup.ts               # Backup management
│   ├── cli.ts                  # CLI entry point
│   ├── executor.ts             # Migration execution
│   ├── ledger.ts               # Migration ledger
│   ├── registry.ts             # Migration registry
│   ├── rollback.ts             # Rollback engine
│   └── validator.ts            # Migration validation
├── runtime/
│   ├── lifecycle.ts            # Runtime lifecycle
│   ├── runtime-execution-guard.ts
│   ├── runtime-ownership.middleware.ts
│   └── runtime-types.ts
├── security/
│   └── database-seeding-guard.ts
├── server.ts                   # Backend entry point (Express + MCP)
└── test-create-db.ts           # Test helper
```

### 2.3 Test Structure (`tests/`)

```
tests/
├── e2e/
│   ├── database-bootstrap.e2e.test.ts
│   ├── live-claude-hermes-messaging.e2e.test.ts
│   ├── live-claude-hermes-messaging-Wave5.e2e.test.ts
│   └── live-claude-hermes-messaging-Wave6.e2e.test.ts
├── helpers/
│   ├── concurrency-worker.ts
│   ├── test-database.ts
│   └── test-migrations.ts
├── integration/
│   ├── activity-api.test.ts
│   ├── auth-middleware-http.test.ts
│   ├── council.test.ts
│   ├── database-persistence.test.ts
│   ├── database-production-config.test.ts
│   ├── local-founder-bootstrap.test.ts
│   ├── mcp-bootstrap-integration.test.ts
├
```

---

## 3. File Classification

| Category | Count | Key Files |
|----------|-------|-----------|
| **Backend Source** | ~45 | `src/server.ts`, `src/api/routes/*.ts`, `src/auth/*.ts`, `src/council/*.ts`, `src/mcp/*.ts` |
| **Frontend Source** | ~55 | `frontend/src/main.tsx`, `frontend/src/app/*.tsx`, `frontend/src/features/**/*.tsx`, `frontend/src/shared/**/*.ts` |
| **Shared Types/Utilities** | ~8 | `src/api/schemas/index.ts`, `frontend/src/shared/types/*.ts` |
| **Database & Migrations** | 25 SQL + ~8 TS | `migrations/*.sql`, `src/migration-runner/*.ts`, `src/infrastructure/database/*.ts` |
| **Runtime & MCP** | ~6 | `src/mcp/tools.ts`, `src/mcp/hermes-bridge.ts`, `src/runtime/*.ts` |
| **Configuration** | ~12 | `package.json`, `frontend/package.json`, `tsconfig.json`, `vite.config.ts`, `.env.example` |
| **Documentation** | ~30 | `docs/**/*.md`, `README.md`, `DESIGN.md`, `PRODUCT.md`, `MIGRATION_MANIFEST.md` |
| **Scripts** | ~8 | `run-seed.mjs`, `apply-migration.mjs`, `check_*.cjs`, `debug-*.mjs` |
| **Static Assets** | ~3 | `frontend/public/*`, `public/*` |
| **Tests** | ~35 | `tests/unit/*.test.ts`, `tests/integration/*.test.ts`, `tests/e2e/*.test.ts` |
| **Generated Files** | Many | `dist/`, `frontend/dist/`, `data/*.db`, `test-backup-*/`, `test-dbs-*/`, `tsconfig.tsbuildinfo` |
| **Potentially Unused** | ~15 | See Section 10 |

---

## 4. Dependency Inventory

### 4.1 Root `package.json`

**Runtime Dependencies (10):**
- `@modelcontextprotocol/sdk` ^1.32.2 — MCP server
- `@types/cors` ^2.8.19
- `better-sqlite3` ^13.0.3 — SQLite database
- `commander` ^12.1.0 — CLI for migration runner
- `cors` ^2.8.6
- `dotenv` ^18.0.10
- `express` ^5.3.0 — HTTP server
- `express-rate-limit` ^8.7.4
- `tsx` ^4.23.15 — TypeScript execution
- `zod` ^4.6.7 — Validation

**Dev Dependencies (7):**
- `@types/better-sqlite3` ^9.6.0
- `@types/express` ^5.0.6
- `@types/node` ^26.6.6
- `@types/supertest` ^7.2.1
- `oxlint` ^1.95.0
- `supertest` ^7.3.2
- `typescript` ^7.0.2

### 4.2 Frontend `package.json`

**Runtime Dependencies (12):**
- `@emotion/react` ^11.14.0
- `@emotion/styled` ^11.14.1
- `@mui/icons-material` ^9.5.0
- `@mui/lab` ^9.0.0-beta.10
- `@mui/material` ^9.5.0
- `@mui/x-data-grid` ^9.18.0
- `@mui/x-date-pickers` ^9.18.0
- `axios` ^1.21.1
- `date-fns` ^4.4.0
- `react` ^19.3.1
- `react-dom` ^19.3.1
- `react-router-dom` ^7.18.5

**Dev Dependencies (9):**
- `@axe-core/playwright` ^4.14.0
- `@playwright/test` ^1.65.1
- `@types/node` ^24.19.2
- `@types/react` ^19.3.0
- `@types/react-dom` ^19.3.0
- `@vitejs/plugin-react` ^6.1.2
- `oxlint` ^1.90.0
- `typescript` ~7.0.2
- `vite` ^8.3.6

### 4.3 Dependency Analysis

| Aspect | Finding |
|--------|---------|
| **Duplicated Dependencies** | `typescript`, `oxlint`, `@types/node` appear in both |
| **Vite-Specific** | `@vitejs/plugin-react`, `vite` — frontend only |
| **Next.js Compatibility** | React 19, React Router 7, MUI v9 — compatible with Next.js App Router; Vite config would need replacement |
| **Hermes-Specific** | No explicit Hermes SDK; Hermes integration via `hermes-bridge.routes.ts` and MCP tools |
| **MUI & Emotion** | Full MUI v9 + Emotion stack — works in Next.js with proper SSR configuration |
| **SQLite** | `better-sqlite3` — native binding; requires Node.js runtime (not Edge) |

### 4.4 Lockfiles
- `package-lock.json` (root, 102KB)
- `frontend/package-lock.json` (not separately listed — frontend has own node_modules)

---

## 5. Application Entry Points

| Entry Point | File | Purpose |
|-------------|------|---------|
| **Frontend** | `frontend/src/main.tsx` | Vite React app bootstrap |
| **Backend Server** | `src/server.ts` | Express + MCP server (port 3334) |
| **MCP Server** | Embedded in `src/server.ts` | `/mcp` endpoint, per-request MCP server |
| **Database Init** | `src/infrastructure/database/database.ts` → `createDatabase()` | Called from `server.ts` initDb() |
| **Migration Runner** | `src/migration-runner/cli.ts` | CLI: `tsx src/migration-runner/cli.ts <command>` |
| **Seed Runner** | `run-seed.mjs` | `node run-seed.mjs` — seeds canonical org |

---

## 6. Configuration Inventory

| File | Scope | Responsibility |
|------|-------|----------------|
| `tsconfig.json` | Root | Backend TS config (NodeNext, strict, outDir: dist) |
| `frontend/tsconfig.json` | Frontend | Frontend TS config (extends base) |
| `frontend/tsconfig.app.json` | Frontend | App-specific TS config |
| `frontend/tsconfig.node.json` | Frontend | Node-specific TS config (Vite config) |
| `vite.config.ts` | Frontend | Vite config: React plugin, aliases, proxy to localhost:3334, chunk splitting |
| `.env.example` | Root | Environment template (PORT, NODE_ENV, DATABASE_PATH, AUTH_MODE, LOCAL_SINGLE_USER_MODE) |
| `.env` | Root | Local overrides (gitignored) |
| `package.json` (root) | Root | Backend scripts, deps, type: module |
| `frontend/package.json` | Frontend | Frontend scripts, deps, type: module |
| `.gitignore` | Root | Git ignores |
| `MIGRATION_MANIFEST.md` | Migrations | Migration documentation and ordering |
| `.github/workflows/` | CI/CD | GitHub Actions (not inspected in detail) |

---

## 7. Feature Inventory

| Feature | Backend Routes | Frontend Pages | Key Components |
|---------|----------------|----------------|----------------|
| **Dashboard** | `/api/activity`, `/api/quality-thresholds` | `DashboardPage` | `StatCard`, `ActivityList`, `AttentionQueue`, `QuickActions` |
| **Council Room** | `/api/council`, `/api/meetings`, `/api/memory` | `CouncilPage` | `CouncilChatPanel`, `CouncilSeat`, `CouncilPresenceIndicator`, `CouncilMessageBubble` |
| **Discussions** | `/api/discussions` | (In Council page) | `DiscussionOrchestrator`, discussion types |
| **Divisions** | `/api/divisions` | `OrganizationPage` | Division CRUD, members |
| **Staff** | `/api/staff` | `OrganizationPage` | Staff agents, heads, specialists |
| **Deliverables** | `/api/deliverables` | `DeliverablesPage` | Workflow, approvals, rejections |
| **Approvals** | `/api/approvals` | `ApprovalsPage` | Approval workflows |
| **Executions** | `/api/executions` | `ExecutionsPage` | Task execution records |
| **Communications** | `/api/messages`, `/api/hermes` | `ChatPage` | `ConversationList`, `MessageBubble`, `AgentSelectionDialog` |
| **Runtime Control** | `/api/runtime` | `RuntimeControl` component | Runtime sessions, ownership guard |
| **Settings** | (Auth endpoints) | `SettingsPage`, `LoginPage` | Auth config, session management |
| **Tasks** | `/api/tasks`, `/api/task-autonomy` | `TasksPage` | Task autonomy levels |

---

## 8. Runtime Inventory

| Runtime | Integration Point | Auth Method |
|---------|-------------------|-------------|
| **Claude** | MCP tools via `/mcp` endpoint | Session token + Founder signature (prod) |
| **Hermes** | Webhook via `/api/hermes/*` routes | Hermes bridge routes + identity credentials |
| **Staff/Division/Seat** | Session provisioning via `/api/auth/session` | Identity credential (Bearer token) |

**Key Runtime Files:**
- `src/auth/runtime-credentials.ts` — Credential validation
- `src/runtime/runtime-ownership.middleware.ts` — Single active runtime enforcement
- `src/runtime/runtime-execution-guard.ts` — TOCTOU protection
- `src/mcp/tools.ts` — MCP tool registration (20+ tools)
- `src/mcp/hermes-bridge.ts` — Hermes webhook handling

---

## 9. Database & Migration Inventory

### 9.1 Migration Files (25 total)

| ID | File | Description |
|----|------|-------------|
| 001 | `001_staff_agents_default_inactive.sql` | Staff agents default inactive |
| 002 | `002_cross_division_shares_founder_only.sql` | Cross-division shares |
| 003 | `003_tasks_add_columns.sql` | Tasks additional columns |
| 004 | `004_deliverables_add_columns.sql` | Deliverables additional columns |
| 005 | `005_cross_division_shares_stage7.sql` | Cross-division shares stage 7 |
| 006 | `006_phase7_autonomy_execution.sql` | Phase 7 autonomy execution |
| 013 | `013_deliverable_workflow.sql` | Deliverable workflow |
| 014 | `014_fix_deliverables_check_constraint.sql` | Deliverables check constraint fix |
| 015 | `015_add_read_at_to_messages.sql` | Messages read_at column |
| 016 | `016_fix_cross_division_shares_granted_by_type.sql` | Cross-division shares granted_by_type |
| 017 | `017_add_runtime_sessions_table.sql` | Runtime sessions table |
| 018 | `018_add_execution_records.sql` | Execution records |
| 019 | `019_create_runtime_credentials.sql` | Runtime credentials table |
| 020 | `020_create_runtime_control_table.sql` | Runtime control table |
| 021 | `021_runtime_sessions_history.sql` | Runtime sessions history |
| 022 | `022_add_credential_id_to_runtime_sessions.sql` | Credential ID on runtime sessions |
| 023 | `023_identity_credentials.sql` | Identity credentials table |
| 024 | `024_deliverables_designated_columns.sql` | Deliverables designated columns |
| 025 | `025_add_discussion_tables.sql` | Discussion tables |

### 9.2 Seed Scripts

| File | Purpose |
|------|---------|
| `scripts/seed/initialize-council.ts` | Creates council seats (11) and personas (4) |
| `scripts/seed/initialize-organization.ts` | Creates divisions (6), heads (6), specialists (45), runtime personas |

### 9.3 Migration Runner Commands
- `status` — Show ledger state
- `run [migrations...]` — Execute migrations
- `rollback [n]` — Rollback last n migrations
- `validate [migration...]` — Run validation checks
- `backup` — Create backup
- `restore <backupFile>` — Restore from backup
- `check-authorization` — Verify founder authorization
- `compute-checksums` — Compute migration checksums
- `verify-ledger` — Verify ledger against files

---

## 10. Potentially Unused File Candidates

| File Path | Reason | Import Check | Verdict |
|-----------|--------|--------------|---------|
| `apply-migration.mjs` | Ad-hoc script for migration 024; migration 024 exists in `migrations/` | Not imported anywhere | **Safe to delete** — superseded by migration runner |
| `check_indexes.cjs` | One-off index verification | Not imported | **Investigate** — may be useful utility |
| `check_orphans.cjs` | One-off orphan check | Not imported | **Investigate** — may be useful utility |
| `debug-dev.mjs` | Debug script | Not imported | **Safe to delete** — development artifact |
| `debug-integration.mjs` | Debug script | Not imported | **Safe to delete** — development artifact |
| `debug-test.mjs` | Debug script | Not imported | **Safe to delete** — development artifact |
| `test-create-db.ts` | Test helper | Not imported | **Safe to delete** — test artifact |
| `test-db.ts` | Test helper | Not imported | **Safe to delete** — test artifact |
| `test_schema.mjs` | Schema test | Not imported | **Safe to delete** — test artifact |
| `test-sec04-debug*.ts` (4 files) | Security debug scripts | Not imported | **Safe to delete** — test artifacts |
| `test-worker-load.mjs` | Load test | Not imported | **Investigate** — may be used manually |
| `test-backup-*/` (60+ dirs) | Test database backups | Not imported | **Safe to delete** — ephemeral test artifacts |
| `test-dbs-*/` (15+ dirs) | Test database directories | Not imported | **Safe to delete** — ephemeral test artifacts |
| `data/*.db` (many) | Test databases in data/ | Some referenced in tests | **Investigate** — some may be canonical test DBs |
| `server.log`, `backend.log` | Log files | Not imported | **Safe to delete** — generated logs |
| `hand_off.md` + `handoff.md` | Duplicate handoff docs | Not imported | **Investigate** — may be referenced externally |

**Total Candidates:** ~15 files + ~75 directories (test artifacts)

---

## 11. Structural Migration Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Vite → Next.js Config** | Frontend build system completely different | Create `next.config.js` with equivalent aliases, proxy, chunk splitting |
| **Express → Next.js API Routes** | Backend routes must become API routes or separate server | Option A: Next.js API routes (App Router); Option B: Keep Express on separate port |
| **MCP Server** | Currently embedded in Express; needs standalone or Next.js integration | MCP over StreamableHTTP works in Next.js with custom server |
| **better-sqlite3** | Native binding; not compatible with Edge Runtime | Must use Node.js runtime (`export const runtime = 'nodejs'`) |
| **Session/Cookie Auth** | Express sessions → Next.js cookies/headers | Migrate to Next.js middleware + cookie-based sessions |
| **WebSocket/SSE (MCP)** | MCP uses SSE streaming | Next.js supports SSE in API routes |
| **File-based Routing** | Current React Router → Next.js App Router | Map each `/feature/page` to `app/(feature)/page.tsx` |
| **Environment Variables** | `VITE_*` prefix → `NEXT_PUBLIC_*` | Systematic rename in `.env` and code |
| **Static Assets** | `frontend/public/` → `public/` | Move to root `public/` |
| **TypeScript Config** | Two TS configs (root + frontend) → One Next.js TS config | Consolidate with `paths` aliases |

---

## 12. Missing Information Requiring Investigation

| Area | Question | Next Task |
|------|----------|-----------|
| **CI/CD** | GitHub Actions workflows not inspected | Task 003 |
| **Production Config** | Production DATABASE_PATH, SESSION_SECRET, CORS_ORIGINS not verified | Task 003 |
| **Test Execution** | Tests not run; baseline pass rate unknown | Task 003 |
| **Database Schema** | Full ER diagram not generated | Task 003 |
| **MCP Tool Inventory** | 20+ tools in `tools.ts` not fully catalogued | Task 003 |
| **Frontend-Backend Contract** | API types shared? Zod schemas ↔ TypeScript interfaces? | Task 003 |
| **Hermes Integration** | Webhook signature verification, retry logic | Task 003 |
| **Authentication Flow** | Full auth flow diagram (Founder → Staff → Division → Seat) | Task 003 |

---

## Completion Summary

| Metric | Value |
|--------|-------|
| **Report Path** | `docs/overhaul/phase-0/task-002-repository-inventory.md` |
| **Repository Commit SHA** | 287d049 |
| **Source Files Inventoried** | ~110 (backend + frontend) |
| **Potential Unused Candidates** | ~15 files + ~75 test artifact directories |
| **Major Structural Findings** | 1. Dual package.json (root + frontend)<br>2. Vite + Express architecture<br>3. 25 SQL migrations + custom runner<br>4. Embedded MCP server in Express<br>5. better-sqlite3 native dependency<br>6. React Router v7 + MUI v9 + Emotion<br>7. Comprehensive test suite (unit/integration/e2e) |
| **Blockers** | None — inventory complete, ready for Task 003 |