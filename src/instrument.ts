import * as Sentry from '@sentry/react';

Sentry.init({
  // ── DSN (Data Source Name) ──────────────────────────────────────────────────
  // Identifies which Sentry project to send events to.
  // Exposed to the client via PUBLIC_ prefix (safe — contains no secrets).
  // Get it from: Sentry > Settings > Projects > <project> > Client Keys (DSN)
  dsn: import.meta.env['PUBLIC_SENTRY_DSN'],

  // ── Environment ─────────────────────────────────────────────────────────────
  // Rsbuild sets import.meta.env.MODE to 'development' or 'production'.
  // Shown in the Sentry UI to filter events by environment.
  environment: import.meta.env.MODE,

  // ── Release ─────────────────────────────────────────────────────────────────
  // A unique string identifying the version of your app deployed.
  // Convention: "<package-name>@<semver>"
  // Used by Sentry to:
  //   1. Correlate source maps to the correct build
  //   2. Show which release introduced a regression
  //   3. Track error rates per release
  // MUST match the "release.name" in rsbuild.config.ts → sentryWebpackPlugin
  release: import.meta.env['PUBLIC_APP_VERSION'],

  // ── Integrations ────────────────────────────────────────────────────────────
  integrations: [
    // browserTracingIntegration: Automatically instruments:
    //   - Page loads (LCP, FCP, TTFB as spans)
    //   - Navigation (React Router route changes as transactions)
    //   - fetch/XHR calls (HTTP spans with duration)
    //   - Long tasks / Web Vitals
    Sentry.browserTracingIntegration(),

    // replayIntegration: Records video-like session replays.
    // ── Privacy ────────────────────────────────────────────────────────────
    //   maskAllText: false  → only elements tagged with [data-sentry-mask] are masked.
    //                         Flip to true for GDPR-strict deployments, then use
    //                         [data-sentry-unmask] to expose non-sensitive text.
    //
    //   maskAllInputs: true → <input> values are ALWAYS masked regardless of maskAllText.
    //                         Never disable this — it protects passwords & credit cards.
    //
    //   blockAllMedia: false → images/video/audio are captured.
    //                          Set true to block all media elements from the recording.
    //
    // HTML attribute shorthand (no SDK config needed — all recognised out of the box):
    //   data-sentry-mask    → replace element text with ***
    //   data-sentry-unmask  → show element even when maskAllText: true
    //   data-sentry-block   → replace element with a grey rectangle
    //   data-sentry-ignore  → stop capturing DOM mutations from this subtree
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
      maskAllInputs: true,

      // ── Network request / response capture ────────────────────────────
      // Captures fetch/XHR request and response BODIES in the replay Network tab.
      // WARNING: Only enable for APIs you own — bodies may contain sensitive data.
      // Pair with networkDetailAllowUrls to restrict capture to safe origins.
      networkCaptureBodies: true,
      networkDetailAllowUrls: [
        window.location.origin, // same-origin requests only
        /^\/api\//,             // /api/* routes
      ],
      // Capture these request/response headers in the Network tab
      networkRequestHeaders: ['Content-Type', 'Accept', 'X-Request-Id'],
      networkResponseHeaders: ['Content-Type', 'X-Request-Id'],

      // ── Click classification ───────────────────────────────────────────
      // Sentry detects "rage clicks" (3+ rapid clicks) and "dead clicks"
      // (click with no visible response). Both appear as Replay Issues.
      // slowClickTimeout: ms before a click is flagged as slow/dead (default: 7000)
      slowClickTimeout: 3000,
    }),
  ],

  // ── Performance Tracing ─────────────────────────────────────────────────────
  // tracesSampleRate: fraction of transactions to record as performance traces.
  //   1.0 = 100% (fine for low-traffic dev/staging, expensive for production)
  //   0.1 = 10% (recommended for medium-traffic production)
  //   0.0 is NOT the same as omitting — use undefined or remove to disable fully
  //
  // For production, use tracesSampler instead for dynamic sampling:
  //   tracesSampler: ({ name, op }) => op === 'pageload' ? 1.0 : 0.1,
  tracesSampleRate: import.meta.env.MODE === 'production' ? 0.2 : 1.0,

  // tracePropagationTargets: Outgoing fetch/XHR requests matching these patterns
  // will include Sentry trace headers (sentry-trace, baggage), enabling
  // distributed tracing between your frontend and backend.
  tracePropagationTargets: ['localhost', /^\/api/, new RegExp(import.meta.env['PUBLIC_API_URL'] ?? '')],

  // ── Session Replay Sample Rates ─────────────────────────────────────────────
  // replaysSessionSampleRate: % of ALL sessions to record (background recording)
  //   Low-traffic:  0.25 (25%)   Medium: 0.1 (10%)   High-traffic: 0.01 (1%)
  replaysSessionSampleRate: import.meta.env.MODE === 'production' ? 0.1 : 1.0,

  // replaysOnErrorSampleRate: % of sessions where an ERROR occurs to record.
  //   Always set to 1.0 — you want full replay for every error.
  replaysOnErrorSampleRate: 1.0,

  // ── Debug ────────────────────────────────────────────────────────────────────
  // debug: true logs every event to the browser console. Never enable in prod.
  debug: import.meta.env.MODE === 'development',

  // ── Privacy ──────────────────────────────────────────────────────────────────
  // sendDefaultPii: sends user IP address and HTTP headers.
  // Set to false if you need strict GDPR compliance without user consent.
  sendDefaultPii: true,

  // ── beforeSend hook ─────────────────────────────────────────────────────────
  // Runs before every error event is sent. Use to:
  //   - Scrub PII from error messages
  //   - Add custom fingerprinting
  //   - Drop events matching certain conditions
  //   Return null to drop the event entirely.
  beforeSend(event, hint) {
    const error = hint.originalException;
    // Example: drop noisy 3rd-party errors
    if (error instanceof Error && error.message.match(/ResizeObserver loop/i)) {
      return null;
    }
    return event;
  },
});
