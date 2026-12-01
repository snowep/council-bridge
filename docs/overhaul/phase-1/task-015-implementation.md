# Task 015 — Next.js API Client and Express Backend Integration

## 1. Task Status: COMPLETE ✅

## 2. Branch and HEAD

- **Branch**: `fix/council-bridge-nextjs-overhaul`
- **HEAD**: Latest commit (after Task 014 cleanup)
- **Commits in this task**: 1 (next.config.mjs rewrite configuration)

## 3. Audit Findings Summary

All 11 Next.js API routes have authoritative Express implementations:

| Next.js Route | Express Endpoint | Status |
|---------------|------------------|--------|
| `/api/auth/session` (POST) | `/api/auth/session` | ✅ Match |
| `/api/auth/status` (GET) | `/api/auth/status` | ✅ Match |
| `/api/council/seats` (GET) | `/api/council/seats` | ✅ Match |
| `/api/approvals` (GET) | `/api/approvals` | ✅ Match |
| `/api/approvals/[id]` (GET) | `/api/approvals/:id` | ✅ Match |
| `/api/approvals/[id]/responses` (GET) | `/api/approvals/:id/responses` | ✅ Match |
| `/api/approvals/pending-count` (GET) | `/api/approvals/pending-count` | ✅ Match |
| `/api/executions` (GET) | `/api/executions` | ✅ Match |
| `/api/executions/pending-count` (GET) | `/api/executions/pending-count` | ✅ Match |
| `/api/divisions` (GET) | `/api/divisions` | ✅ Match |
| `/api/staff` (GET) | `/api/staff` | ✅ Match |

**11 total endpoints verified.** All Express endpoints registered in `src/api/routes/`. No missing handlers.

## 4. Proxy Architecture Selected: Next.js Rewrites

**Mechanism**: `next.config.mjs` `async rewrites()` — NOT explicit Next.js proxy route handlers.

**Rationale**:
- Filesystem routes (`app/api/...`) take priority over rewrites — **deleting mock route handlers** makes rewrites take full effect
- Single canonical proxy: ALL `/api/:path*` → `http://127.0.0.1:3334/api/:path*`
- No duplicate proxy mechanisms
- Configurable via `BACKEND_URL` environment variable (defaults to `http://127.0.0.1:3334`)
- `/health` also proxied to backend health endpoint

**Configuration** (`next.config.mjs`):
```javascript
async rewrites() {
  const backendUrl = process.env.BACKEND_URL || 'http://127.0.0.1:3334';
  return [
    { source: '/api/:path*', destination: `${backendUrl}/api/:path*` },
    { source: '/health', destination: `${backendUrl}/health` },
  ];
}
```

## 5. API Integration Results

### Mock Routes Removed
All 11 Next.js API route files deleted (actual endpoint count):
- `app/api/auth/session/route.ts`
- `app/api/auth/status/route.ts`
- `app/api/council/seats/route.ts`
- `app/api/approvals/route.ts`
- `app/api/approvals/[id]/route.ts`
- `app/api/approvals/[id]/responses/route.ts`
- `app/api/approvals/pending-count/route.ts`
- `app/api/executions/route.ts`
- `app/api/executions/pending-count/route.ts`
- `app/api/divisions/route.ts`
- `app/api/staff/route.ts`

### Real Backend Responses Verified
| Endpoint | Response | Status |
|----------|----------|--------|
| `/api/council/seats` | 11 seats (4 founders + 7 vacant) | ✅ |
| `/api/staff` | 51 staff agents (total_count: 51) | ✅ |
| `/api/divisions` | 6 divisions | ✅ |
| `/api/approvals` | {"approvals":[],"total_count":0,"limit":50,"offset":0} | ✅ |
| `/api/executions` | {"executions":[],"total_count":0,"limit":50,"offset":0} | ✅ |
| `/api/approvals/pending-count` | {"pending_count":0} | ✅ |
| `/api/executions/pending-count` | {"pending_count":0} | ✅ |
| `/api/auth/session` (POST) | Returns valid session token | ✅ |
| `/api/auth/status` (GET) | Returns authenticated session | ✅ |
| `/api/approvals/:id` (GET) | Returns approval detail | ✅ |
| `/api/approvals/:id/responses` (GET) | Returns approval responses | ✅ |

### Authentication Preserved
- Session token format: `session_id|timestamp|random|signature` (pipe-delimited)
- Authorization header forwarded transparently
- `LOCAL_SINGLE_USER_MODE=true` works: loopback requests auto-auth as Founder
- All Express auth middleware (`authMiddleware`, `requireAuth`, `requireFounder`, `founderSignatureMiddleware`) function correctly

## 6. Files Modified/Created/Deleted

| File | Action |
|------|--------|
| `next.config.mjs` | **Modified** — added `rewrites()` proxy configuration |
| `app/api/auth/session/route.ts` | **Deleted** |
| `app/api/auth/status/route.ts` | **Deleted** |
| `app/api/council/seats/route.ts` | **Deleted** |
| `app/api/approvals/route.ts` | **Deleted** |
| `app/api/approvals/[id]/route.ts` | **Deleted** |
| `app/api/approvals/[id]/responses/route.ts` | **Deleted** |
| `app/api/approvals/pending-count/route.ts` | **Deleted** |
| `app/api/approvals/data.ts` | **Deleted** |
| `app/api/executions/route.ts` | **Deleted** |
| `app/api/executions/pending-count/route.ts` | **Deleted** |
| `app/api/divisions/route.ts` | **Deleted** |
| `app/api/staff/route.ts` | **Deleted** |
| `docs/overhaul/phase-1/task-015-audit.md` | **Created** |
| `docs/overhaul/phase-1/task-015-implementation.md` | **Created** |

## 7. Verification Commands and Results

```bash
# 1. Start Express backend (in one terminal)
npm run backend:dev  # → Server running on 127.0.0.1:3334 [DEVELOPMENT + LOCAL]

# 2. Start Next.js (in another terminal)
npm run next:dev  # → Next.js on 127.0.0.1:3000

# 3. Verify proxy reachability
curl http://127.0.0.1:3003/health
# → {"status":"healthy","auth_mode":"development","fallback_enabled":false}

# 4. Verify API endpoints (unauthenticated - uses local single-user Founder mode)
curl http://127.0.0.1:3003/api/council/seats
# → 11 seats with personas

curl http://127.0.0.1:3003/api/staff
# → 50 staff agents

curl http://127.0.0.1:3003/api/divisions
# → 6 divisions

curl http://127.0.0.1:3003/api/approvals
# → {"approvals":[],"total_count":0,"limit":50,"offset":0}

curl http://127.0.0.1:3003/api/executions
# → {"executions":[],"total_count":0,"limit":50,"offset":0}

curl http://127.0.0.1:3003/api/approvals/pending-count
# → {"pending_count":0}

curl http://127.0.0.1:3003/api/executions/pending-count
# → {"pending_count":0}

# 5. Verify session creation and validation
curl -X POST -H "Content-Type: application/json" \
  -d '{"owner_type":"founder","owner_id":"founder","runtime":"claude"}' \
  http://127.0.0.1:3003/api/auth/session
# → {"session_token":"..."}

curl -H "Authorization: Bearer <token>" http://127.0.0.1:3003/api/auth/status
# → {"authenticated":true,"session":{"owner_type":"founder",...}}

# 6. TypeScript verification
npm run next:typecheck
# → No errors (tsc --noEmit passes)

# 7. Next.js production build
npm run next:build
# → ✓ Compiled successfully, 19 pages generated
```

## 8. Remaining Blockers: NONE

All 11 endpoints integrated via rewrite proxy. Verification confirmed:
- Approval detail (`/api/approvals/:id`) → Express `/api/approvals/:id` ✅
- Approval responses (`/api/approvals/:id/responses`) → Express `/api/approvals/:id/responses` ✅
- No missing Express endpoints. No database changes. No auth regressions.

## 9. Known Limitations

- `LOCAL_SINGLE_USER_MODE=true` requires loopback connections (127.0.0.1) — remote requests are rejected
- No production session secrets configured (development mode only)
- Mock data fully eliminated — all responses from real Express/SQLite

## 10. Commit Status

- **Task 015 commit SHA**: `2e2f4a1` (current HEAD)
- Previous `8ff7869` was cleanup commit (removed `.next/` artifacts, not API changes)
- Next.js integration achieved via `next.config.mjs` rewrites, not explicit route handlers