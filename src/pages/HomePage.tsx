/**
 * HomePage — demonstrates:
 *   1. Sentry.captureMessage() with severity levels
 *   2. Sentry.setContext() for structured contextual data
 *   3. Sentry.setTag() for filterable event metadata
 *   4. Manual performance span with Sentry.startSpan()
 *   5. Breadcrumbs (added automatically by Sentry for user interactions)
 */

import { useState } from 'react';
import * as Sentry from '@sentry/react';
import { MessageSquare, Tag, Hash, Zap, Info, Plus, RefreshCw, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Banner } from '@/components/banner';
import { useToast } from '@/hooks/use-toast';

type SentryLevel = 'debug' | 'info' | 'warning' | 'error' | 'fatal';

const LEVELS: { level: SentryLevel; label: string; color: string }[] = [
  { level: 'debug', label: 'Debug', color: 'secondary' },
  { level: 'info', label: 'Info', color: 'secondary' },
  { level: 'warning', label: 'Warning', color: 'warning' },
  { level: 'error', label: 'Error', color: 'destructive' },
  { level: 'fatal', label: 'Fatal', color: 'destructive' },
];

export function HomePage() {
  const [count, setCount] = useState(0);
  const [spanResult, setSpanResult] = useState<string | null>(null);
  const { toast } = useToast();

  function sendMessage(level: SentryLevel) {
    // captureMessage sends a plain string event (not an exception).
    // Use for notable events: "user hit rate limit", "feature flag activated", etc.
    // The second argument sets the severity level shown in Sentry UI.
    Sentry.captureMessage(`[HomePage] Manual message at level: ${level}`, level);
    toast({ title: `Message sent`, description: `Level: ${level} — check your Sentry dashboard` });
  }

  function increment() {
    const next = count + 1;
    setCount(next);
    Sentry.setContext('counter', { value: next, lastAction: 'increment', timestamp: new Date().toISOString() });

    if (next % 5 === 0) {
      Sentry.setTag('counter.milestone', next.toString());
      Sentry.captureMessage(`Counter milestone reached: ${next}`, 'info');
      toast({ title: `🎉 Milestone: ${next}`, description: 'Sentry event + tag sent!' });
    }
  }

  function decrement() {
    setCount((c) => Math.max(0, c - 1));
    Sentry.setContext('counter', { value: Math.max(0, count - 1), lastAction: 'decrement' });
  }

  function reset() {
    setCount(0);
    Sentry.setContext('counter', null);
    Sentry.setTag('counter.milestone', '0');
  }

  async function runHeavyTask() {
    setSpanResult('Running…');

    // Sentry.startSpan creates a performance span visible in the Sentry
    // Trace view. The "op" field categorizes the span (function, db, http, ui).
    // All code inside the callback is measured — including async operations.
    const result = await Sentry.startSpan(
      { name: 'simulateHeavyComputation', op: 'function', attributes: { 'task.type': 'fibonacci' } },
      async (span) => {
        // Add a child span for a sub-step
        const fib = await Sentry.startSpan(
          { name: 'fibonacci(40)', op: 'compute' },
          async () => {
            await new Promise((r) => setTimeout(r, 500)); // simulate work
            return 102334155; // fib(40)
          },
        );

        // You can set span attributes after the fact
        span.setAttribute('result', fib);
        return fib;
      },
    );

    setSpanResult(`Result: ${result} (span recorded in Sentry Performance)`);
    toast({ title: 'Performance span complete', description: 'Check Sentry > Performance > Traces' });
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <Banner
        title="Home"
        description="Explore basic Sentry APIs: messages, context, tags, and manual spans."
        icon={Hash}
        tone="amber"
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Hash className="h-4 w-4" /> Counter
          </CardTitle>
          <CardDescription>
            Increment to a multiple of 5 to trigger{' '}
            <code className="text-xs font-mono bg-muted px-1 rounded">captureMessage</code> +{' '}
            <code className="text-xs font-mono bg-muted px-1 rounded">setTag</code>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={decrement} disabled={count === 0} className='rounded-full'>
              <Minus className="h-4 w-4" />
            </Button>
            <span className="text-4xl font-mono font-bold tabular-nums w-16 text-center">{count}</span>
            <Button size="icon" onClick={increment} className='rounded-full'>
              <Plus className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={reset} className='rounded-full'>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
          {count > 0 && count % 5 === 0 && (
            <Badge variant="sentry" className="gap-1">
              <Zap className="h-3 w-3" /> Milestone event sent to Sentry!
            </Badge>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" /> captureMessage
          </CardTitle>
          <CardDescription>
            Send a plain message event with a specific severity level. Useful for notable
            non-error events (quota warnings, feature activations, audit log entries).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {LEVELS.map(({ level, label }) => (
              <Button key={level} variant="outline" size="sm" onClick={() => sendMessage(level)}>
                {label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Tag className="h-4 w-4" /> setTag / setContext
          </CardTitle>
          <CardDescription>
            Tags are indexed and searchable in Sentry. Context is structured JSON visible in the event detail pane.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {(['beta', 'premium', 'trial'] as const).map((plan) => (
              <Button
                key={plan}
                variant="secondary"
                size="sm"
                onClick={() => {
                  Sentry.setTag('plan', plan);
                  Sentry.setContext('subscription', { plan, activeSince: new Date().toISOString() });
                  toast({ title: `Tag set`, description: `plan = ${plan} — affects all future Sentry events` });
                }}
              >
                Set plan: {plan}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-4 w-4" /> Manual Performance Span
          </CardTitle>
          <CardDescription>
            Wraps arbitrary code in a Sentry span. Visible in Sentry &gt; Performance &gt; Trace view.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button onClick={runHeavyTask}>Run Heavy Task</Button>
          {spanResult && (
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              {spanResult}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
