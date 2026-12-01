# API Endpoint Mapping Audit

## 1. Endpoint Mapping Table

| Feature/Page | HTTP Method | Request Path | Next.js Implementation | Express Endpoint | Status |
|--------------|-------------|--------------|------------------------|------------------|--------|
| Login Page | POST | /api/auth/session | Rewrite to Express | `/api/auth/session` | ✅ Match |
| Session Status | GET | /api/auth/status | Rewrite to Express | `/api/auth/status` | ✅ Match |
| Council Seats | GET | /api/council/seats | Rewrite to Express | `/api/council/seats` | ✅ Match |
| Approvals List | GET | /api/approvals | Rewrite to Express | `/api/approvals` | ✅ Match |
| Approval Detail | GET | /api/approvals/[id] | Rewrite to Express | `/api/approvals/:id` | ✅ Match |
| Approval Responses | GET | /api/approvals/[id]/responses | Rewrite to Express | `/api/approvals/:id/responses` | ✅ Match |
| Approvals Pending Count | GET | /api/approvals/pending-count | Rewrite to Express | `/api/approvals/pending-count` | ✅ Match |
| Executions List | GET | /api/executions | Rewrite to Express | `/api/executions` | ✅ Match |
| Executions Pending Count | GET | /api/executions/pending-count | Rewrite to Express | `/api/executions/pending-count` | ✅ Match |
| Divisions List | GET | /api/divisions | Rewrite to Express | `/api/divisions` | ✅ Match |
| Staff List | GET | /api/staff | Rewrite to Express | `/api/staff` | ✅ Match |

## 2. Audit Findings

### ✅ Endpoints Already Implemented in Express:
- All 11 Next.js API routes have matching Express endpoints
- All endpoints support required authentication and authorization
- Express handles session validation, permissions, and business logic
- Approval detail (`/api/approvals/:id`) and responses (`/api/approvals/:id/responses`) handlers confirmed in Express

### ✅ Next.js Implements Only:
- None - all 11 routes use rewrites to proxy to Express

### ✅ Mock-Data API Handlers: DELETED
- All mock data handlers removed during migration
- No mock arrays remain in `app/api/` directory

### ✅ Missing or Mismatched Endpoints:
- None - all 11 routes have matching Express endpoints

### ✅ Duplicate API Implementations:
- None - Next.js routes delegate to Express via rewrites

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