import type { FallbackRender } from '@sentry/react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export const ErrorFallback: FallbackRender = ({ error, resetError, eventId }) => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-destructive/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Something went wrong
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            An unexpected error occurred. Our team has been notified automatically via Sentry.
          </p>
          <div className="rounded-md bg-muted px-3 py-2 font-mono text-xs break-all">
            {error instanceof Error ? error.message : String(error)}
          </div>
          {eventId && (
            <p className="text-xs text-muted-foreground">
              Event ID: <code className="font-mono">{eventId}</code>
              <br />
              Share this with support to look up the error in Sentry.
            </p>
          )}
        </CardContent>
        <CardFooter className="gap-2">
          <Button onClick={resetError} variant="outline" size="sm" className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </Button>
          <Button onClick={() => window.location.reload()} size="sm">
            Reload page
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};
