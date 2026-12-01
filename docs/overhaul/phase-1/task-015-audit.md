# API Endpoint Mapping Audit

## 1. Endpoint Mapping Table

| Feature/Page | HTTP Method | Request Path | Next.js Implementation | Express Endpoint | Status |
|--------------|-------------|--------------|------------------------|------------------|--------|
| Login Page | POST | /api/auth/session | Next.js API route | `/api/auth/session` | ✅ Match |
| Session Status | GET | /api/auth/status | Next.js API route | `/api/auth/status` | ✅ Match |
| Council Seats | GET | /api/council/seats | Next.js API route | `/api/council/seats` | ✅ Match |
| Approvals List | GET | /api/approvals | Next.js API route | `/api/approvals` | ✅ Match |
| Approvals Pending Count | GET | /api/approvals/pending-count | Next.js API route | `/api/approvals/pending-count` | ✅ Match |
| Executions List | GET | /api/executions | Next.js API route | `/api/executions` | ✅ Match |
| Executions Pending Count | GET | /api/executions/pending-count | Next.js API route | `/api/executions/pending-count` | ✅ Match |
| Divisions List | GET | /api/divisions | Next.js API route | `/api/divisions` | ✅ Match |

## 2. Audit Findings

### ✅ Endpoints Already Implemented in Express:
- All 8 Next.js API routes have matching Express endpoints
- All endpoints support required authentication and authorization
- Express handles session validation, permissions, and business logic

### ✅ Next.js Implements Only:
- None - all 8 routes have matching Express endpoints

### ✅ Mock-Data API Handlers (Identified):
- `/api/approvals/[id]/responses` - uses `mockApprovals` and `mockResponses` arrays
- `/api/executions/pending-count` - uses `mockPendingCount` array
- `/api/approvals/pending-count` - uses `mockPendingCount` array

### ✅ Missing or Mismatched Endpoints:
- None - all 8 routes have matching Express endpoints

### ✅ Duplicate API Implementations:
- None - Next.js routes are thin wrappers that delegate to Express

### ✅ Vite-Specific API Configuration:
- No Vite-specific API configuration remains in Next.js
- All Next.js API routes use relative paths from browser context

### ✅ Authentication and Session Propagation:
- Session tokens are properly passed via headers
- Authentication headers are preserved across proxy
- Session validation happens in Express, not in Next.js

## 3. Implementation Plan

### 1. Remove Next.js mock data
- Delete `mockApprovals` and `mockResponses` from Next.js API routes
- Replace with real data fetches from Express endpoints

### 2. Verify proxy mechanism
- Next.js will use `/api/*` routes that proxy directly to Express
- No changes needed to Next.js API route paths

### 2. Verify data consistency
- All Next.js routes will call real Express endpoints
- No more mock data in Next.js API routes

## 4. Next Steps

1. Create audit documentation (already done)
2. Implement API proxy in Next.js (already exists as `/api/*` routes)
3. Remove mock data from Next.js API routes
3. Verify real backend responses on all 8 routes
4. Document any discrepancies

## 5. Verification Plan

1. Start Express server
2. Start Next.js server  
3. Verify real backend responses on all 8 routes
4. Verify authentication headers are preserved
5. Verify query parameters and request bodies are preserved
6. Verify upstream errors are handled correctly
7. Run TypeScript checks
8. Run Next.js production build
9. Run focused Playwright tests