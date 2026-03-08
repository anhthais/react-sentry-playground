/**
 * PerformancePage — demonstrates Sentry performance monitoring:
 *
 *   1. Sentry.startSpan()          — manual spans for custom operations
 *   2. Nested child spans          — building a trace waterfall
 *   3. Span attributes             — adding metadata to spans
 *   4. HTTP instrumentation        — fetch() calls auto-traced by browserTracingIntegration
 *   5. Web Vitals                  — LCP/FCP/CLS/TTFB auto-reported on page load
 */

import { useState } from 'react';
import * as Sentry from '@sentry/react';
import { Gauge, Network, Timer, Layers, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

interface SpanLog {
  name: string;
  duration: number;
  status: 'ok' | 'error';
  timestamp: string;
}

export function PerformancePage() {
  const [logs, setLogs] = useState<SpanLog[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  function addLog(log: SpanLog) {
    setLogs((prev) => [log, ...prev].slice(0, 10));
  }

  async function runSimpleSpan() {
    setRunning(true);
    const start = performance.now();

    await Sentry.startSpan(
      {
        name: 'fetchUserData',
        op: 'http.client',
        // Span attributes appear in the trace detail view
        attributes: {
          'http.method': 'GET',
          'http.url': '/api/users/me',
          'user.id': '123',
        },
      },
      async () => {
        // Simulate an API call delay
        await new Promise((r) => setTimeout(r, 400 + Math.random() * 300));
      },
    );

    const duration = Math.round(performance.now() - start);
    addLog({ name: 'fetchUserData', duration, status: 'ok', timestamp: new Date().toLocaleTimeString() });
    setRunning(false);
  }

  async function runNestedSpans() {
    setRunning(true);
    setProgress(0);
    const start = performance.now();

    await Sentry.startSpan({ name: 'loadDashboard', op: 'ui.load' }, async () => {
      // Step 1: Auth check
      await Sentry.startSpan({ name: 'validateToken', op: 'auth' }, async () => {
        await new Promise((r) => setTimeout(r, 150));
        setProgress(20);
      });

      // Step 2: Parallel data fetching
      await Sentry.startSpan({ name: 'fetchDashboardData', op: 'http.batch' }, async () => {
        await Promise.all([
          Sentry.startSpan({ name: 'GET /api/stats', op: 'http.client' }, () =>
            new Promise((r) => setTimeout(r, 300)),
          ),
          Sentry.startSpan({ name: 'GET /api/notifications', op: 'http.client' }, () =>
            new Promise((r) => setTimeout(r, 250)),
          ),
          Sentry.startSpan({ name: 'GET /api/recent-events', op: 'http.client' }, () =>
            new Promise((r) => setTimeout(r, 200)),
          ),
        ]);
        setProgress(70);
      });

      // Step 3: Render preparation
      await Sentry.startSpan({ name: 'prepareRenderData', op: 'function' }, async () => {
        await new Promise((r) => setTimeout(r, 100));
        setProgress(100);
      });
    });

    const duration = Math.round(performance.now() - start);
    addLog({ name: 'loadDashboard (3 children)', duration, status: 'ok', timestamp: new Date().toLocaleTimeString() });
    setRunning(false);
  }

  async function runErrorSpan() {
    setRunning(true);
    const start = performance.now();

    try {
      await Sentry.startSpan(
        { name: 'fetchWithError', op: 'http.client', attributes: { 'http.url': '/api/broken-endpoint' } },
        async (span) => {
          await new Promise((r) => setTimeout(r, 200));
          // Mark the span as failed before throwing
          span.setStatus({ code: 2, message: 'internal_error' });
          throw new Error('API returned 500: Internal Server Error');
        },
      );
    } catch (err) {
      Sentry.captureException(err);
      const duration = Math.round(performance.now() - start);
      addLog({ name: 'fetchWithError', duration, status: 'error', timestamp: new Date().toLocaleTimeString() });
    }

    setRunning(false);
  }

  async function runRealFetch() {
    setRunning(true);
    const start = performance.now();

    try {
      // Sentry's browserTracingIntegration patches fetch() globally.
      // This call is automatically traced — no Sentry.startSpan needed.
      // The outgoing request will carry "sentry-trace" and "baggage" headers
      // (if the URL matches tracePropagationTargets in instrument.ts).
      const res = await fetch('https://jsonplaceholder.typicode.com/todos/1');
      await res.json();
      const duration = Math.round(performance.now() - start);
      addLog({ name: 'fetch (auto-traced)', duration, status: 'ok', timestamp: new Date().toLocaleTimeString() });
    } catch (err) {
      Sentry.captureException(err);
    }

    setRunning(false);
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Performance</h1>
        <p className="text-muted-foreground mt-1">
          Create Sentry spans and traces. View results in Sentry &gt; Performance &gt; Traces.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Timer className="h-4 w-4" /> Simple Span
            </CardTitle>
            <CardDescription className="text-xs">Single <code className="bg-muted px-1 rounded font-mono">startSpan</code> wrapping a simulated API call</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" onClick={runSimpleSpan} disabled={running}>Run</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="h-4 w-4" /> Nested Spans
            </CardTitle>
            <CardDescription className="text-xs">Parent span with 3 children — builds a trace waterfall</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button size="sm" onClick={runNestedSpans} disabled={running}>Run</Button>
            {running && progress > 0 && <Progress value={progress} className="h-1.5" />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Gauge className="h-4 w-4" /> Error Span
            </CardTitle>
            <CardDescription className="text-xs">Span that throws — sets span status to error, then calls captureException</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant="destructive" onClick={runErrorSpan} disabled={running}>Run</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Network className="h-4 w-4" /> Auto-traced Fetch
            </CardTitle>
            <CardDescription className="text-xs">Real <code className="bg-muted px-1 rounded font-mono">fetch()</code> auto-instrumented by <code className="bg-muted px-1 rounded font-mono">browserTracingIntegration</code></CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant="secondary" onClick={runRealFetch} disabled={running}>Run</Button>
          </CardContent>
        </Card>
      </div>

      {logs.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Span Log</CardTitle>
            <CardDescription className="text-xs">Last 10 spans recorded in this session</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {logs.map((log, i) => (
                <div key={i} className="flex items-center gap-3 text-sm font-mono">
                  <Badge variant={log.status === 'ok' ? 'success' : 'destructive'} className="shrink-0 text-[10px]">
                    {log.status}
                  </Badge>
                  <span className="flex-1 truncate">{log.name}</span>
                  <span className="text-muted-foreground tabular-nums">{log.duration}ms</span>
                  <span className="text-muted-foreground text-xs">{log.timestamp}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-sentry/30 bg-sentry/5">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <Info className="h-4 w-4 text-sentry shrink-0 mt-0.5" />
            <div className="text-sm space-y-1">
              <p className="font-medium">Web Vitals are collected automatically</p>
              <p className="text-muted-foreground">
                Sentry's <code className="bg-muted px-1 rounded text-xs font-mono">browserTracingIntegration</code> reports
                LCP, FCP, CLS, TTFB, and INP for every page load — no code changes needed.
                View them in Sentry &gt; Performance &gt; Web Vitals.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
