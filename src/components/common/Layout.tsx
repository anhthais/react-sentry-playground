import { NavLink, useLocation } from 'react-router-dom';
import {
  Home,
  AlertTriangle,
  User,
  Gauge,
  Film,
  Menu,
  X,
  Bug,
  Moon,
  Sun,
  Monitor,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/stores/useUIStore';
import { useAuthStore } from '@/stores/useAuthStore';

const NAV_ITEMS = [
  { to: '/', icon: Home, label: 'Home', description: 'Counter & messaging' },
  { to: '/errors', icon: AlertTriangle, label: 'Error Demo', description: 'Trigger Sentry errors' },
  { to: '/performance', icon: Gauge, label: 'Performance', description: 'Tracing & spans' },
  { to: '/user', icon: User, label: 'User', description: 'User context & identity' },
  { to: '/replay', icon: Film, label: 'Replay', description: 'Session replay & journey' },
] as const;

const THEME_OPTIONS = [
  { value: 'light' as const, icon: Sun, label: 'Light' },
  { value: 'dark' as const, icon: Moon, label: 'Dark' },
  { value: 'system' as const, icon: Monitor, label: 'System' },
];

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { sidebarOpen, setSidebarOpen, theme, setTheme } = useUIStore();
  const { user } = useAuthStore();
  const location = useLocation();

  const currentPage = NAV_ITEMS.find((n) => n.to === location.pathname);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Top bar (mobile + desktop) ─────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-14 items-center px-4 gap-3">
          {/* Hamburger (mobile) / Logo area */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>

          {/* Brand */}
          <div className="flex items-center gap-2 font-semibold">
            <Bug className="h-5 w-5 text-sentry" />
            <span className="hidden sm:inline text-sm">Sentry Learning</span>
          </div>

          {/* Current page title (mobile) */}
          <span className="flex-1 text-sm font-medium text-muted-foreground lg:hidden truncate">
            {currentPage?.label ?? ''}
          </span>

          {/* Theme switcher */}
          <div className="ml-auto flex items-center gap-1">
            {THEME_OPTIONS.map(({ value, icon: Icon, label }) => (
              <Button
                key={value}
                variant={theme === value ? 'secondary' : 'ghost'}
                size="icon"
                className="h-8 w-8"
                onClick={() => setTheme(value)}
                aria-label={label}
              >
                <Icon className="h-3.5 w-3.5" />
              </Button>
            ))}
          </div>

          {/* User avatar */}
          {user && (
            <div className="h-7 w-7 rounded-full bg-sentry flex items-center justify-center text-sentry-foreground text-xs font-bold">
              {user.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
      </header>

      <div className="flex flex-1">
        {/* ── Sidebar overlay (mobile) ──────────────────────────────────────── */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* ── Sidebar ───────────────────────────────────────────────────────── */}
        <aside
          className={cn(
            'fixed left-0 top-14 z-30 h-[calc(100vh-3.5rem)] w-60 border-r bg-background transition-transform duration-200 lg:sticky lg:translate-x-0',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <nav className="flex flex-col gap-1 p-3">
            <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Demo Pages
            </p>
            {NAV_ITEMS.map(({ to, icon: Icon, label, description }) => (
              <NavLink
                key={to}
                to={to}
                end
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'group flex items-start gap-3 rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground',
                    isActive && 'bg-accent text-accent-foreground font-medium',
                  )
                }
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground group-[.active]:text-foreground" />
                <div>
                  <div>{label}</div>
                  <div className="text-xs text-muted-foreground">{description}</div>
                </div>
              </NavLink>
            ))}

            <Separator className="my-2" />

            {/* Version badge */}
            <div className="px-3 py-2 text-xs text-muted-foreground">
              <span className="font-medium">Release: </span>
              <code className="font-mono">{import.meta.env['PUBLIC_APP_VERSION'] ?? 'dev'}</code>
            </div>
            <div className="px-3 pb-2 text-xs text-muted-foreground">
              <span className="font-medium">Env: </span>
              <code className="font-mono">{import.meta.env.MODE}</code>
            </div>
          </nav>
        </aside>

        {/* ── Main content ──────────────────────────────────────────────────── */}
        <main className="flex-1 min-w-0 px-4 py-6 md:px-8 lg:px-10">
          {children}
        </main>
      </div>

      {/* ── Bottom tab bar (mobile only) ──────────────────────────────────────── */}
      <nav className="lg:hidden sticky bottom-0 z-40 border-t bg-background/95 backdrop-blur">
        <div className="flex">
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium transition-colors',
                  isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn('h-5 w-5', isActive && 'text-sentry')} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
