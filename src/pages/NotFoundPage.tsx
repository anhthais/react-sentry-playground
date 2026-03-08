import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
      <p className="text-6xl font-bold text-muted-foreground/30">404</p>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground max-w-sm">
        The page you're looking for doesn't exist. This 404 is intentionally not reported
        to Sentry (it's expected user behaviour, not an error).
      </p>
      <Button asChild>
        <Link to="/" className="gap-1.5">
          <Home className="h-4 w-4" /> Go home
        </Link>
      </Button>
    </div>
  );
}
