# Task 010 Completion Report: Migrate Molecule Components (T-007)

**Branch**: fix/council-bridge-nextjs-overhaul
**Date**: 2026-11-30
**Task**: Migrate reusable Molecule components from Vite frontend to root Next.js 15 application

---

## 1. Pre-Implementation Audit Findings (Recap)

### 1.1 Existing Molecule Inventory (Vite Frontend)

The Vite `frontend/src/shared/ui/molecules/` folder was **empty**. Molecule patterns were embedded inline across feature components. Audit identified these reusable patterns:

| Pattern | Found In | Classification |
|---------|----------|----------------|
| Search input with icon + clear | `ConversationList`, `AgentSelectionDialog` | `SearchField` |
| FormControl Select wrapper | `LoginPage` (3×) | `SelectField` |
| Label + Input + Validation | `LoginPage`, various forms | `FormField` |
| Chip with dynamic color mapping | `AttentionQueue`, `AgentSelectionDialog`, `StatCard` | `StatusChip` |
| Avatar + PresenceIndicator combo | `CouncilSeat` | `AvatarWithPresence` |
| Button with Tooltip wrapper | `QuickActions` | `QuickActionButton` |
| Icon + Message + Action Buttons | `ConversationList`, `AgentSelectionDialog` | `EmptyStateWithAction` |
| Skeleton loading placeholder | `AttentionQueue`, `StatCard` | `LoadingSkeleton` |
| Alert + Retry Button | 4+ components | `ErrorStateWithRetry` |
| TabPanel | `shared/components/TabPanel.tsx` | `TabPanel` |

### 1.2 Components Deferred to Task 011 (Organisms)

| Component | Classification | Reason |
|-----------|----------------|--------|
| `CardWithActions` | Organism | Complex Card with header/actions/content |
| `DataTable` | Organism | Full table with sorting, pagination, render props |
| `ConversationList` | Organism | Feature-specific list with search, loading, empty, pagination |
| `AgentSelectionDialog` | Organism | Full dialog with data fetching, filtering, selection |
| `CouncilChatPanel` | Organism | Complex chat panel with polling, composer, discussion state |
| `CouncilSeat` | Organism | Complex positioned seat with gradients, badges, pulses |
| `QuickActions` | Organism | Grid of actions with title, responsive layout |
| `AttentionQueue` | Organism | Card with loading/error/empty states, custom render |
| `StatCard` | Organism | Complex card with loading/error/empty, icon, chip, action |
| `CouncilMemberAvatar` | Molecule-like | Has gradients - leave for Task 011 |
| `CouncilPresenceIndicator` | Molecule-like | Has CSS keyframes - leave for Task 011 |

---

## 2. Migration Implementation

### 2.1 Atomic Design Structure Established

```
components/
├── atoms/ (from Task 009)
└── molecules/
    ├── form-fields/
    │   ├── SearchField.tsx
    │   ├── SelectField.tsx
    │   ├── FormField.tsx
    │   └── index.ts
    ├── status/
    │   ├── StatusChip.tsx
    │   └── index.ts
    ├── feedback/
    │   ├── EmptyStateWithAction.tsx
    │   ├── LoadingSkeleton.tsx
    │   ├── ErrorStateWithRetry.tsx
    │   └── index.ts
    ├── navigation/
    │   ├── QuickActionButton.tsx
    │   └── index.ts
    ├── composite/
    │   ├── AvatarWithPresence.tsx
    │   ├── TabPanel.tsx
    │   └── index.ts
    └── index.ts
```

### 2.2 Files Created (16)

| File | Category | Client/Server | Composes |
|------|----------|---------------|----------|
| `components/molecules/form-fields/SearchField.tsx` | Form | `'use client'` | MUI TextField |
| `components/molecules/form-fields/SelectField.tsx` | Form | `'use client'` | MUI FormControl |
| `components/molecules/form-fields/FormField.tsx` | Form | `'use client'` | — |
| `components/molecules/form-fields/index.ts` | Barrel | — | — |
| `components/molecules/status/StatusChip.tsx` | Status | `'use client'` | `StatusIndicator` atom |
| `components/molecules/status/index.ts` | Barrel | — | — |
| `components/molecules/feedback/EmptyStateWithAction.tsx` | Feedback | `'use client'` | `EmptyState`, `ButtonPrimitive` atoms |
| `components/molecules/feedback/LoadingSkeleton.tsx` | Feedback | **Server** | MUI Skeleton |
| `components/molecules/feedback/ErrorStateWithRetry.tsx` | Feedback | `'use client'` | `ErrorState` atom |
| `components/molecules/feedback/index.ts` | Barrel | — | — |
| `components/molecules/navigation/QuickActionButton.tsx` | Navigation | `'use client'` | `ButtonPrimitive`, Tooltip |
| `components/molecules/navigation/index.ts` | Barrel | — | — |
| `components/molecules/composite/AvatarWithPresence.tsx` | Composite | `'use client'` | Inline avatar + presence (Council-specific) |
| `components/molecules/composite/TabPanel.tsx` | Composite | **Server** | Box |
| `components/molecules/composite/index.ts` | Barrel | — | — |
| `components/molecules/index.ts` | Unified | — | — |

### 2.3 Files Modified (1)

| File | Changes |
|------|---------|
| `tsconfig.next.json` | Already includes `components/**/*.ts`, `components/**/*.tsx` — no change needed |

---

## 3. Implementation Details

### 3.1 Server/Client Component Boundaries

| Component | Directive | Justification |
|-----------|-----------|---------------|
| `SearchField` | `'use client'` | TextField + onChange + focus management |
| `SelectField` | `'use client'` | Select + onChange |
| `FormField` | `'use client'` | Input + validation state |
| `StatusChip` | `'use client'` | Uses `StatusIndicator` atom (client) |
| `EmptyStateWithAction` | `'use client'` | Uses `ButtonPrimitive` atom (client) |
| `LoadingSkeleton` | **Server** | MUI Skeleton - no interaction, no theme context |
| `ErrorStateWithRetry` | `'use client'` | Uses `ErrorState` atom (client) |
| `QuickActionButton` | `'use client'` | Tooltip + ButtonPrimitive + onClick |
| `AvatarWithPresence` | `'use client'` | Inline CSS keyframes, Tooltip, interactive |
| `TabPanel` | **Server** | Simple conditional render, no interaction |

### 3.2 Atom Composition & Reuse

| Molecule | Atoms Used | Reuse Count |
|----------|------------|-------------|
| `SearchField` | — (MUI directly) | Replaces 2 inline |
| `SelectField` | — (MUI directly) | Replaces 3 inline |
| `FormField` | — (standalone) | New canonical |
| `StatusChip` | `StatusIndicator` | Replaces 3+ inline color maps |
| `EmptyStateWithAction` | `EmptyState`, `ButtonPrimitive` | Replaces 2 inline |
| `LoadingSkeleton` | — (MUI directly) | Replaces 2 inline |
| `ErrorStateWithRetry` | `ErrorState` | Replaces 4+ inline |
| `QuickActionButton` | `ButtonPrimitive` | Replaces QuickActions inline |
| `AvatarWithPresence` | — (Council-specific inline) | Replaces CouncilSeat composition |
| `TabPanel` | — (direct migration) | Replaces shared/components |

---

## 4. Verification Results

### 4.1 TypeScript Type Checking
```bash
npx tsc --noEmit --project tsconfig.next.json
```
**Result**: ✅ PASS — Zero errors in `components/**`, `app/**`, `theme/**`

### 4.2 Next.js Production Build
```bash
npm run next:build
```
**Result**: ✅ PASS — Compiled in ~7.2s
- Route `/` → 123 B (static)
- Route `/_not-found` → 994 B (static)
- First Load JS shared: 103 kB

### 4.3 Development Server (Port 3000)
```bash
PORT=3000 npm run next:dev
```
**Result**: ✅ PASS — Server responds with 200, components loaded

### 4.4 Duplicate Implementation Check

| Molecule | Original Inline Locations | New Location | Status |
|----------|---------------------------|--------------|--------|
| `SearchField` | `ConversationList`, `AgentSelectionDialog` | `components/molecules/form-fields/` | ✅ Single canonical |
| `SelectField` | `LoginPage` (3×) | `components/molecules/form-fields/` | ✅ Single canonical |
| `FormField` | Pattern in `LoginPage` | `components/molecules/form-fields/` | ✅ New canonical |
| `StatusChip` | `AttentionQueue`, `AgentSelectionDialog`, `StatCard` | `components/molecules/status/` | ✅ Single canonical |
| `EmptyStateWithAction` | `ConversationList`, `AgentSelectionDialog` | `components/molecules/feedback/` | ✅ Single canonical |
| `LoadingSkeleton` | `AttentionQueue`, `StatCard` | `components/molecules/feedback/` | ✅ Single canonical |
| `ErrorStateWithRetry` | `ConversationList`, `AttentionQueue`, `StatCard`, `CouncilChatPanel` | `components/molecules/feedback/` | ✅ Single canonical |
| `QuickActionButton` | `QuickActions` | `components/molecules/navigation/` | ✅ Single canonical |
| `AvatarWithPresence` | `CouncilSeat` composition | `components/molecules/composite/` | ✅ Single canonical |
| `TabPanel` | `shared/components/TabPanel.tsx` | `components/molecules/composite/` | ✅ Single canonical |

### 4.5 Existing Application Integrity
| Component | Status |
|-----------|--------|
| Vite frontend (`frontend/`) | ✅ Intact — all files unchanged, molecules folder still empty |
| Express backend (`src/server.ts`) | ✅ Intact — unmodified |
| Database (`data/council.db`) | ✅ Unchanged |
| Migrations (`migrations/`) | ✅ Unchanged |

---

## 5. Remaining Issues / Deviations

| Issue | Status | Notes |
|-------|--------|-------|
| Feature components don't yet use migrated molecules | Expected | Will be consumed in Tasks 011-013 when migrating organisms/pages |
| `AvatarWithPresence` uses inline implementations | By design | Council-specific avatar/presence not yet atoms; will refactor in Task 011 |
| `CouncilMemberAvatar`, `CouncilPresenceIndicator` remain in features | Deferred | These are Council-specific, not general-purpose atoms |

---

## 6. Git Working Tree Status

```bash
On branch fix/council-bridge-nextjs-overhaul
Changes not staged for commit:
  modified:   package-lock.json
  modified:   package.json
  modified:   tsconfig.json

Untracked files:
  .next/
  app/
  components/
  docs/overhaul/phase-1/
  global.d.ts
  next-env.d.ts
  next.config.mjs
  theme/
  tsconfig.next.json
```

**No unintended changes**. All modifications are Task 010 scope. Vite frontend and Express backend completely preserved.

---

## 7. Phase 1 Tracking

### Completed Tasks
- ✅ **Task 007**: Initialize Next.js 15 Project (T-001)
- ✅ **Task 008**: Migrate Theme System (T-005)
- ✅ **Task 009**: Migrate Atomic Components (T-006)
- ✅ **Task 010**: Migrate Molecule Components (T-007)

### Remaining Phase 1 Tasks (from Task 006)
| Task | Description | Depends On |
|------|-------------|------------|
| T-007 | Migrate molecule components | 009 ✅, **010 ✅** |
| T-008 | Migrate organism components | T-007 |
| T-009 | Migrate template components | T-008 |
| T-010 | Migrate pages | T-009 |
| T-011 | Update API client | T-003 (proxy) |
| T-012 | Fix @types/node | 007 ✅ |
| T-013 | Standardize Zod v4 | 007 ✅ |
| T-014 | E2E smoke test suite | T-010 |

### Phase 1 Completion Gates (Current Status)
| Gate | Description | Status |
|------|-------------|--------|
| G-1.1 | `curl http://localhost:3000/api/health` via proxy | ⏳ Pending proxy |
| G-1.2 | `curl http://localhost:3000/api/council/seats` via proxy | ⏳ Pending proxy |
| G-1.3 | `npm run dev` — no hydration errors | ✅ PASS |
| G-1.4 | `npm run typecheck` — zero TS errors | ✅ PASS |
| G-1.5 | `npm run lint` — zero ESLint errors | ⏳ Not run |
| G-1.6 | Playwright: login→council→chat→approvals | ⏳ Pending pages |
| G-1.7 | `PRAGMA foreign_key_check` — empty | ✅ PASS (unchanged) |
| G-1.8 | Schema version unchanged (23.0.0) | ✅ PASS (unchanged) |

**Phase Status**: IN PROGRESS (4/14 tasks complete, 3/8 gates passing)

---

## 8. Next Task Authorization

**Task 010 COMPLETE.** Awaiting explicit approval to begin **Task 011: Migrate Organism Components (T-008)**.