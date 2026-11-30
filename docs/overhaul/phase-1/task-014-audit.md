# Task 014 — E2E Smoke Test Suite Audit

## 1. Roadmap Reference

**Task ID:** T-014
**Title:** E2E Smoke Test Suite
**Description:** Playwright tests for: login, council, chat, approvals, runtime control
**Depends On:** T-010 (Pages Migration) — ✅ COMPLETE per Task 013 report
**Estimate:** 4h
**Phase:** Phase 1 (Proxy Architecture)

## 2. Current Implementation State

### 2.1 Existing Test Infrastructure

**Frontend Playwright Config:** `frontend/playwright.config.ts`
- Test directory: `./tests/e2e`
- Base URL: `http://localhost:5173` (Vite dev server)
- Single worker, list reporter, 60s timeout

**Existing E2E Tests:** `frontend/tests/e2e/e2e-functional.spec.ts`
- 10 tests covering dashboard, chat, theme toggle, navigation, 404 page, JS errors, AppBar, user menu
- Runs against Vite frontend on port 5173

**Next.js Dev Server:** Available via `npm run next:dev` (port 3000)
- 15 pages migrated to Next.js 15 App Router (Task 013)
- 8 API routes created with mock data
- TypeScript check: ✅ Pass
- Production build: ✅ Pass

### 2.2 Gap Analysis

| Requirement | Current State | Gap |
|-------------|---------------|-----|
| Playwright config for Next.js | Only Vite config exists | Need new config for port 3000 |
| Login flow test | Not in existing tests | Need new test |
| Council page test | Partial (chat test exists) | Need council-specific test |
| Chat page test | ✅ Exists in Vite tests | Need port to Next.js |
| Approvals page test | Not in existing tests | Need new test |
| Runtime control test | Not in existing tests | Need new test |
| Smoke test suite | No dedicated smoke suite | Need new test file |

## 3. Dependencies

- **Task 013 (Pages Migration):** ✅ Complete — all 15 pages and 8 API routes migrated
- **Next.js dev server:** Must be running on port 3000
- **Express backend:** Must be running on port 3334 (proxy architecture)
- **Playwright:** Already installed in `frontend/node_modules` but not in root

## 4. Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Playwright not in root package.json | Cannot run `npx playwright` from root | Add playwright to root devDependencies |
| Tests written for Vite (port 5173) | Won't work against Next.js (port 3000) | Create new config pointing to port 3000 |
| Mock API data may not match test expectations | Flaky tests | Use predictable mock data or seed test database |
| Express backend not running | API calls fail | Document prerequisite: Express on 3334 |

## 5. Planned Implementation Boundaries

### In Scope (Task 014)
1. Add Playwright to root package.json devDependencies
2. Create `playwright.config.ts` at root for Next.js (port 3000)
3. Create `tests/e2e/smoke.spec.ts` with 5 smoke tests:
   - Login flow
   - Council page
   - Chat page
   - Approvals page
   - Runtime control
4. Add npm scripts: `test:e2e:smoke`, `test:e2e:smoke:headed`
5. Verify all tests pass against Next.js dev server

### Out of Scope
- Full E2E regression suite (beyond smoke tests)
- Visual regression testing
- CI/CD integration
- Test database seeding (use existing mock data)
- Express backend tests

## 6. Acceptance Criteria (from Roadmap Phase 1 Gate G-1.6)

> Playwright: login → council → chat → approvals → runtime control
> All 5 flows complete without errors

### 6.1 Audit Finding — "Runtime Control" Route Does Not Exist

The roadmap names "runtime control" as a smoke test target, but **no `/runtime` page exists** in the migrated Next.js app. The 15 migrated pages (Task 013) contain no runtime control page; runtime lifecycle is exposed via the Express API (`src/api/routes/runtime.routes.ts`) and there is no corresponding frontend route.

The closest renderable page that covers runtime-adjacent settings is `/settings` (session token display). Task 014 replaces the "runtime control" smoke check with a `/settings` smoke check and documents this deviation. Creating a new runtime page would exceed Task 014 scope (Task 014 is a test task, not a page-creation task).

## 7. Revised Implementation Boundaries (post-audit)

1. Add `@playwright/test` to root `devDependencies`; `npm install`.
2. Create root `playwright.config.ts` targeting the Next.js dev server port (observed 3003; 3000 was occupied on this machine — config uses 3003 and the test honors `BASE_URL`).
3. Create `tests/e2e/smoke.spec.ts` with 5 smoke tests: login, council, chat, approvals, settings (runtime-adjacent).
4. Add npm scripts `test:e2e:smoke` and `test:e2e:smoke:headed`.
5. Run and report actual results.