/**
 * ErrorDemoPage — demonstrates ALL of Sentry's error capture patterns:
 *   1. captureException   — manually report a caught error
 *   2. Component crash    — React render throws → caught by ErrorBoundary
 *   3. Async error        — unhandled promise rejection
 *   4. Global throw       — error that bypasses try/catch
 *   5. beforeSend hook    — shown in instrument.ts (ResizeObserver filter example)
 */

import { useState } from 'react';
import * as Sentry from '@sentry/react';
import { AlertTriangle, Bomb, Zap, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Banner } from '@/components/banner';
import { ErrorFallback } from '@/components/common/ErrorFallback';
import { useToast } from '@/hooks/use-toast';

function BombComponent({ active }: { active: boolean }) {
  if (active) {
    throw new Error('💥 Intentional render crash — caught by Sentry.ErrorBoundary');
  }
  return <Badge variant="success">Component is healthy</Badge>;
}

interface DemoItem {
  id: string;
  title: string;
  description: string;
  badge: string;
  badgeVariant: 'sentry' | 'destructive' | 'warning' | 'secondary';
  icon: React.ComponentType<{ className?: string }>;
}

const DEMOS: DemoItem[] = [
  {
    id: 'manual',
    title: 'captureException (manual)',
    description: 'Wraps a try/catch and manually calls Sentry.captureException. Best for errors in event handlers, async functions, or code where you want to continue execution after the error.',
    badge: 'captureException',
    badgeVariant: 'sentry',
    icon: AlertTriangle,
  },
  {
    id: 'async',
    title: 'Unhandled Promise Rejection',
    description: 'Throws inside an async function without a try/catch. Sentry\'s global handler (window.onunhandledrejection) captures it automatically via browserTracingIntegration.',
    badge: 'onunhandledrejection',
    badgeVariant: 'warning',
    icon: Zap,
  },
  {
    id: 'global',
    title: 'Global Synchronous Throw',
    description: 'Calls a function that throws synchronously outside React\'s render cycle. Captured by window.onerror global handler, installed by Sentry.init().',
    badge: 'window.onerror',
    badgeVariant: 'warning',
    icon: Bomb,
  },
  {
    id: 'render',
    title: 'React Render Crash',
    description: 'Triggers a React component to throw during render. Caught by the scoped <Sentry.ErrorBoundary> wrapping this demo, not the root boundary — so only this card resets.',
    badge: 'ErrorBoundary',
    badgeVariant: 'destructive',
    icon: Bomb,
  },
];

export function ErrorDemoPage() {
  const [renderCrash, setRenderCrash] = useState(false);
  const { toast } = useToast();

  function addErrorContext(errorType: string) {
    Sentry.setContext('errorDemo', {
      errorType,
      triggeredAt: new Date().toISOString(),
      page: 'ErrorDemoPage',
      userAgent: navigator.userAgent,
    });
    Sentry.setTag('demo.error_type', errorType);
  }

  function triggerManual() {
    addErrorContext('manual');
    try {
      const data: unknown = null;
      // @ts-expect-error intentional
      const _ = data.nonexistent.property;
      void _;
    } catch (err) {
      // captureException sends the error to Sentry with full stack trace.
      // withScope creates a temporary scope that doesn't affect the global scope.
      Sentry.withScope((scope) => {
        scope.setLevel('error');
        scope.setExtra('context', 'Triggered from ErrorDemoPage manual button');
        Sentry.captureException(err);
      });
      toast({ title: 'Exception captured', description: 'Sent via captureException — check Sentry', variant: 'destructive' });
    }
  }

  function triggerAsync() {
    addErrorContext('async');
    // No await + no .catch() = unhandled rejection
    // Sentry's instrumentation hooks into window.onunhandledrejection
    void Promise.reject(new Error('💥 Unhandled promise rejection from ErrorDemoPage'));
    toast({ title: 'Promise rejected', description: 'Sentry captures via window.onunhandledrejection' });
  }

  function triggerGlobal() {
    addErrorContext('global');
    // setTimeout moves execution outside React's call stack.
    // Sentry's window.onerror handler catches this.
    setTimeout(() => {
      throw new Error('💥 Global synchronous error from setTimeout — caught by window.onerror');
    }, 0);
    toast({ title: 'Global error triggered', description: 'Sentry captures via window.onerror' });
  }

  const actions: Record<string, () => void> = {
    manual: triggerManual,
    async: triggerAsync,
    global: triggerGlobal,
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <Banner
        title="Error Demo"
        description="Trigger real errors and observe them in your Sentry dashboard. Each button uses a different capture mechanism."
        icon={AlertTriangle}
        tone="red"
      />

      {DEMOS.map((demo) => {
        const Icon = demo.icon;

        if (demo.id === 'render') {
          return (
            <Sentry.ErrorBoundary
              key={demo.id}
              fallback={(props) => (
                <div className="rounded-xl border border-destructive/40 overflow-hidden">
                  <div className="px-6 pt-6 pb-2">
                    <div className="flex items-center gap-2 font-semibold">
                      <Icon className="h-4 w-4" /> {demo.title}
                    </div>
                  </div>
                  <div className="px-6 pb-6">
                    <ErrorFallback {...props} />
                  </div>
                </div>
              )}
              beforeCapture={(scope) => {
                scope.setTag('boundary', 'error-demo-render');
                scope.setTag('demo.error_type', 'render');
              }}
            >
              <Card className='border-red-500/20'>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Icon className="h-4 w-4" /> {demo.title}
                    </CardTitle>
                    <Badge variant={demo.badgeVariant}>{demo.badge}</Badge>
                  </div>
                  <CardDescription>{demo.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center gap-3">
                  <BombComponent active={renderCrash} />
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => { addErrorContext('render'); setRenderCrash(true); }}
                    className="gap-1.5"
                  >
                    <Bomb className="h-3.5 w-3.5" /> Crash component
                  </Button>
                  {renderCrash && (
                    <Button variant="outline" size="sm" onClick={() => setRenderCrash(false)} className="gap-1.5 rounded-full">
                      <RefreshCw className="h-3.5 w-3.5" /> Reset
                    </Button>
                  )}
                </CardContent>
              </Card>
            </Sentry.ErrorBoundary>
          );
        }

        return (
          <Card key={demo.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Icon className="h-4 w-4" /> {demo.title}
                </CardTitle>
                <Badge variant={demo.badgeVariant}>{demo.badge}</Badge>
              </div>
              <CardDescription>{demo.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant={demo.id === 'manual' ? 'sentry' : 'outline'}
                size="sm"
                onClick={actions[demo.id]}
                className="gap-1.5"
              >
                <Icon className="h-3.5 w-3.5" /> Trigger
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
