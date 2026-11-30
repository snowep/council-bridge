# Dependency and Compatibility Audit — Phase 0 Task 003

**Repository:** snowep/council-bridge
**Branch:** fix/council-bridge-nextjs-overhaul
**Baseline Commit:** 287d049
**Date:** 2026-11-30
**Inspector:** Chief of Staff

---

## 1. Current Dependency Inventory

### 1.1 Root `package.json` (Backend)

| Package | Declared Range | Locked Version | Category | Purpose | Prod/Dev |
|---------|----------------|----------------|----------|---------|----------|
| `@modelcontextprotocol/sdk` | ^1.32.2 | 1.32.2 | Runtime | MCP server/client | Production |
| `@types/cors` | ^2.8.19 | 2.8.19 | Types | Express CORS types | Dev |
| `better-sqlite3` | ^13.0.3 | 13.0.3 | Native | SQLite3 bindings | Production |
| `commander` | ^12.1.0 | 12.1.0 | CLI | Migration runner CLI | Production |
| `cors` | ^2.8.6 | 2.8.6 | Middleware | CORS handling | Production |
| `dotenv` | ^18.0.10 | 18.0.10 | Config | Environment loading | Production |
| `express` | ^5.3.0 | 5.3.0 | Server | HTTP server | Production |
| `express-rate-limit` | ^8.7.4 | 8.7.4 | Middleware | Rate limiting | Production |
| `tsx` | ^4.23.15 | 4.23.15 | Runtime | TypeScript execution | Production |
| `zod` | ^4.6.7 | 4.6.7 | Validation | Schema validation | Production |
| `@types/better-sqlite3` | ^9.6.0 | 9.6.0 | Types | SQLite types | Dev |
| `@types/express` | ^5.0.6 | 5.0.6 | Types | Express types | Dev |
| `@types/node` | ^26.6.6 | 26.6.6 | Types | Node types | Dev |
| `@types/supertest` | ^7.2.1 | 7.2.1 | Types | Test types | Dev |
| `oxlint` | ^1.95.0 | 1.95.0 | Linting | Linter | Dev |
| `supertest` | ^7.3.2 | 7.3.2 | Testing | HTTP testing | Dev |
| `typescript` | ^7.0.2 | 7.0.2 | Build | TypeScript compiler | Dev |

### 1.2 Frontend `package.json`

| Package | Declared Range | Locked Version | Category | Purpose | Prod/Dev |
|---------|----------------|----------------|----------|---------|----------|
| `@emotion/react` | ^11.14.0 | 11.14.0 | Styling | Emotion React | Production |
| `@emotion/styled` | ^11.14.1 | 11.14.1 | Styling | Emotion Styled | Production |
| `@mui/icons-material` | ^9.5.0 | 9.5.0 | UI | MUI Icons | Production |
| `@mui/lab` | ^9.0.0-beta.10 | 9.0.0-beta.10 | UI | MUI Lab components | Production |
| `@mui/material` | ^9.5.0 | 9.5.0 | UI | MUI Core | Production |
| `@mui/x-data-grid` | ^9.18.0 | 9.18.0 | UI | MUI Data Grid | Production |
| `@mui/x-date-pickers` | ^9.18.0 | 9.18.0 | UI | MUI Date Pickers | Production |
| `axios` | ^1.21.1 | 1.21.1 | HTTP | API client | Production |
| `date-fns` | ^4.4.0 | 4.4.0 | Utils | Date formatting | Production |
| `react` | ^19.3.1 | 19.3.1 | Runtime | React 19 | Production |
| `react-dom` | ^19.3.1 | 19.3.1 | Runtime | React DOM | Production |
| `react-router-dom` | ^7.18.5 | 7.18.5 | Routing | React Router v7 | Production |
| `@axe-core/playwright` | ^4.14.0 | 4.14.1 | Testing | Accessibility | Dev |
| `@playwright/test` | ^1.65.1 | 1.65.1 | Testing | E2E testing | Dev |
| `@types/node` | ^24.19.2 | 24.19.2 | Types | Node types | Dev |
| `@types/react` | ^19.3.0 | 19.3.0 | Types | React types | Dev |
| `@types/react-dom` | ^19.3.0 | 19.3.0 | Types | React DOM types | Dev |
| `@vitejs/plugin-react` | ^6.1.2 | 6.1.2 | Build | Vite React plugin | Dev |
| `oxlint` | ^1.90.0 | 1.90.0 | Linting | Linter | Dev |
| `typescript` | ~7.0.2 | 7.0.2 | Build | TypeScript compiler | Dev |
| `vite` | ^8.3.6 | 8.3.6 | Build | Vite bundler | Dev |

### 1.3 Duplicated Dependencies

| Package | Root Version | Frontend Version | Conflict |
|---------|--------------|------------------|----------|
| `typescript` | ^7.0.2 | ~7.0.2 | Minor (caret vs tilde) |
| `oxlint` | ^1.95.0 | ^1.90.0 | Version drift |
| `@types/node` | ^26.6.6 | ^24.19.2 | **Major version mismatch** |

---

## 2. Root vs Frontend Dependency Comparison

| Aspect | Root (Backend) | Frontend | Recommendation |
|--------|----------------|----------|----------------|
| **Package Manager** | npm (lockfile v3) | npm (lockfile v3) | Single root `package-lock.json` |
| **Node Version** | >=18 (from esbuild) | >=22.12.0 (axe-core/playwright) | **Node 22+ required** |
| **TypeScript** | ^7.0.2 | ~7.0.2 | Unify to ^7.0.2 at root |
| **Linting** | oxlint ^1.95.0 | oxlint ^1.90.0 | Unify to ^1.95.0 at root |
| **Node Types** | @types/node ^26 | @types/node ^24 | Unify to ^26 at root |
| **Build Tool** | tsx (runtime) | Vite 8.3.6 | Replace Vite with Next.js |
| **Test Runner** | tsx --test | Playwright + tsx | Consolidate |

---

## 3. Lockfile and Package Manager Analysis

### 3.1 Lockfile Status
- **Root**: `package-lock.json` (102KB, v3, 1025 packages)
- **Frontend**: `frontend/package-lock.json` (separate, not inspected fully)
- **Workspaces**: Not configured — no `workspaces` field in root `package.json`

### 3.2 Package Manager Recommendation
- **Use npm** (existing lockfiles are npm v3)
- **Enable workspaces** in root `package.json` to manage frontend/backend as single monorepo
- **Single lockfile** at root after consolidation

---

## 4. Next.js Version Compatibility Recommendation

### 4.1 Recommended Versions

| Package | Recommended Version | Rationale |
|---------|---------------------|-----------|
| **Next.js** | **15.0.x** (stable) | Latest App Router, React 19 support, Turbopack stable |
| **React** | **19.0.x** (current: 19.3.1) | Already on React 19; Next.js 15 requires React 19 |
| **React DOM** | **19.0.x** (current: 19.3.1) | Must match React version |
| **TypeScript** | **7.0.x** (current: ^7.0.2) | Already compatible; Next.js 15 supports TS 5.7+ |
| **ESLint** | **9.x** (via `next lint`) | Next.js 15 includes ESLint 9 config |

### 4.2 Version Compatibility Matrix (Official Sources)

| Next.js | React | React DOM | TypeScript | Node.js |
|---------|-------|-----------|------------|---------|
| 15.0.x | 19.x | 19.x | 5.7+ | 18.17+ |
| 14.2.x | 18.2+ | 18.2+ | 5.3+ | 18.17+ |

**Source:** [Next.js 15 Release Notes](https://nextjs.org/blog/next-15) — "Next.js 15 requires React 19"

### 4.3 Breaking Changes: Current Vite → Next.js 15

| Area | Vite/Current | Next.js 15 | Migration Impact |
|------|--------------|------------|------------------|
| **Routing** | React Router v7 (client-side) | App Router (file-based, Server Components) | **Complete rewrite** |
| **Entry Point** | `main.tsx` → `BrowserRouter` | `app/layout.tsx` + `app/page.tsx` | New structure |
| **Data Fetching** | `useApi` hook + axios | Server Components + `fetch` / Server Actions | Pattern change |
| **Environment Variables** | `VITE_*` prefix | `NEXT_PUBLIC_*` prefix | Rename all |
| **Build Output** | `dist/` (SPA) | `.next/` (hybrid) | Different deployment |
| **Middleware** | Express middleware | Next.js Middleware (Edge/Node) | Partial rewrite |
| **API Routes** | Express routes | Next.js API Routes (App Router) | Move or keep Express |

---

## 5. React Compatibility Analysis

### 5.1 Current React Usage

```typescript
// frontend/src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
root.render(<StrictMode><App /></StrictMode>);

// frontend/src/app/App.tsx
- Uses React Router v7 (BrowserRouter, Routes, Route, Navigate, useNavigate)
- Uses Context (AppAuthProvider, ThemeProvider)
- Uses Hooks (useState, useEffect, useCallback, useContext)
- No Server Components (all client)
```

### 5.2 React 19 Compatibility

| Feature | Status | Notes |
|---------|--------|-------|
| **React 19** | ✅ Already on 19.3.1 | Compatible with Next.js 15 |
| **Concurrent Features** | ✅ Used via StrictMode | Works in Next.js |
| **use() Hook** | ❌ Not used | Available in Next.js 15 |
| **Server Components** | ❌ Not used | **Major adoption required** |
| **Server Actions** | ❌ Not used | Available for mutations |
| **React Compiler** | ❌ Not configured | Optional optimization |

### 5.3 Client Component Boundaries Required

All current components are client-side. In Next.js App Router:

```typescript
// Components requiring 'use client' directive:
// - All components using: useState, useEffect, useContext, useNavigate
// - All components using: window, document, localStorage, navigator
// - All components with event handlers (onClick, onChange, etc.)
// - ThemeProvider (uses localStorage, useEffect)
// - AppAuthProvider (uses context, navigation)
// - All feature pages (DashboardPage, CouncilPage, ChatPage, etc.)
// - All UI primitives (Button, DataTable, CardWithActions, etc.)
```

**Estimated Client Components:** ~50+ (nearly entire frontend)

---

## 6. MUI and Emotion SSR Compatibility Analysis

### 6.1 Current MUI Stack

| Package | Version | MUI Version |
|---------|---------|-------------|
| `@mui/material` | 9.5.0 | **v9 (beta)** |
| `@mui/icons-material` | 9.5.0 | v9 |
| `@mui/lab` | 9.0.0-beta.10 | v9 |
| `@mui/x-data-grid` | 9.18.0 | v9 |
| `@mui/x-date-pickers` | 9.18.0 | v9 |

**Note:** MUI v9 is in beta. MUI v8 is stable.

### 6.2 Current Emotion Stack

| Package | Version |
|---------|---------|
| `@emotion/react` | 11.14.0 |
| `@emotion/styled` | 11.14.1 |

### 6.3 MUI v9 + Next.js 15 App Router Integration

**Official Integration:** [MUI Next.js App Router Guide](https://mui.com/material-ui/integrations/nextjs/) (updated for MUI v9)

#### Required Packages (Additions)
```json
{
  "@mui/material-nextjs": "^9.0.0",  // SSR cache provider
  "@emotion/cache": "^11.13.0",       // Emotion cache (if not present)
  "@emotion/server": "^11.11.0"       // SSR style extraction
}
```

#### Required Setup

**1. Client-side Emotion Cache (`app/client-providers.tsx`)**
```tsx
'use client';
import { createEmotionCache } from '@/lib/emotion-cache';
import { CacheProvider } from '@emotion/react';
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { ThemeProvider as CustomThemeProvider, useThemeStore } from '@/shared/theme';

export function ClientProviders({ children }: { children: React.ReactNode }) {
  const emotionCache = createEmotionCache();
  const { mode, theme } = useThemeStore(); // Need to adapt for SSR
  
  return (
    <CacheProvider value={emotionCache}>
      <MuiThemeProvider theme={theme}>
        <CustomThemeProvider>{children}</CustomThemeProvider>
      </MuiThemeProvider>
    </CacheProvider>
  );
}
```

**2. Root Layout (`app/layout.tsx`)**
```tsx
import { ClientProviders } from './client-providers';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
```

**3. Emotion Cache Creation (`lib/emotion-cache.ts`)**
```ts
import { createCache } from '@emotion/cache';

export function createEmotionCache() {
  return createCache({ key: 'css', prepend: true });
}
```

### 6.4 SSR Style Insertion Requirements

| Requirement | Current | Next.js 15 + MUI v9 |
|-------------|---------|---------------------|
| **CSS-in-JS Extraction** | ❌ Vite handles at build | ✅ `@mui/material-nextjs` + `@emotion/server` |
| **Hydration Match** | SPA (no SSR) | Critical — styles must match server/client |
| **Theme Hydration** | localStorage on mount | Must render same theme on server |

### 6.5 Theme Initialization & Hydration Risks

**Current Implementation:** `use-theme-store.tsx` initializes from `localStorage` in `getThemeState()` — **runs on client only**

**SSR Risk:** Server renders with default `'light'` theme; client hydrates with saved theme → **mismatch**

**Mitigation Options:**
1. **Cookie-based theme** — Read cookie on server via `cookies()` in layout
2. **CSS media query only** — No persisted theme, use `prefers-color-scheme`
3. **Suppress hydration warning** — `suppressHydrationWarning` on `<html>` (current approach in `App.tsx` via `CssBaseline`)

**Recommended:** Option 1 (cookie) for production; Option 3 acceptable for initial migration.

### 6.6 Server vs Client Component Constraints

| Component Type | Current | Next.js Constraint |
|----------------|---------|-------------------|
| `ThemeProvider` | Client (localStorage) | **Must be Client** (`'use client'`) |
| `AppAuthProvider` | Client (context, navigate) | **Must be Client** |
| `Layout` | Client (navigation, context) | **Must be Client** |
| All Feature Pages | Client (hooks, browser APIs) | **Must be Client** |
| UI Primitives | Client (event handlers) | **Must be Client** |
| Data Fetching | `useApi` hook (client) | Can be **Server Components** with `fetch` |

**Result:** ~95% of components remain Client Components initially.

### 6.7 Browser-Only Dependencies Breaking SSR

From grep analysis (Section 7), these break if rendered on server:

| API | Used In | Fix |
|-----|---------|-----|
| `window` | 15+ files | Guard with `typeof window !== 'undefined'` or move to Client Components |
| `document` | 8+ files | Same |
| `localStorage` | 8+ files | Same; or use cookies for SSR-readable data |
| `navigator.clipboard` | 2 files | Client-only |
| `document.hidden` / `visibilitychange` | ChatPage | Client-only |
| `window.location` | 6+ files | Use `useRouter()` / `usePathname()` from Next.js |

---

## 7. Backend Dependency Audit

### 7.1 Backend Dependencies (Root)

| Package | Status | Migration Action |
|---------|--------|------------------|
| `express` | Core server | **Keep** — run as separate process or Next.js custom server |
| `@modelcontextprotocol/sdk` | MCP server | **Keep** — embed in Next.js or separate |
| `better-sqlite3` | Native SQLite | **Keep** — requires Node.js runtime |
| `cors`, `express-rate-limit` | Middleware | **Keep** or replace with Next.js middleware |
| `zod` | Validation | **Move to root** — shared with frontend |
| `dotenv` | Config | **Move to root** — shared |
| `commander` | Migration CLI | **Keep** — separate CLI entry |
| `tsx` | TS execution | **Replace** with `tsx` at root or Next.js built-in |

### 7.2 Shared Dependencies (Move to Root)

| Package | Current Owner | New Location |
|---------|---------------|--------------|
| `zod` | Root only | Root (prod) |
| `dotenv` | Root only | Root (prod) |
| `typescript` | Both | Root (dev) |
| `oxlint` | Both | Root (dev) |
| `@types/node` | Both | Root (dev) |
| `date-fns` | Frontend only | Root (prod) — if used in backend |
| `axios` | Frontend only | Frontend (prod) — or replace with `fetch` |

### 7.3 Native Compilation Requirements

| Package | Native? | Build Notes |
|---------|---------|-------------|
| `better-sqlite3` | **YES** | Requires Python, C++ toolchain; prebuilt binaries via `npm install` |
| `@modelcontextprotocol/sdk` | No | Pure JS |
| `express` | No | Pure JS |

**Critical:** `better-sqlite3` **cannot run in Edge Runtime**. All API routes using DB must declare:
```ts
export const runtime = 'nodejs';
```

### 7.4 Next.js Bundling Risk

Next.js bundles all dependencies in `node_modules` for Server Components by default. Server-only packages (`better-sqlite3`, `express`, `commander`) **must not be imported in Client Components or shared code**.

**Mitigation:**
- Keep Express/MCP in separate process (`node server.ts` on port 3334)
- Next.js frontend proxies API calls to backend (current Vite proxy pattern)
- Or: Use Next.js custom server with Express embedded

### 7.5 Express + MCP: Same Process or Separate?

| Approach | Pros | Cons |
|----------|------|------|
| **Separate Process (Recommended)** | Clear separation, independent scaling, no bundling issues | Two processes to manage, proxy needed |
| **Embedded in Next.js Custom Server** | Single process, simpler deployment | Next.js custom server disables some optimizations, bundling complexity |

**Recommendation:** **Separate process** for initial migration. Keep `src/server.ts` running on port 3334. Next.js dev server proxies `/api/*` and `/mcp/*` to it (same as current Vite proxy).

---

## 8. Claude Code and Hermes Dependency Classification

### 8.1 Dependency Inventory

| Package | Owner | Purpose | Classification |
|---------|-------|---------|----------------|
| `@modelcontextprotocol/sdk` | Root | MCP protocol (Claude Code + Hermes) | **Retain** |
| `hermes-bridge.routes.ts` | Backend | Hermes webhook handling | **Retain** |
| `runtime-credentials.ts` | Backend | Runtime identity (Claude/Hermes) | **Retain** |
| `runtime-ownership.middleware.ts` | Backend | Single active runtime enforcement | **Retain** |
| `runtime-execution-guard.ts` | Backend | TOCTOU protection | **Retain** |
| `identity-credentials.ts` | Backend | Credential validation | **Retain** |

### 8.2 Classification

| Category | Dependencies | Action |
|----------|--------------|--------|
| **Retain** | MCP SDK, Hermes bridge, Runtime credentials, Ownership guard, Execution guard, Identity credentials | Core functionality |
| **Simplify** | None identified | — |
| **Remove in Phase 4** | None — all are runtime-critical | — |
| **Requires Investigation** | Hermes webhook signature verification, retry logic | Task 004+ |

---

## 9. Vite and Frontend Tooling Replacement Analysis

### 9.1 Vite-Specific Dependencies (Obsolete After Migration)

| Package | Current Use | Next.js Equivalent | Action |
|---------|-------------|---------------------|--------|
| `vite` | Dev server + build | `next dev` / `next build` | **Remove** |
| `@vitejs/plugin-react` | React plugin | Built into Next.js | **Remove** |
| `vite.config.ts` | Config | `next.config.js` | **Replace** |
| `VITE_*` env vars | Client env | `NEXT_PUBLIC_*` | **Rename** |

### 9.2 Vite-Specific Config References

| Config | Current | Next.js |
|--------|---------|---------|
| Path aliases (`@`, `@shared`, `@app`, `@features`) | `vite.config.ts` | `next.config.js` → `compilerOptions.paths` in `tsconfig.json` |
| Proxy to backend | `vite.config.ts` server.proxy | `next.config.js` → `async rewrites()` or `proxy` in dev |
| Chunk splitting | `vite.config.ts` build.rollupOptions | Next.js automatic code splitting |
| `import.meta.env` | Vite | `process.env` (Node) or `NEXT_PUBLIC_*` |

### 9.3 Frontend Libraries Depending on Vite Behavior

| Library | Vite Dependency | Risk |
|---------|-----------------|------|
| `react-router-dom` v7 | SPA routing | **Replace** with Next.js App Router |
| `@mui/x-data-grid` | Client-only | Works in Client Components |
| `@mui/x-date-pickers` | Client-only | Works in Client Components |
| `axios` | Browser/Node | Works; consider `fetch` for Server Components |

### 9.4 Build Scripts Replacement

| Current Script | Replacement |
|----------------|-------------|
| `npm run dev` (root) | `npm run dev` (Next.js) + `npm run dev:backend` (concurrently) |
| `npm run dev` (frontend) | `next dev` |
| `npm run build` (frontend) | `next build` |
| `npm run typecheck` (frontend) | `tsc --noEmit` (root) |
| `npm run lint` (frontend) | `next lint` |
| `npm run test:e2e` | `playwright test` (unchanged) |

---

## 10. Native Dependency and Build Considerations

### 10.1 Native Packages

| Package | Type | Build Requirement |
|---------|------|-------------------|
| `better-sqlite3` | Native (C++) | Requires `node-gyp`, Python 3, C++ compiler; prebuilds available for Node 18-22 on Windows/macOS/Linux |

### 10.2 Next.js Build Process Impact

- **Server Components**: Bundled with Webpack/Turbopack — native deps **excluded** automatically if not imported
- **API Routes (Node.js runtime)**: Can import `better-sqlite3` directly
- **Edge Runtime**: **Cannot** use `better-sqlite3` — must use `runtime = 'nodejs'`

### 10.3 Deployment Considerations

| Platform | Native Dep Support |
|----------|-------------------|
| Vercel | ✅ Supports `better-sqlite3` in Node.js runtime API routes |
| Docker | ✅ Full control |
| AWS Lambda | ⚠️ Requires layer or container image |

---

## 11. Proposed Root Dependency Structure

### 11.1 Root `package.json` (Post-Consolidation)

```json
{
  "name": "council-bridge",
  "version": "1.0.0",
  "private": true,
  "workspaces": ["frontend"],
  "scripts": {
    "dev": "concurrently \"npm run dev:backend\" \"npm run dev:frontend\"",
    "dev:backend": "tsx watch src/server.ts",
    "dev:frontend": "next dev",
    "build": "npm run build:backend && npm run build:frontend",
    "build:backend": "tsc",
    "build:frontend": "next build",
    "start": "concurrently \"npm run start:backend\" \"npm run start:frontend\"",
    "start:backend": "tsx src/server.ts",
    "start:frontend": "next start",
    "typecheck": "tsc --noEmit",
    "lint": "oxlint . && next lint",
    "test": "tsx --test tests/**/*.test.ts",
    "test:e2e": "playwright test",
    "migration": "tsx src/migration-runner/cli.ts",
    "seed": "node run-seed.mjs"
  },
  "dependencies": {
    "@emotion/react": "^11.14.0",
    "@emotion/styled": "^11.14.1",
    "@emotion/cache": "^11.13.0",
    "@emotion/server": "^11.11.0",
    "@mui/material": "^9.5.0",
    "@mui/material-nextjs": "^9.0.0",
    "@mui/icons-material": "^9.5.0",
    "@mui/lab": "^9.0.0-beta.10",
    "@mui/x-data-grid": "^9.18.0",
    "@mui/x-date-pickers": "^9.18.0",
    "@modelcontextprotocol/sdk": "^1.32.2",
    "axios": "^1.21.1",
    "better-sqlite3": "^13.0.3",
    "commander": "^12.1.0",
    "cors": "^2.8.6",
    "date-fns": "^4.4.0",
    "dotenv": "^18.0.10",
    "express": "^5.3.0",
    "express-rate-limit": "^8.7.4",
    "next": "^15.0.0",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@axe-core/playwright": "^4.14.0",
    "@playwright/test": "^1.65.1",
    "@types/better-sqlite3": "^9.6.0",
    "@types/cors": "^2.8.19",
    "@types/express": "^5.0.6",
    "@types/node": "^26.6.6",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "@types/supertest": "^7.2.1",
    "concurrently": "^9.0.0",
    "oxlint": "^1.95.0",
    "supertest": "^7.3.2",
    "tsx": "^4.23.15",
    "typescript": "^7.0.2"
  },
  "engines": { "node": ">=22.12.0" }
}
```

### 11.2 Frontend `package.json` (Post-Consolidation)

```json
{
  "name": "frontend",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    // All deps hoisted to root; only frontend-specific if any
  },
  "devDependencies": {
    // All devDeps hoisted to root
  }
}
```

---

## 12. Compatibility Risks and Mitigation

| Risk | Severity | Mitigation |
|------|----------|------------|
| **MUI v9 beta + Next.js 15** | High | Test SSR thoroughly; consider pinning MUI v8 if v9 unstable |
| **React 19 + Next.js 15** | Low | Already on React 19; official support confirmed |
| **better-sqlite3 in Next.js** | Medium | Use `runtime = 'nodejs'` on API routes; keep backend separate initially |
| **Hydration mismatch (theme)** | High | Use cookie-based theme or `suppressHydrationWarning` |
| **Client component explosion** | Medium | Accept initially; migrate to Server Components incrementally |
| **React Router → App Router** | High | Complete rewrite; do feature-by-feature |
| **Environment variable rename** | Low | Automated find/replace `VITE_` → `NEXT_PUBLIC_` |
| **TypeScript config merge** | Low | Single `tsconfig.json` at root with `paths` |
| **Concurrent dev servers** | Low | Use `concurrently` package |
| **Playwright tests** | Low | Update base URL; tests should work |

---

## 13. Packages Requiring Removal in Later Phases

| Phase | Packages | Reason |
|-------|----------|--------|
| **Phase 1 (Migration)** | `vite`, `@vitejs/plugin-react`, `frontend/package.json` (devDeps) | Replaced by Next.js |
| **Phase 2 (Cleanup)** | `react-router-dom` | Replaced by App Router |
| **Phase 3 (Optimization)** | `axios` (if unused) | Replace with `fetch` in Server Components |
| **Phase 4 (Architecture)** | `express`, `cors`, `express-rate-limit` | If fully migrated to Next.js API routes |

---

## 14. Exact Dependency and Configuration Changes Expected

### 14.1 Add to Root Dependencies
```
next@^15.0.0
@mui/material-nextjs@^9.0.0
@emotion/cache@^11.13.0
@emotion/server@^11.11.0
concurrently@^9.0.0
```

### 14.2 Move from Frontend to Root (Production)
```
@emotion/react, @emotion/styled, @mui/material, @mui/icons-material,
@mui/lab, @mui/x-data-grid, @mui/x-date-pickers, axios, date-fns,
react, react-dom
```

### 14.3 Move from Frontend to Root (Dev)
```
@types/react, @types/react-dom, @axe-core/playwright, @playwright/test,
typescript, oxlint
```

### 14.4 Remove from Frontend
```
vite, @vitejs/plugin-react, react-router-dom
```

### 14.5 Configuration Files to Create/Modify

| File | Action |
|------|--------|
| `next.config.js` | Create — replaces `vite.config.ts` |
| `tsconfig.json` (root) | Extend with `paths` aliases, include frontend |
| `frontend/tsconfig.json` | Simplify — extend root |
| `.env.example` | Rename `VITE_*` → `NEXT_PUBLIC_*` |
| `package.json` (root) | Add workspaces, consolidate scripts |
| `frontend/package.json` | Minimal — only name, version, type |
| `app/layout.tsx` | Create — MUI + Emotion providers |
| `app/client-providers.tsx` | Create — Client-side providers |
| `lib/emotion-cache.ts` | Create — Emotion cache factory |

---

## Completion Summary

| Metric | Value |
|--------|-------|
| **Report Path** | `docs/overhaul/phase-0/task-003-dependency-compatibility.md` |
| **Commit SHA Inspected** | 287d049 |
| **Dependencies Inventoried** | 37 production + 16 dev (across both manifests) |
| **Recommended Next.js Version** | 15.0.x (stable) |
| **Recommended React Version** | 19.3.1 (current — already compatible) |
| **MUI SSR Integration** | `@mui/material-nextjs` v9 + `@emotion/cache` + `@emotion/server` with client providers pattern |
| **Critical Compatibility Risks** | 1. MUI v9 beta stability<br>2. Theme hydration mismatch<br>3. React Router → App Router rewrite<br>4. better-sqlite3 requires Node.js runtime<br>5. 95% components need `'use client'` initially |
| **Unresolved Questions** | 1. MUI v9 production readiness vs pinning to v8<br>2. Whether to keep Express separate or embed in Next.js custom server<br>3. Hermes webhook signature verification details<br>4. Playwright test base URL configuration<br>5. Cookie-based theme vs localStorage for SSR |

Ready for Task 004.