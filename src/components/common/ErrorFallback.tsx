import type { FallbackRender } from '@sentry/react';
import { AlertTriangle, RefreshCw, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

export const ErrorFallback: FallbackRender = ({ error, resetError, eventId }) => {
  const [copied, setCopied] = useState(false);

  function copyEventId() {
    if (!eventId) return;
    void navigator.clipboard.writeText(eventId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-[50vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-red-500/30 bg-card shadow-xl shadow-red-500/10">
        {/* gradient top bar */}
        <div className="h-1.5 bg-gradient-to-r from-red-400 via-rose-500 to-pink-500" />

        <div className="p-6 space-y-5">
          {/* Icon + title */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-500/15 text-red-500">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-lg leading-tight">Something went wrong</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Captured and reported to Sentry automatically.
              </p>
            </div>
          </div>

          {/* Error message */}
          <div className="rounded-xl bg-red-500/8 border border-red-500/20 px-3 py-2.5 font-mono text-xs text-red-700 dark:text-red-300 break-all leading-relaxed">
            {error instanceof Error ? error.message : String(error)}
          </div>

          {/* Event ID */}
          {eventId && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Sentry Event ID</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate rounded-lg bg-muted px-2.5 py-1.5 text-xs font-mono">
                  {eventId}
                </code>
                <button
                  onClick={copyEventId}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-border hover:bg-accent transition-colors"
                  aria-label="Copy event ID"
                >
                  {copied
                    ? <Check className="h-3.5 w-3.5 text-emerald-500" />
                    : <Copy className="h-3.5 w-3.5 text-muted-foreground" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Share this with support to look up the error in Sentry.
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button
              onClick={resetError}
              variant="outline"
              size="sm"
              className="gap-1.5 flex-1"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Try again
            </Button>
            <Button
              onClick={() => window.location.reload()}
              size="sm"
              className="flex-1 bg-red-500 hover:bg-red-600 text-white"
            >
              Reload page
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
