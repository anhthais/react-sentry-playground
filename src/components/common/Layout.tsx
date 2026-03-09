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
import { cn } from '@/lib/utils';
import { useUIStore } from '@/stores/useUIStore';
import { useAuthStore } from '@/stores/useAuthStore';

const NAV_ITEMS = [
  {
    to: '/',
    icon: Home,
    label: 'Home',
    description: 'Counter & messaging',
    color: 'text-amber-500',
    activeBg: 'bg-amber-500/10 border-amber-500/30',
    activeText: 'text-amber-600 dark:text-amber-400',
    hoverBg: 'hover:bg-amber-500/10 hover:border-amber-500/20',
    hoverText: 'hover:text-amber-600 dark:hover:text-amber-400',
    dot: 'bg-amber-500',
  },
  {
    to: '/errors',
    icon: AlertTriangle,
    label: 'Error Demo',
    description: 'Trigger Sentry errors',
    color: 'text-red-500',
    activeBg: 'bg-red-500/10 border-red-500/30',
    activeText: 'text-red-600 dark:text-red-400',
    hoverBg: 'hover:bg-red-500/10 hover:border-red-500/20',
    hoverText: 'hover:text-red-600 dark:hover:text-red-400',
    dot: 'bg-red-500',
  },
  {
    to: '/performance',
    icon: Gauge,
    label: 'Performance',
    description: 'Tracing & spans',
    color: 'text-cyan-500',
    activeBg: 'bg-cyan-500/10 border-cyan-500/30',
    activeText: 'text-cyan-600 dark:text-cyan-400',
    hoverBg: 'hover:bg-cyan-500/10 hover:border-cyan-500/20',
    hoverText: 'hover:text-cyan-600 dark:hover:text-cyan-400',
    dot: 'bg-cyan-500',
  },
  {
    to: '/user',
    icon: User,
    label: 'User',
    description: 'User context & identity',
    color: 'text-emerald-500',
    activeBg: 'bg-emerald-500/10 border-emerald-500/30',
    activeText: 'text-emerald-600 dark:text-emerald-400',
    hoverBg: 'hover:bg-emerald-500/10 hover:border-emerald-500/20',
    hoverText: 'hover:text-emerald-600 dark:hover:text-emerald-400',
    dot: 'bg-emerald-500',
  },
  {
    to: '/replay',
    icon: Film,
    label: 'Replay',
    description: 'Session replay & journey',
    color: 'text-violet-500',
    activeBg: 'bg-violet-500/10 border-violet-500/30',
    activeText: 'text-violet-600 dark:text-violet-400',
    hoverBg: 'hover:bg-violet-500/10 hover:border-violet-500/20',
    hoverText: 'hover:text-violet-600 dark:hover:text-violet-400',
    dot: 'bg-violet-500',
  },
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

  const currentNav = NAV_ITEMS.find((n) => n.to === location.pathname);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Top bar ───────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-14 items-center px-4 gap-3">
          {/* Hamburger */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>

          {/* Brand */}
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-sentry to-violet-600 shadow-sm shadow-sentry/30">
              <Bug className="h-4 w-4 text-white" />
            </div>
            <span className="hidden sm:inline text-sm font-semibold tracking-tight">
              Sentry Learning
            </span>
          </div>

          {/* Current page chip (mobile) */}
          {currentNav && (
            <div className={cn(
              'flex lg:hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
              currentNav.activeBg, currentNav.activeText,
            )}>
              <currentNav.icon className="h-3 w-3" />
              {currentNav.label}
            </div>
          )}

          {/* Theme switcher */}
          <div className="ml-auto flex items-center gap-0.5 rounded-full border border-border/60 bg-muted/50 p-0.5">
            {THEME_OPTIONS.map(({ value, icon: Icon, label }) => (
              <button
                key={value}
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-full transition-all',
                  theme === value
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                onClick={() => setTheme(value)}
                aria-label={label}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          {/* User avatar */}
          {user && (
            <div className="relative">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white text-xs font-bold shadow-sm shadow-emerald-500/30">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-background" />
            </div>
          )}
        </div>
      </header>

      <div className="flex flex-1">
        {/* ── Sidebar overlay (mobile) ─────────────────────────────────────── */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* ── Sidebar ──────────────────────────────────────────────────────── */}
        <aside
          className={cn(
            'fixed left-0 top-14 z-30 h-[calc(100vh-3.5rem)] w-64 bg-background/95 backdrop-blur-xl border-r border-border/60 transition-transform duration-300 ease-out lg:sticky lg:translate-x-0',
            sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
          )}
        >
          <nav className="flex flex-col gap-1 p-3 pt-4">
            <p className="px-3 pb-2 text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-widest">
              Demo Pages
            </p>

            {NAV_ITEMS.map(({ to, icon: Icon, label, description, activeBg, activeText, hoverBg, hoverText, dot }) => (
              <NavLink
                key={to}
                to={to}
                end
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 text-sm transform-gpu transition-all duration-300 ease-out',
                    isActive
                      ? cn(activeBg, activeText, 'shadow-sm')
                      : cn('text-muted-foreground border-transparent', hoverBg, hoverText, 'hover:shadow-sm hover:scale-[1.01]'),
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'absolute left-1 h-5 w-1 rounded-full transition-all duration-300 ease-out',
                        dot,
                        isActive ? 'opacity-100 scale-y-100' : 'opacity-0 scale-y-50 group-hover:opacity-70 group-hover:scale-y-90',
                      )}
                    />
                    <div className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-300 ease-out',
                      isActive ? 'bg-current/10' : 'bg-muted/80 group-hover:bg-current/10',
                    )}>
                      <Icon className={cn('h-3.5 w-3.5 transition-colors duration-300', isActive ? 'text-current' : 'text-muted-foreground group-hover:text-current')} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium leading-none">{label}</div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground/70 truncate">{description}</div>
                    </div>
                  </>
                )}
              </NavLink>
            ))}

            <div className="mt-auto pt-4 border-t border-border/50 mx-3">
              <div className="space-y-1 text-[11px] text-muted-foreground/60">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Release</span>
                  <code className="font-mono text-muted-foreground">{import.meta.env['PUBLIC_APP_VERSION'] ?? 'dev'}</code>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium">Env</span>
                  <code className="font-mono text-muted-foreground">{import.meta.env.MODE}</code>
                </div>
              </div>
            </div>
          </nav>
        </aside>

        {/* ── Main content ─────────────────────────────────────────────────── */}
        <main className="flex-1 min-w-0 px-4 py-8 md:px-8 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
