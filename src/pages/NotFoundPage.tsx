import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4">
      {/* Big gradient 404 */}
      <div className="relative select-none">
        <p className="text-[8rem] font-black leading-none bg-gradient-to-br from-primary/30 via-violet-500/20 to-transparent bg-clip-text text-transparent">
          404
        </p>
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
        <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
          This 404 is intentionally{' '}
          <span className="font-medium text-foreground">not reported to Sentry</span> — it's
          expected user behaviour, not an application error.
        </p>
      </div>

      <Button asChild className="gap-1.5 rounded-full">
        <Link to="/">
          <Home className="h-4 w-4" /> Back to home
        </Link>
      </Button>
    </div>
  );
}
