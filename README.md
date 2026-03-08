# Sentry Learning — React 19

A production-grade Sentry integration demo app built for learning purposes.
Every Sentry API is documented inline with comments explaining *why*, not just *how*.

## Tech Stack

| Tool | Version | Role |
|------|---------|------|
| React | 19 | UI framework |
| Rsbuild | 1.7 | Build tool (Rspack-based) |
| React Router | 7 | Client-side routing |
| Zustand | 5 | State management |
| Shadcn UI | manual | Component library (Tailwind CSS v4) |
| Tailwind CSS | 4 | Utility-first styling |
| @sentry/react | 10 | Error + performance monitoring |

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure your Sentry DSN (see Environment Variables below)
#    Edit .env.development with your DSN

# 3. Start the dev server
npm run dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server at http://localhost:3000 |
| `npm run build` | Production build (generates source maps) |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run type-check` | Run TypeScript compiler check |
| `npm run sentry:upload` | Manually upload source maps to Sentry |
| `npm run release` | Build + create Sentry release + upload source maps |

## Project Structure

```
src/
├── instrument.ts          ← Sentry.init() — MUST be first import in main.tsx
├── main.tsx               ← React 19 entry, wires reactErrorHandler to createRoot
├── App.tsx                ← BrowserRouter + Sentry.ErrorBoundary + Routes
├── index.css              ← Tailwind v4 + shadcn CSS custom properties
├── env.d.ts               ← TypeScript types for import.meta.env vars
│
├── components/
│   ├── common/
│   │   ├── Layout.tsx     ← Mobile-first shell (top bar, sidebar, bottom tabs)
│   │   └── ErrorFallback.tsx ← Fallback UI rendered by Sentry.ErrorBoundary
│   └── ui/                ← Shadcn components (manual install)
│       ├── button.tsx
│       ├── badge.tsx
│       ├── card.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── label.tsx
│       ├── progress.tsx
│       ├── separator.tsx
│       ├── toast.tsx
│       └── toaster.tsx
│
├── hooks/
│   └── use-toast.ts       ← Toast state management hook
│
├── lib/
│   └── utils.ts           ← cn() helper (clsx + tailwind-merge)
│
├── pages/
│   ├── HomePage.tsx       ← captureMessage, setTag, setContext, startSpan
│   ├── ErrorDemoPage.tsx  ← captureException, ErrorBoundary, async errors, global throws
│   ├── PerformancePage.tsx← startSpan, nested spans, auto-traced fetch, Web Vitals
│   ├── UserPage.tsx       ← setUser, setUser(null), withScope
│   └── NotFoundPage.tsx   ← 404 (deliberately not reported to Sentry)
│
└── stores/
    ├── useAuthStore.ts    ← Zustand persist + devtools; calls Sentry.setUser on login/logout
    └── useUIStore.ts      ← Theme + sidebar state with persist
```

## Environment Variables

### Client-side (prefix `PUBLIC_` — exposed to browser bundle)

| Variable | File | Description |
|----------|------|-------------|
| `PUBLIC_SENTRY_DSN` | `.env.development` / `.env.production` | Your Sentry project DSN |
| `PUBLIC_APP_VERSION` | `.env.production` | Release name, e.g. `react-sentry@1.0.0` |
| `PUBLIC_API_URL` | `.env.production` | API base URL for `tracePropagationTargets` |
| `PUBLIC_APP_NAME` | `.env` | Display name |

### Build-time only (NOT in browser bundle — no `PUBLIC_` prefix)

| Variable | File | Description |
|----------|------|-------------|
| `SENTRY_AUTH_TOKEN` | `.env.sentry-build-plugin` (**gitignored**) | Token for source map upload |
| `SENTRY_ORG` | `.env.sentry-build-plugin` | Your Sentry org slug |
| `SENTRY_PROJECT` | `.env.sentry-build-plugin` | Your Sentry project slug |

### Getting your Sentry DSN

1. Create a free account at [sentry.io](https://sentry.io)
2. Create a new project → Platform: **React**
3. Copy the DSN from **Settings → Projects → \<project\> → Client Keys (DSN)**
4. Paste it into `.env.development` as `PUBLIC_SENTRY_DSN=https://...`

## Sentry Concepts Demonstrated

### 1. Initialization (`src/instrument.ts`)
- `Sentry.init()` with `dsn`, `environment`, `release`
- `browserTracingIntegration` — auto-instruments page loads, navigation, fetch/XHR
- `replayIntegration` — session recording for error replay
- `tracesSampleRate` — fraction of transactions to trace (lower in prod)
- `replaysSessionSampleRate` / `replaysOnErrorSampleRate`
- `beforeSend` hook — filter/modify events before sending

### 2. React 19 Integration (`src/main.tsx`)
- `Sentry.reactErrorHandler` wired to `createRoot` options:
  - `onUncaughtError` — app-crashing errors
  - `onCaughtError` — errors caught by ErrorBoundary
  - `onRecoverableError` — non-fatal concurrency errors

### 3. Error Boundaries (`src/App.tsx`, `src/pages/ErrorDemoPage.tsx`)
- `<Sentry.ErrorBoundary>` — root-level catch-all with custom fallback UI
- `beforeCapture` — add tags/context before the Sentry event is sent
- Scoped boundaries — wrap individual components to allow partial page recovery

### 4. Manual Error Capture (`src/pages/ErrorDemoPage.tsx`)
- `Sentry.captureException(err)` — report a caught error
- `Sentry.withScope(scope => {...})` — temporary scope for one event
- Unhandled promise rejections — auto-captured via `window.onunhandledrejection`
- Global synchronous throws — auto-captured via `window.onerror`

### 5. Messaging & Context (`src/pages/HomePage.tsx`)
- `Sentry.captureMessage(text, level)` — send non-error events
- `Sentry.setTag(key, value)` — indexed, filterable event metadata
- `Sentry.setContext(name, data)` — structured JSON in event detail pane

### 6. User Identity (`src/pages/UserPage.tsx`, `src/stores/useAuthStore.ts`)
- `Sentry.setUser({ id, email, username })` — attach identity on login
- `Sentry.setUser(null)` — clear identity on logout
- Zustand store re-hydrates Sentry user context on page reload via `onRehydrateStorage`

### 7. Performance (`src/pages/PerformancePage.tsx`)
- `Sentry.startSpan({ name, op })` — manual performance spans
- Nested spans — build a trace waterfall
- Span attributes and status codes
- Auto-instrumented `fetch()` via `browserTracingIntegration`
- `Sentry.withProfiler` HOC — tracks React component render time

### 8. Source Maps (`rsbuild.config.ts`)
- `hidden-source-map` — generates `.map` files without embedding public URL
- `@sentry/webpack-plugin` via `tools.rspack` — uploads maps on production build
- `filesToDeleteAfterUpload` — prevents maps from reaching your CDN

## Production Deployment Checklist

- [ ] Replace `PUBLIC_SENTRY_DSN` in `.env.production` with your real DSN
- [ ] Set `PUBLIC_APP_VERSION` to match your semver (e.g. `react-sentry@1.2.3`)
- [ ] Add `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` as CI secrets
- [ ] Ensure `.env.sentry-build-plugin` is gitignored ✓
- [ ] Verify `.map` files are NOT deployed to CDN (plugin deletes them ✓)
- [ ] Lower `tracesSampleRate` to `0.05`–`0.1` for high-traffic production
- [ ] Lower `replaysSessionSampleRate` to `0.01`–`0.1` for high-traffic production
- [ ] Set `maskAllText: true` in `replayIntegration` for GDPR compliance
- [ ] Add `worker-src 'self' blob:;` to your Content Security Policy (for Replay)

## CSP for Session Replay

```
worker-src 'self' blob:;
child-src 'self' blob:;
connect-src 'self' https://*.sentry.io https://*.ingest.sentry.io;
```
