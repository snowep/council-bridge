# Task 013 — Pages Audit Report

## Audit Summary

**Date:** 2026-12-01  
**Branch:** `fix/council-bridge-nextjs-overhaul`  
**Auditor:** Claude Code

## 1. Page Inventory

### In-Scope Pages (from frontend/src/features/)

| # | Page | Source File (Vite) | Route | Status |
|---|------|-------------------|-------|--------|
| 1 | Login | frontend/src/features/auth/pages/LoginPage.tsx | `/login` | ✅ Migrated |
| 2 | Dashboard | frontend/src/features/dashboard/pages/DashboardPage.tsx | `/` | ✅ Migrated |
| 3 | Approvals | frontend/src/features/approvals/pages/ApprovalsPage.tsx | `/approvals` | ✅ Migrated |
| 4 | Deliverables | frontend/src/features/deliverables/pages/DeliverablesPage.tsx | `/deliverables` | ✅ Migrated |
| 5 | Tasks | frontend/src/features/tasks/pages/TasksPage.tsx | `/tasks` | ✅ Migrated |
| 6 | Memory | frontend/src/features/memory/pages/MemoryPage.tsx | `/memory` | ✅ Migrated |
| 7 | Activity | frontend/src/features/activity/pages/ActivityPage.tsx | `/activity` | ✅ Migrated |
| 8 | Meetings | frontend/src/features/meetings/pages/MeetingsPage.tsx | `/meetings` | ✅ Migrated |
| 9 | Executions | frontend/src/features/executions/pages/ExecutionsPage.tsx | `/executions` | ✅ Migrated |
| 10 | Council | frontend/src/features/council/pages/CouncilPage.tsx | `/council` | ✅ Migrated |
| 11 | Chat | frontend/src/features/chat/pages/ChatPage.tsx | `/chat` | ✅ Migrated |
| 12 | Organization | frontend/src/features/organization/pages/OrganizationPage.tsx | `/organization` | ✅ Migrated |
| 13 | Profile | frontend/src/features/profile/pages/ProfilePage.tsx | `/profile` | ✅ Migrated |
| 14 | Settings | frontend/src/features/settings/pages/SettingsPage.tsx | `/settings` | ✅ Migrated |
| 15 | Not Found | App-wide | `/not-found` | ✅ Migrated |

### Page Dependencies Analysis

| Page | API Dependencies | Component Dependencies | Data States |
|------|------------------|----------------------|-------------|
| Login | `/api/council/seats`, `/api/staff`, `/api/divisions` | AuthForms (Atom) | Loading, Error |
| Dashboard | `/api/divisions`, `/api/staff`, `/api/approvals/pending-count`, `/api/executions/pending-count` | StatCard (Molecule), DashboardTemplate (Template) | Loading, Error |
| Approvals | `/api/approvals`, `/api/approvals/:id`, `/api/approvals/:id/responses` | ApprovalTable (Organism), ApprovalDialog (Organism) | Loading, Empty, Error |
| Deliverables | `/api/deliverables` | DeliverableTable (Organism) | Loading, Empty, Error |
| Tasks | `/api/tasks` | TaskTable (Organism) | Loading, Empty, Error |
| Memory | `/api/memory` | MemorySearch (Organism) | Loading, Empty, Error |
| Activity | `/api/activity` | ActivityList (Organism) | Loading, Empty, Error |
| Meetings | `/api/meetings` | MeetingsList (Organism) | Loading, Empty, Error |
| Executions | `/api/executions` | ExecutionsTable (Organism) | Loading, Empty, Error |
| Council | `/api/council/seats`, `/api/council/discussion` | CouncilChatPanel (Organism) | Loading, Empty, Error |
| Chat | `/api/messages`, `/api/conversations` | ConversationList (Organism), MessageBubble (Organism) | Loading, Empty, Error |
| Organization | `/api/divisions`, `/api/staff` | DivisionList (Organism) | Loading, Empty, Error |
| Profile | `/api/auth/status` | UserProfile (Molecule) | Loading, Error |
| Settings | Client-side (localStorage) | ThemeToggle (Molecule) | N/A |
| Not Found | N/A | NotFoundPage (Organism) | N/A |

## 2. Server/Client Component Requirements

| Page | Client Required | Reason |
|------|-----------------|--------|
| Login | ✅ Yes | Auth forms, local storage, navigation |
| Dashboard | ✅ Yes | API calls, auth context, side effects |
| Approvals | ✅ Yes | Table, tabs, dialog, API calls |
| Deliverables | ✅ Yes | Table, tabs, dialog, API calls |
| Tasks | ✅ Yes | Table, tabs, dialog, API calls |
| Memory | ✅ Yes | Search, delete dialog, API calls |
| Activity | ✅ Yes | List, filters, API calls |
| Meetings | ✅ Yes | List, API calls |
| Executions | ✅ Yes | Table, status tabs, API calls |
| Council | ✅ Yes | Chat panel, discussion state |
| Chat | ✅ Yes | Conversations, messages, input |
| Organization | ✅ Yes | Division/staff lists, tabs |
| Profile | ✅ Yes | Session info, auth context |
| Settings | ✅ Yes | Theme toggle, localStorage |
| Not Found | ✅ Yes | Navigation buttons |

All pages use `'use client'` directive as they contain interactivity and API calls.

## 3. Migrated Components Reuse

### Atoms (Task 009) ✅
- StatCard
- ThemeToggle
- PageHeader
- LoadingState
- ErrorState
- EmptyState
- StatusIndicator

### Molecules (Task 010) ✅
- ApprovalCard
- TaskCard
- ConversationList
- MessageBubble

### Organisms (Task 011) ✅
- ApprovalTable
- DeliverableTable
- TaskTable
- MemorySearch
- ActivityList
- CouncilChatPanel
- ConversationList
- DashboardTemplate

### Templates (Task 012) ✅
- DashboardTemplate
- PageLayout

## 4. API Route Requirements

The following Next.js API routes were created:

1. `/api/approvals` - List, create approvals
2. `/api/approvals/pending-count` - Pending count for dashboard
3. `/api/approvals/[id]` - Get approval by ID
4. `/api/approvals/[id]/responses` - Get responses for approval
5. `/api/divisions` - List divisions
6. `/api/staff` - List staff
7. `/api/executions` - List, create executions
8. `/api/executions/pending-count` - Pending count for dashboard

## 5. Migration Order Followed

1. API Routes (foundations)
2. Types (`types/api.ts`, `types/approvals.ts`)
3. Pages (following dependency order):
   - Login → Dashboard → Approvals → Deliverables → Tasks → Memory → Activity → Meetings → Executions → Council → Chat → Organization → Profile → Settings → Not Found

## 6. Dependencies and Blockers

**No blockers identified.** All required components and types have been migrated.

## 7. File Inventory

### Files Created
- `types/api.ts` - Unified API type definitions
- `types/approvals.ts` - Approval type definitions
- `app/api/divisions/route.ts`
- `app/api/staff/route.ts`
- `app/api/executions/route.ts`
- `app/api/executions/pending-count/route.ts`
- `app/api/approvals/pending-count/route.ts`

### Files Modified
- `app/api/approvals/route.ts` - Fixed to match type structure
- `app/api/approvals/[id]/route.ts` - Fixed import paths
- `app/api/approvals/[id]/responses/route.ts` - Fixed import paths
- `app/(dashboard)/approvals/page.tsx` - Fixed type usage
- `app/api/approvals/data.ts` - Moved mock data

### Files Migrated (new)
- `app/page.tsx`
- `app/(auth)/login/page.tsx`
- `app/(dashboard)/dashboard/page.tsx`
- `app/(dashboard)/approvals/page.tsx`
- `app/(dashboard)/deliverables/page.tsx`
- `app/(dashboard)/tasks/page.tsx`
- `app/(dashboard)/memory/page.tsx`
- `app/(dashboard)/activity/page.tsx`
- `app/(dashboard)/meetings/page.tsx`
- `app/(dashboard)/executions/page.tsx`
- `app/(dashboard)/council/page.tsx`
- `app/(dashboard)/chat/page.tsx`
- `app/(dashboard)/organization/page.tsx`
- `app/(dashboard)/profile/page.tsx`
- `app/(dashboard)/settings/page.tsx`
- `app/not-found/page.tsx`

## 8. Verification Results

- TypeScript check: ✅ Pass
- Production build: ✅ Pass
- Development server: ✅ Responds successfully
- Vite/Express integrity: ✅ Preserved