/**
 * CRITICAL: "./instrument" MUST be the very first import.
 * Sentry must initialize before React, the router, or any lazy-loaded modules.
 */
import './instrument';

import './index.css';
import { createRoot } from 'react-dom/client';
import * as Sentry from '@sentry/react';
import App from './App';

const rootEl = document.getElementById('root');

if (rootEl) {
  const root = createRoot(rootEl, {
    // ── React 19 error hooks → Sentry ──────────────────────────────────────
    //
    // React 19 introduced three error lifecycle hooks on createRoot().
    // Wiring them to Sentry.reactErrorHandler ensures that:
    //   - Errors that escape all ErrorBoundaries   → onUncaughtError
    //   - Errors caught by an ErrorBoundary        → onCaughtError
    //   - Non-fatal hydration / concurrency errors → onRecoverableError
    // ...are ALL reported to Sentry with correct component stack traces.
    //
    // The callback inside reactErrorHandler runs AFTER Sentry captures the
    // event, giving you a place to add custom logging alongside it.

    onUncaughtError: Sentry.reactErrorHandler((error, errorInfo) => {
      // Fires for unhandled errors that crash the whole app.
      // errorInfo.componentStack gives the React component tree.
      console.error('[Sentry] Uncaught React error:', error, errorInfo.componentStack);
    }),

    onCaughtError: Sentry.reactErrorHandler((error, errorInfo) => {
      // Fires for errors caught by a <Sentry.ErrorBoundary> or React.Component
      // componentDidCatch. Sentry still reports them; this callback lets you
      // add extra context (e.g. call Sentry.setContext here).
      console.warn('[Sentry] Caught by ErrorBoundary:', error, errorInfo.componentStack);
    }),

    onRecoverableError: Sentry.reactErrorHandler(),
    // Fires for non-fatal errors React recovers from (e.g. deferred hydration
    // mismatches). Low severity but useful to monitor in the Sentry dashboard.
  });

  root.render(<App />);
}
